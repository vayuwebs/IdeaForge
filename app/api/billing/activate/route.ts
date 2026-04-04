import { NextResponse } from 'next/server';
import { getAccessContext } from '@/lib/access';
import { getBillingPlanById, isBillingCycle } from '@/lib/billing/plans';
import {
  markWorkspaceSubscriptionActive,
  recordPaymentTransaction,
} from '@/lib/billing/workspace-billing';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase-admin';

export async function POST(request: Request) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }

  const access = await getAccessContext(supabase, user);

  if (!access.canManageWorkspace || !access.workspace?.id) {
    return NextResponse.json({ success: false, error: 'Workspace billing requires owner or admin access.' }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const plan = getBillingPlanById(body?.planId);
  const requestedBillingCycle = typeof body?.billingCycle === 'string' ? body.billingCycle : null;
  const billingCycle = isBillingCycle(requestedBillingCycle) ? requestedBillingCycle : null;

  if (!plan || !billingCycle) {
    return NextResponse.json({ success: false, error: 'Invalid plan selection.' }, { status: 400 });
  }

  const admin = createAdminClient();
  const mockOrderId = `mock_order_${Date.now()}`;
  const mockPaymentId = `mock_payment_${Date.now()}`;

  try {
    await recordPaymentTransaction(admin as any, {
      workspaceId: access.workspace.id,
      userId: user.id,
      planId: plan.id,
      billingCycle,
      status: 'paid',
      provider: 'manual',
      providerOrderId: mockOrderId,
      providerPaymentId: mockPaymentId,
      providerPayload: {
        mode: 'mock_authorized',
        workspaceName: access.workspace.name || 'IdeaForge Workspace',
      },
    });

    await markWorkspaceSubscriptionActive(admin as any, {
      workspaceId: access.workspace.id,
      userId: user.id,
      planId: plan.id,
      billingCycle,
      provider: 'manual',
      providerOrderId: mockOrderId,
      providerPaymentId: mockPaymentId,
    });

    return NextResponse.json({
      success: true,
      message: `${plan.name} is now active for ${access.workspace.name || 'your workspace'}.`,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to activate the workspace plan.';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
