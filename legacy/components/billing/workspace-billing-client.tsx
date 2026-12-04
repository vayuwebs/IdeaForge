'use client';

import { AnimatePresence, motion } from 'motion/react';
import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Check,
  CreditCard,
  Receipt,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  BILLING_PLANS,
  getBillingPlan,
  getPricingPeriodLabel,
  type BillingCycle,
  type WorkspacePlanId,
} from '@/lib/billing/plans';

type WorkspaceBillingClientProps = {
  workspaceName: string;
  currentSubscription: {
    planId: WorkspacePlanId;
    billingCycle: BillingCycle;
    status: string;
    currentPeriodEnd: string | null;
  } | null;
  initialSelection: {
    planId: WorkspacePlanId;
    billingCycle: BillingCycle;
  };
};

type MockInvoice = {
  id: string;
  label: string;
  amount: string;
  status: string;
  date: string;
};

function formatDate(value?: string | null) {
  if (!value) return 'No renewal date yet';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'No renewal date yet';
  return date.toLocaleDateString('en-IN', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function getMockSeatUsage(planId: WorkspacePlanId) {
  if (planId === 'starter') return 2;
  if (planId === 'growth') return 4;
  return 9;
}

function getMockIdeaUsage(planId: WorkspacePlanId) {
  if (planId === 'starter') return 3;
  if (planId === 'growth') return 8;
  return 37;
}

function getMockInvoices(planId: WorkspacePlanId, billingCycle: BillingCycle): MockInvoice[] {
  const plan = getBillingPlan(planId);
  const price = plan.pricing[billingCycle].displayPrice;

  return [
    {
      id: 'inv-current',
      label: `${plan.name} workspace authorization`,
      amount: price,
      status: 'Authorized',
      date: 'Today',
    },
    {
      id: 'inv-last',
      label: 'Workspace onboarding credit',
      amount: 'INR 0',
      status: 'Applied',
      date: '2 days ago',
    },
  ];
}

export default function WorkspaceBillingClient({
  workspaceName,
  currentSubscription,
  initialSelection,
}: WorkspaceBillingClientProps) {
  const router = useRouter();
  const [selectedPlanId, setSelectedPlanId] = useState<WorkspacePlanId>(initialSelection.planId);
  const [billingCycle, setBillingCycle] = useState<BillingCycle>(initialSelection.billingCycle);
  const [isLoading, setIsLoading] = useState(false);
  const [isCycleChanging, setIsCycleChanging] = useState(false);
  const [activeAction, setActiveAction] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [messageTone, setMessageTone] = useState<'neutral' | 'success' | 'error'>('neutral');

  const selectedPlan = useMemo(() => getBillingPlan(selectedPlanId), [selectedPlanId]);
  const previewPlanId = currentSubscription?.planId || selectedPlanId;
  const previewCycle = currentSubscription?.billingCycle || billingCycle;
  const previewPlan = getBillingPlan(previewPlanId);
  const previewSeatUsage = getMockSeatUsage(previewPlanId);
  const previewIdeaUsage = getMockIdeaUsage(previewPlanId);
  const mockInvoices = getMockInvoices(previewPlanId, previewCycle);

  async function handleActivatePlan() {
    try {
      setIsLoading(true);
      setActiveAction('activate');
      setMessage(null);
      setMessageTone('neutral');

      const response = await fetch('/api/billing/activate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          planId: selectedPlanId,
          billingCycle,
        }),
      });

      const payload = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(payload?.error || 'Unable to authorize the selected plan.');
      }

      setMessageTone('success');
      setMessage(payload?.message || `${selectedPlan.name} is now active for this workspace.`);
      router.refresh();
    } catch (error) {
      setMessageTone('error');
      setMessage(error instanceof Error ? error.message : 'Something went wrong while activating the plan.');
    } finally {
      setIsLoading(false);
      setActiveAction(null);
    }
  }

  function handleSelectPlan(planId: WorkspacePlanId) {
    setActiveAction(`plan-${planId}`);
    setSelectedPlanId(planId);

    window.setTimeout(() => {
      setActiveAction(null);
    }, 260);
  }

  function handleCycleChange(nextCycle: BillingCycle) {
    if (nextCycle === billingCycle) return;

    setIsCycleChanging(true);
    setBillingCycle(nextCycle);

    window.setTimeout(() => {
      setIsCycleChanging(false);
    }, 280);
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
      <section className="space-y-4">
        <motion.div
          layout
          className="inline-flex items-center rounded-full border border-[#d6dee8] bg-white px-1 py-1 shadow-sm"
          animate={isCycleChanging ? { scale: [1, 0.985, 1] } : undefined}
          transition={{ duration: 0.28 }}
        >
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={() => handleCycleChange('monthly')}
            className={`rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] transition ${
              billingCycle === 'monthly'
                ? 'bg-[#35527d] text-white shadow-[0_8px_18px_rgba(53,82,125,0.18)]'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Monthly
          </motion.button>
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={() => handleCycleChange('yearly')}
            className={`rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] transition ${
              billingCycle === 'yearly'
                ? 'bg-[#35527d] text-white shadow-[0_8px_18px_rgba(53,82,125,0.18)]'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Yearly
          </motion.button>
        </motion.div>

        <div className="grid gap-4">
          {BILLING_PLANS.map((plan, index) => {
            const isSelected = plan.id === selectedPlanId;
            const isCurrent =
              currentSubscription?.planId === plan.id &&
              currentSubscription?.billingCycle === billingCycle &&
              currentSubscription?.status === 'active';

            return (
              <motion.button
                key={plan.id}
                type="button"
                onClick={() => handleSelectPlan(plan.id)}
                initial={{ opacity: 0, y: 10 }}
                animate={{
                  opacity: 1,
                  y: 0,
                  scale: activeAction === `plan-${plan.id}` ? 0.985 : 1,
                }}
                transition={{ delay: index * 0.04, duration: 0.28 }}
                whileHover={{ y: -4 }}
                whileTap={{ scale: 0.985 }}
                className={`rounded-[1.5rem] border p-5 text-left transition ${
                  isSelected
                    ? 'border-[#35527d]/30 bg-white shadow-[0_18px_36px_rgba(53,82,125,0.10)]'
                    : 'border-[#dbe3eb] bg-white/80 hover:border-[#35527d]/18 hover:bg-white'
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-xl font-semibold tracking-tight text-[#243041]">{plan.name}</h3>
                      {plan.badge ? (
                        <span className="rounded-full bg-[#e8eef7] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#35527d]">
                          {plan.badge}
                        </span>
                      ) : null}
                      {isCurrent ? (
                        <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-700">
                          Active
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500">{plan.marketing.description}</p>
                  </div>
                  <div className="text-right">
                    <div className="text-3xl font-semibold tracking-[-0.05em] text-[#243041]">
                      {plan.pricing[billingCycle].displayPrice}
                    </div>
                    <div className="mt-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                      {getPricingPeriodLabel(billingCycle)}
                    </div>
                  </div>
                </div>

                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  {plan.marketing.features.map((feature) => (
                    <motion.div
                      key={feature}
                      layout
                      className="flex items-start gap-2 rounded-xl bg-[#f8fafc] px-3 py-3 text-sm text-slate-600"
                    >
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#35527d]" />
                      <span>{feature}</span>
                    </motion.div>
                  ))}
                </div>
              </motion.button>
            );
          })}
        </div>
      </section>

      <motion.aside
        layout
        className="space-y-5 rounded-[1.8rem] bg-[#243041] p-6 text-white shadow-[0_28px_64px_rgba(36,48,65,0.18)]"
      >
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-[0.2em] text-white/55">Workspace Billing</p>
            <h3 className="mt-2 text-[2rem] font-semibold tracking-[-0.05em]">{selectedPlan.name}</h3>
          </div>
          <motion.div
            animate={isLoading ? { rotate: 360 } : { rotate: 0 }}
            transition={isLoading ? { duration: 1.4, repeat: Infinity, ease: 'linear' } : { duration: 0.3 }}
            className="rounded-2xl bg-white/8 p-3"
          >
            <CreditCard className="h-5 w-5 text-[#cfd8e4]" />
          </motion.div>
        </div>

        <div className="rounded-[1.35rem] border border-white/10 bg-white/6 p-4">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[12px] font-semibold uppercase tracking-[0.2em] text-white/50">
              {workspaceName}
            </p>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/72">
              <Sparkles className="h-3 w-3" />
              Mock auth
            </span>
          </div>
          <div className="mt-3 flex items-end gap-2">
            <span className="text-[2.5rem] font-semibold tracking-[-0.06em]">
              {selectedPlan.pricing[billingCycle].displayPrice}
            </span>
            <span className="pb-1 text-sm text-white/58">{getPricingPeriodLabel(billingCycle)}</span>
          </div>
          <p className="mt-2 text-sm leading-6 text-white/60">
            This demo flow authorizes the selected workspace plan instantly without checking a real payment.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <motion.div whileHover={{ y: -2 }} className="rounded-[1.25rem] border border-white/10 bg-white/6 p-4">
            <div className="flex items-center gap-2 text-white/72">
              <Users className="h-4 w-4" />
              <span className="text-sm font-medium">Seats</span>
            </div>
            <p className="mt-3 text-2xl font-semibold text-white">
              {previewSeatUsage}/{previewPlan.limits.members}
            </p>
            <p className="mt-1 text-xs text-white/54">Used across your active workspace members</p>
          </motion.div>
          <motion.div whileHover={{ y: -2 }} className="rounded-[1.25rem] border border-white/10 bg-white/6 p-4">
            <div className="flex items-center gap-2 text-white/72">
              <Sparkles className="h-4 w-4" />
              <span className="text-sm font-medium">AI usage</span>
            </div>
            <p className="mt-3 text-2xl font-semibold text-white">
              {previewIdeaUsage}/{previewPlan.limits.ideaEvaluationsPerMonth}
            </p>
            <p className="mt-1 text-xs text-white/54">Idea evaluations tracked this billing cycle</p>
          </motion.div>
        </div>

        <div className="space-y-3 rounded-[1.35rem] border border-white/10 bg-white/6 p-4">
          <div className="flex items-center gap-2 text-white/80">
            <ShieldCheck className="h-4 w-4" />
            <span className="text-sm font-medium">Current billing status</span>
          </div>
          {currentSubscription ? (
            <>
              <p className="text-base font-semibold text-white">
                {getBillingPlan(currentSubscription.planId).name} - {currentSubscription.status}
              </p>
              <p className="text-sm leading-6 text-white/62">
                {currentSubscription.status === 'active'
                  ? `Renews on ${formatDate(currentSubscription.currentPeriodEnd)}.`
                  : 'This workspace has a billing record, but it is not active yet.'}
              </p>
            </>
          ) : (
            <>
              <p className="text-base font-semibold text-white">
                {previewPlan.name} - ready to authorize
              </p>
              <p className="text-sm leading-6 text-white/62">
                Choose a plan and activate it to apply the mock subscription across this workspace.
              </p>
            </>
          )}
        </div>

        <div className="rounded-[1.35rem] border border-white/10 bg-white/6 p-4">
          <div className="flex items-center gap-2 text-white/80">
            <Receipt className="h-4 w-4" />
            <span className="text-sm font-medium">Recent billing activity</span>
          </div>
          <div className="mt-4 space-y-3">
            {mockInvoices.map((invoice) => (
              <motion.div
                key={invoice.id}
                layout
                whileHover={{ x: 2 }}
                className="rounded-xl border border-white/8 bg-white/6 px-3 py-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-white">{invoice.label}</p>
                    <p className="mt-1 text-xs text-white/54">{invoice.date}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-white">{invoice.amount}</p>
                    <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/46">
                      {invoice.status}
                    </p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        <AnimatePresence mode="wait">
          {message ? (
            <motion.div
              key={message}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className={`rounded-2xl px-4 py-3 text-sm leading-6 ${
                messageTone === 'success'
                  ? 'bg-emerald-50 text-emerald-700'
                  : messageTone === 'error'
                    ? 'bg-red-50 text-red-700'
                    : 'bg-[#eef3f8] text-[#526071]'
              }`}
            >
              {message}
            </motion.div>
          ) : null}
        </AnimatePresence>

        <motion.button
          type="button"
          onClick={handleActivatePlan}
          disabled={isLoading}
          whileHover={isLoading ? undefined : { y: -2, scale: 1.01 }}
          whileTap={isLoading ? undefined : { scale: 0.985 }}
          animate={
            isLoading
              ? { scale: [1, 0.995, 1], opacity: [1, 0.9, 1] }
              : { scale: 1, opacity: 1 }
          }
          transition={isLoading ? { duration: 1, repeat: Infinity, ease: 'easeInOut' } : { duration: 0.2 }}
          className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#dce6f2] px-6 py-3 text-sm font-semibold text-[#243041] shadow-[0_16px_32px_rgba(220,230,242,0.08)] transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-70"
        >
          {isLoading ? <RefreshCw className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
          {isLoading
            ? 'Authorizing workspace...'
            : currentSubscription?.status === 'active'
              ? 'Switch to This Plan'
              : 'Authorize This Plan'}
        </motion.button>

        <p className="text-center text-[11px] uppercase tracking-[0.18em] text-white/42">
          Demo billing mode - instant authorization enabled
        </p>
      </motion.aside>
    </div>
  );
}
