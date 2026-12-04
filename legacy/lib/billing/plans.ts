export type WorkspacePlanId = 'starter' | 'growth' | 'scale';
export type BillingCycle = 'monthly' | 'yearly';

export type BillingPlan = {
  id: WorkspacePlanId;
  name: string;
  badge?: string;
  marketing: {
    description: string;
    ctaLabel: string;
    featuresLabel: string;
    features: string[];
  };
  limits: {
    members: number;
    ideaEvaluationsPerMonth: number;
    activeProjectsLabel: string;
    gmailAccounts: number;
  };
  pricing: Record<
    BillingCycle,
    {
      amountPaise: number;
      displayPrice: string;
    }
  >;
};

const PLAN_IDS: WorkspacePlanId[] = ['starter', 'growth', 'scale'];
const BILLING_CYCLES: BillingCycle[] = ['monthly', 'yearly'];

export const BILLING_PLANS: BillingPlan[] = [
  {
    id: 'starter',
    name: 'Starter',
    marketing: {
      description: 'Best for solo founders and tiny teams getting their first workflow in place.',
      ctaLabel: 'Start Starter',
      featuresLabel: 'Lean setup',
      features: [
        'Up to 2 members in one workspace',
        '4 AI idea evaluations each month',
        'Tasks, notes, basic finance view, and calendar basics',
        '1 Gmail account with basic AI email drafting',
        'PDF export for idea and workspace summaries',
      ],
    },
    limits: {
      members: 2,
      ideaEvaluationsPerMonth: 4,
      activeProjectsLabel: 'Up to 3 active ideas or projects',
      gmailAccounts: 1,
    },
    pricing: {
      monthly: {
        amountPaise: 4900,
        displayPrice: 'Rs 49',
      },
      yearly: {
        amountPaise: 49900,
        displayPrice: 'Rs 499',
      },
    },
  },
  {
    id: 'growth',
    name: 'Growth',
    badge: 'Most Popular',
    marketing: {
      description: 'Best for active startup teams that need collaboration, accountability, and shared execution.',
      ctaLabel: 'Choose Growth',
      featuresLabel: 'Everything in Starter, plus',
      features: [
        'Up to 5 members and up to 10 active ideas or projects',
        '12 AI idea evaluations each month',
        'Shared workspace collaboration with task assignment and team notes',
        'Comments, simple activity history, and shared execution visibility',
        '2 Gmail accounts, meeting scheduling, and PDF plus PPT export',
      ],
    },
    limits: {
      members: 5,
      ideaEvaluationsPerMonth: 12,
      activeProjectsLabel: 'Up to 10 active ideas or projects',
      gmailAccounts: 2,
    },
    pricing: {
      monthly: {
        amountPaise: 8600,
        displayPrice: 'Rs 86',
      },
      yearly: {
        amountPaise: 89900,
        displayPrice: 'Rs 899',
      },
    },
  },
  {
    id: 'scale',
    name: 'Scale',
    marketing: {
      description: 'Best for growing teams running deeper collaboration, heavier AI usage, and multi-team operations.',
      ctaLabel: 'Choose Scale',
      featuresLabel: 'Everything in Growth, plus',
      features: [
        'Up to 15 members with a higher project ceiling',
        '60 AI idea evaluations each month',
        'Role-based access, advanced collaboration, and shared templates',
        'Multi-account email workspace and full AI command centre access',
        'Advanced pitch deck export and faster support for operating teams',
      ],
    },
    limits: {
      members: 15,
      ideaEvaluationsPerMonth: 60,
      activeProjectsLabel: 'Higher project ceiling for growing teams',
      gmailAccounts: 5,
    },
    pricing: {
      monthly: {
        amountPaise: 17900,
        displayPrice: 'Rs 179',
      },
      yearly: {
        amountPaise: 184900,
        displayPrice: 'Rs 1849',
      },
    },
  },
];

const BILLING_PLAN_MAP = new Map(BILLING_PLANS.map((plan) => [plan.id, plan]));

export function isWorkspacePlanId(value: string | null | undefined): value is WorkspacePlanId {
  return !!value && PLAN_IDS.includes(value as WorkspacePlanId);
}

export function isBillingCycle(value: string | null | undefined): value is BillingCycle {
  return !!value && BILLING_CYCLES.includes(value as BillingCycle);
}

export function getBillingPlan(planId: WorkspacePlanId) {
  return BILLING_PLAN_MAP.get(planId) || BILLING_PLANS[0];
}

export function getBillingPlanById(value: string | null | undefined) {
  if (!isWorkspacePlanId(value)) {
    return null;
  }

  return getBillingPlan(value);
}

export function getDefaultBillingSelection() {
  return {
    planId: 'growth' as WorkspacePlanId,
    billingCycle: 'yearly' as BillingCycle,
  };
}

export function getPricingPeriodLabel(billingCycle: BillingCycle) {
  return billingCycle === 'yearly' ? 'per workspace / year' : 'per workspace / month';
}

export function getNextBillingDateIso(
  billingCycle: BillingCycle,
  fromDate: string | Date = new Date()
) {
  const date = typeof fromDate === 'string' ? new Date(fromDate) : new Date(fromDate);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  if (billingCycle === 'yearly') {
    date.setFullYear(date.getFullYear() + 1);
  } else {
    date.setMonth(date.getMonth() + 1);
  }

  return date.toISOString();
}
