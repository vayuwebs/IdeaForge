import {
  getBillingPlan,
  getNextBillingDateIso,
  isBillingCycle,
  isWorkspacePlanId,
  type BillingCycle,
  type WorkspacePlanId,
} from '@/lib/billing/plans';
import { isMissingRelationError } from '@/lib/supabase-schema';

export type WorkspaceBillingSummary = {
  workspaceId: string;
  planId: WorkspacePlanId;
  billingCycle: BillingCycle;
  status: string;
  amountPaise: number;
  currency: string;
  providerOrderId: string | null;
  providerPaymentId: string | null;
  currentPeriodStart: string | null;
  currentPeriodEnd: string | null;
  updatedAt: string | null;
} | null;

function buildPlanAmount(planId: WorkspacePlanId, billingCycle: BillingCycle) {
  return getBillingPlan(planId).pricing[billingCycle].amountPaise;
}

export async function getWorkspaceBillingSummary(supabase: any, workspaceId: string): Promise<WorkspaceBillingSummary> {
  const { data, error } = await supabase
    .from('workspace_subscriptions')
    .select(
      'workspace_id, plan_id, billing_cycle, status, amount_paise, currency, provider_order_id, provider_payment_id, current_period_start, current_period_end, updated_at'
    )
    .eq('workspace_id', workspaceId)
    .maybeSingle();

  if (error) {
    if (isMissingRelationError(error, 'workspace_subscriptions')) {
      return null;
    }

    throw new Error(error.message || 'Failed to load workspace billing.');
  }

  if (!data || !isWorkspacePlanId(data.plan_id) || !isBillingCycle(data.billing_cycle)) {
    return null;
  }

  return {
    workspaceId: data.workspace_id,
    planId: data.plan_id,
    billingCycle: data.billing_cycle,
    status: data.status || 'pending',
    amountPaise: Number(data.amount_paise || 0),
    currency: data.currency || 'INR',
    providerOrderId: data.provider_order_id || null,
    providerPaymentId: data.provider_payment_id || null,
    currentPeriodStart: data.current_period_start || null,
    currentPeriodEnd: data.current_period_end || null,
    updatedAt: data.updated_at || null,
  };
}

export async function upsertWorkspaceSubscription(
  supabase: any,
  params: {
    workspaceId: string;
    userId: string;
    planId: WorkspacePlanId;
    billingCycle: BillingCycle;
    status: string;
    provider?: string;
    providerOrderId?: string | null;
    providerPaymentId?: string | null;
    currentPeriodStart?: string | null;
    currentPeriodEnd?: string | null;
  }
) {
  const amountPaise = buildPlanAmount(params.planId, params.billingCycle);
  const payload = {
    workspace_id: params.workspaceId,
    user_id: params.userId,
    plan_id: params.planId,
    billing_cycle: params.billingCycle,
    status: params.status,
    amount_paise: amountPaise,
    currency: 'INR',
    provider: params.provider || 'manual',
    provider_order_id: params.providerOrderId || null,
    provider_payment_id: params.providerPaymentId || null,
    current_period_start: params.currentPeriodStart || null,
    current_period_end: params.currentPeriodEnd || null,
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from('workspace_subscriptions')
    .upsert(payload, { onConflict: 'workspace_id' })
    .select(
      'workspace_id, plan_id, billing_cycle, status, amount_paise, currency, provider_order_id, provider_payment_id, current_period_start, current_period_end, updated_at'
    )
    .single();

  if (error) {
    throw new Error(error.message || 'Failed to update workspace subscription.');
  }

  return data;
}

export async function markWorkspaceSubscriptionActive(
  supabase: any,
  params: {
    workspaceId: string;
    userId: string;
    planId: WorkspacePlanId;
    billingCycle: BillingCycle;
    provider?: string;
    providerOrderId?: string | null;
    providerPaymentId?: string | null;
  }
) {
  const currentPeriodStart = new Date().toISOString();
  const currentPeriodEnd = getNextBillingDateIso(params.billingCycle, currentPeriodStart);

  return upsertWorkspaceSubscription(supabase, {
    ...params,
    status: 'active',
    currentPeriodStart,
    currentPeriodEnd,
  });
}

export async function recordPaymentTransaction(
  supabase: any,
  params: {
    workspaceId: string;
    userId: string;
    planId: WorkspacePlanId;
    billingCycle: BillingCycle;
    status: string;
    provider?: string;
    providerOrderId: string;
    providerPaymentId?: string | null;
    providerSignature?: string | null;
    providerPayload?: Record<string, any> | null;
  }
) {
  const payload = {
    workspace_id: params.workspaceId,
    user_id: params.userId,
    plan_id: params.planId,
    billing_cycle: params.billingCycle,
    amount_paise: buildPlanAmount(params.planId, params.billingCycle),
    currency: 'INR',
    provider: params.provider || 'manual',
    status: params.status,
    provider_order_id: params.providerOrderId,
    provider_payment_id: params.providerPaymentId || null,
    provider_signature: params.providerSignature || null,
    provider_payload: params.providerPayload || null,
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from('payment_transactions')
    .upsert(payload, { onConflict: 'provider_order_id' })
    .select('*')
    .single();

  if (error) {
    throw new Error(error.message || 'Failed to record payment transaction.');
  }

  return data;
}

export async function getPaymentTransactionByOrderId(supabase: any, providerOrderId: string) {
  const { data, error } = await supabase
    .from('payment_transactions')
    .select('*')
    .eq('provider_order_id', providerOrderId)
    .maybeSingle();

  if (error) {
    if (isMissingRelationError(error, 'payment_transactions')) {
      return null;
    }

    throw new Error(error.message || 'Failed to load payment transaction.');
  }

  return data || null;
}
