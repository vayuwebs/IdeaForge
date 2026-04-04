import {
  getDefaultBillingSelection,
  isBillingCycle,
  isWorkspacePlanId,
  type BillingCycle,
  type WorkspacePlanId,
} from '@/lib/billing/plans';

export const SELECTED_PLAN_COOKIE = 'ideaforge_selected_plan';
export const SELECTED_BILLING_COOKIE = 'ideaforge_selected_billing';
export const PLAN_SELECTION_COOKIE_MAX_AGE = 60 * 60 * 24 * 30;

export type BillingSelection = {
  planId: WorkspacePlanId;
  billingCycle: BillingCycle;
};

type CookieStoreLike = {
  get(name: string): { value?: string } | undefined;
};

export function getBillingSelectionFromValues(
  planId: string | null | undefined,
  billingCycle: string | null | undefined
): BillingSelection | null {
  if (!isWorkspacePlanId(planId) || !isBillingCycle(billingCycle)) {
    return null;
  }

  return {
    planId,
    billingCycle,
  };
}

export function readBillingSelectionFromCookies(cookieStore: CookieStoreLike) {
  return getBillingSelectionFromValues(
    cookieStore.get(SELECTED_PLAN_COOKIE)?.value,
    cookieStore.get(SELECTED_BILLING_COOKIE)?.value
  );
}

export function readBillingSelectionFromUser(user: { user_metadata?: Record<string, any> } | null | undefined) {
  return getBillingSelectionFromValues(
    user?.user_metadata?.selected_plan_id,
    user?.user_metadata?.selected_billing_cycle
  );
}

export function getResolvedBillingSelection(options: {
  cookieSelection?: BillingSelection | null;
  userSelection?: BillingSelection | null;
  fallback?: BillingSelection;
}) {
  return options.cookieSelection || options.userSelection || options.fallback || getDefaultBillingSelection();
}
