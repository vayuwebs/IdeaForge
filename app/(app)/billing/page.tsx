import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowRight, CreditCard, ShieldCheck } from 'lucide-react';
import { cookies } from 'next/headers';
import WorkspaceBillingClient from '@/components/billing/workspace-billing-client';
import { getAccessContext } from '@/lib/access';
import {
  getDefaultBillingSelection,
  type BillingCycle,
  type WorkspacePlanId,
} from '@/lib/billing/plans';
import { readBillingSelectionFromCookies } from '@/lib/billing/selection';
import { getWorkspaceBillingSummary } from '@/lib/billing/workspace-billing';
import { createClient } from '@/lib/supabase/server';

export default async function BillingPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login?next=%2Fbilling');
  }

  const access = await getAccessContext(supabase, user);

  if (!access.canManageWorkspace) {
    return (
      <div className="min-h-screen bg-background px-8 py-10 text-slate-900">
        <div className="mx-auto max-w-3xl rounded-[2rem] bg-white p-8 shadow-sm ring-1 ring-[rgba(169,180,185,0.12)]">
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-slate-400">Billing Access</p>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight text-[#243041]">
            Billing is available to workspace owners and admins.
          </h1>
          <p className="mt-3 text-sm leading-7 text-slate-500">
            Your current role does not include workspace billing permissions. Ask an owner or admin to manage the subscription for this workspace.
          </p>
          <Link
            href="/dashboard"
            className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#35527d] px-5 py-3 text-sm font-semibold text-white shadow-[0_18px_34px_rgba(53,82,125,0.18)] transition hover:bg-[#2c4567]"
          >
            Back to Dashboard
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    );
  }

  const workspaceId = access.workspace?.id;
  const currentSubscription = workspaceId ? await getWorkspaceBillingSummary(supabase, workspaceId) : null;
  const cookieSelection = readBillingSelectionFromCookies(cookies());
  const defaultSelection = getDefaultBillingSelection();
  const initialSelection = currentSubscription
    ? {
        planId: currentSubscription.planId,
        billingCycle: currentSubscription.billingCycle,
      }
    : cookieSelection || defaultSelection;

  return (
    <div className="min-h-screen bg-background pb-24 text-slate-900 md:pb-12">
      <div className="mx-auto max-w-7xl px-8 py-8">
        <section className="mb-8 flex flex-col gap-6 rounded-[2rem] bg-white p-8 shadow-sm ring-1 ring-[rgba(169,180,185,0.12)] lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <p className="text-xs font-bold uppercase tracking-[0.24em] text-slate-400">Workspace Billing</p>
            <h1 className="mt-4 text-4xl font-semibold tracking-[-0.05em] text-[#243041]">
              Activate a plan for {access.workspace?.name || 'your workspace'}.
            </h1>
            <p className="mt-4 text-base leading-8 text-slate-500">
              Billing is attached to the workspace, not each person. Once a plan is active, its limits and features apply across the team.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-[1.5rem] bg-[#f8fafc] px-5 py-4">
              <div className="flex items-center gap-2 text-[#35527d]">
                <CreditCard className="h-4 w-4" />
                <span className="text-xs font-semibold uppercase tracking-[0.18em]">Current Status</span>
              </div>
              <p className="mt-3 text-lg font-semibold text-[#243041]">
                {currentSubscription ? currentSubscription.status : 'No active subscription'}
              </p>
            </div>
            <div className="rounded-[1.5rem] bg-[#f8fafc] px-5 py-4">
              <div className="flex items-center gap-2 text-[#35527d]">
                <ShieldCheck className="h-4 w-4" />
                <span className="text-xs font-semibold uppercase tracking-[0.18em]">Workspace Role</span>
              </div>
              <p className="mt-3 text-lg font-semibold text-[#243041]">
                {access.role.charAt(0).toUpperCase() + access.role.slice(1)}
              </p>
            </div>
          </div>
        </section>

        <WorkspaceBillingClient
          workspaceName={access.workspace?.name || 'IdeaForge Workspace'}
          currentSubscription={
            currentSubscription
              ? {
                  planId: currentSubscription.planId as WorkspacePlanId,
                  billingCycle: currentSubscription.billingCycle as BillingCycle,
                  status: currentSubscription.status,
                  currentPeriodEnd: currentSubscription.currentPeriodEnd,
                }
              : null
          }
          initialSelection={initialSelection}
        />
      </div>
    </div>
  );
}
