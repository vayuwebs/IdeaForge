import Link from 'next/link';
import {
  AlertCircle,
  ArrowRight,
  Box,
  Building2,
  Calendar,
  CheckCircle2,
  CheckSquare,
  Lightbulb,
  Rocket,
  Shield,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { getAccessContext } from '@/lib/access';
import { getBillingPlan } from '@/lib/billing/plans';
import { getWorkspaceBillingSummary } from '@/lib/billing/workspace-billing';
import { getUserDisplayName } from '@/lib/profiles';
import { getGoogleTokensFromSupabaseSession } from '@/lib/google-session';
import { getPrimaryGoogleAccount, getGoogleTokens } from '@/lib/google-account';
import { listCalendarEvents } from '@/lib/google-calendar';
import { generateDashboardBriefing } from '@/lib/dashboard-briefing';

function formatShortDate(value?: string | null) {
  if (!value) return 'No date';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'No date';
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatTime(value?: string | null) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });
}

function formatCurrency(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: currency || 'INR',
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${currency || 'INR'} ${amount.toFixed(0)}`;
  }
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export default async function DashboardPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return null;
  }

  const access = await getAccessContext(supabase, user);
  const ownerName = await getUserDisplayName(supabase, user);
  const firstName = ownerName.split(' ')[0] || 'there';
  const roleLabel = access.role.charAt(0).toUpperCase() + access.role.slice(1);
  const workspaceName = access.workspace?.name || 'IdeaForge Workspace';
  const billingSummary = access.workspace?.id
    ? await getWorkspaceBillingSummary(supabase, access.workspace.id)
    : null;
  const currentPlan = billingSummary ? getBillingPlan(billingSummary.planId) : null;

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const startOfWeek = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7);
  const startOfPreviousWeek = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 14);

  const [
    ideasCountResult,
    ideasThisWeekResult,
    ideasPreviousWeekResult,
    recentIdeasResult,
    dueTodayCountResult,
    overdueCountResult,
    nextTaskResult,
    openTasksResult,
    financeResult,
  ] = await Promise.all([
    supabase.from('ideas').select('*', { count: 'exact', head: true }).eq('user_id', user.id),
    supabase
      .from('ideas')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .gte('created_at', startOfWeek.toISOString()),
    supabase
      .from('ideas')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .gte('created_at', startOfPreviousWeek.toISOString())
      .lt('created_at', startOfWeek.toISOString()),
    supabase
      .from('ideas')
      .select('id,title,overall_score,created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(3),
    supabase
      .from('tasks')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .neq('status', 'done')
      .gte('due_date', startOfToday.toISOString())
      .lt('due_date', endOfToday.toISOString()),
    supabase
      .from('tasks')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .neq('status', 'done')
      .lt('due_date', now.toISOString()),
    supabase
      .from('tasks')
      .select('title,due_date,priority')
      .eq('user_id', user.id)
      .neq('status', 'done')
      .not('due_date', 'is', null)
      .order('due_date', { ascending: true })
      .limit(1)
      .maybeSingle(),
    supabase
      .from('tasks')
      .select('id,status,priority,due_date,ai_risk_flag')
      .eq('user_id', user.id)
      .neq('status', 'done'),
    supabase
      .from('expenses')
      .select('amount,currency,description,expense_date')
      .eq('user_id', user.id)
      .order('expense_date', { ascending: false })
      .limit(50),
  ]);

  const ideasCount = ideasCountResult.count || 0;
  const ideasThisWeek = ideasThisWeekResult.count || 0;
  const ideasPreviousWeek = ideasPreviousWeekResult.count || 0;
  const recentIdeas = recentIdeasResult.data || [];
  const dueTodayCount = dueTodayCountResult.count || 0;
  const overdueCount = overdueCountResult.count || 0;
  const nextTask = nextTaskResult.data || null;
  const openTasks = openTasksResult.data || [];
  const financeEntries = financeResult.data || [];

  const currency = financeEntries[0]?.currency || 'INR';
  const totalIncome = financeEntries
    .filter((entry) => Number(entry.amount) > 0)
    .reduce((sum, entry) => sum + Number(entry.amount), 0);
  const totalExpenses = financeEntries
    .filter((entry) => Number(entry.amount) < 0)
    .reduce((sum, entry) => sum + Math.abs(Number(entry.amount)), 0);
  const balance = totalIncome - totalExpenses;

  let meetingsTodayCount = 0;
  let nextMeeting: { summary?: string | null; startsAt?: string | null } | null = null;

  try {
    const sessionTokens = await getGoogleTokensFromSupabaseSession(supabase);
    const account = await getPrimaryGoogleAccount(supabase, user);
    const activeTokens = sessionTokens || getGoogleTokens(account);

    if (activeTokens) {
      const events = await listCalendarEvents(
        activeTokens,
        startOfToday.toISOString(),
        endOfToday.toISOString()
      );
      const normalizedEvents = (events || []).map((event: any) => ({
        summary: event.summary || null,
        startsAt: event.start?.dateTime || event.start?.date || null,
      }));
      meetingsTodayCount = normalizedEvents.length;
      nextMeeting = normalizedEvents[0] || null;
    }
  } catch (error) {
    console.error('Dashboard calendar load failed:', error);
  }

  const atRiskCount = openTasks.filter((task) => task.ai_risk_flag).length;
  const highPriorityCount = openTasks.filter((task) => (task.priority || '').toLowerCase() === 'high').length;
  const healthScore = clamp(
    100 - overdueCount * 12 - dueTodayCount * 4 - atRiskCount * 10 - Math.max(0, highPriorityCount - 2) * 3 + (balance >= 0 ? 4 : -6),
    18,
    98
  );
  const healthLabel =
    healthScore >= 85 ? 'Excellent' :
    healthScore >= 70 ? 'Good' :
    healthScore >= 55 ? 'Watch' :
    'Risk';

  const ideaChangeText =
    ideasPreviousWeek > 0
      ? `${Math.round(((ideasThisWeek - ideasPreviousWeek) / ideasPreviousWeek) * 100)}% vs last week`
      : ideasThisWeek > 0
        ? `${ideasThisWeek} added this week`
        : 'No new ideas this week';

  const briefingData = await generateDashboardBriefing({
    ownerName,
    ideaCount: ideasCount,
    latestIdea: recentIdeas[0]
      ? {
          title: recentIdeas[0].title || null,
          overallScore: recentIdeas[0].overall_score ?? null,
        }
      : null,
    dueTodayCount,
    overdueCount,
    nextTask: nextTask
      ? {
          title: nextTask.title || null,
          dueDate: nextTask.due_date || null,
          priority: nextTask.priority || null,
        }
      : null,
    todayMeetingsCount: meetingsTodayCount,
    nextMeeting,
    balance,
    income: totalIncome,
    expenses: totalExpenses,
    currency,
    latestExpense: financeEntries[0]
      ? {
          description: financeEntries[0].description || null,
          amount: Number(financeEntries[0].amount),
          expenseDate: financeEntries[0].expense_date || null,
        }
      : null,
  });

  const roleSummaryCards = [
    {
      title: 'Workspace',
      value: workspaceName,
      helper: access.canManageWorkspace
        ? 'You can structure teams, permissions, and operating cadence.'
        : 'You are working within a shared workspace context.',
      icon: Building2,
    },
    {
      title: 'Current Role',
      value: roleLabel,
      helper: access.canAssignTasks
        ? 'This role can assign work and coordinate execution.'
        : 'This role is optimized for visibility and focused execution.',
      icon: Shield,
    },
    {
      title: 'Teams in Scope',
      value: String(access.teams.length || 1),
      helper: access.teams.length
        ? access.teams.map((team) => team.name).join(', ')
        : 'Team assignments will appear here after setup.',
      icon: Users,
    },
  ];

  return (
    <div className="min-h-screen bg-background pb-24 text-slate-900 md:pb-12">
      <div className="mx-auto max-w-7xl px-8 py-8">
        <section className="mb-8 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <h2 className="text-4xl font-semibold tracking-tight text-[#2a3439] md:text-5xl">
              Good morning, {firstName}
            </h2>
            <p className="mt-2 text-lg font-medium text-[#566166]">
              {access.role === 'owner' || access.role === 'admin'
                ? 'Your workspace view is ready with teams, execution signals, and idea intelligence.'
                : access.role === 'manager'
                  ? 'Your manager view is ready with team context, execution signals, and the latest idea inputs.'
                  : 'Your focused work view is ready with team context, execution priorities, and idea intelligence.'}
            </p>
          </div>
          <div className="flex gap-3">
            <Link
              href="/management/teams"
              className="rounded-xl bg-white px-5 py-2.5 text-sm font-medium text-[#455f87] shadow-sm ring-1 ring-[rgba(169,180,185,0.15)] transition-all hover:bg-[#f0f4f7]"
            >
              Team Setup
            </Link>
            <Link
              href="/evaluate"
              className="rounded-xl bg-[#455f87] px-5 py-2.5 text-sm font-medium text-white shadow-[0_18px_36px_rgba(69,95,135,0.16)] transition-all hover:bg-[#39537a]"
            >
              Evaluate New Idea
            </Link>
          </div>
        </section>

        <section className="mb-10 grid grid-cols-1 gap-6 md:grid-cols-3">
          {roleSummaryCards.map((card) => (
            <div key={card.title} className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-[rgba(169,180,185,0.12)]">
              <div className="flex items-start justify-between">
                <p className="text-xs font-bold uppercase tracking-widest text-slate-500">{card.title}</p>
                <card.icon className="h-5 w-5 text-accent" />
              </div>
              <h3 className="mt-4 text-xl font-bold text-navy">{card.value}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-500">{card.helper}</p>
            </div>
          ))}
        </section>

        {access.canManageWorkspace && (!billingSummary || billingSummary.status !== 'active') ? (
          <section className="mb-10 rounded-2xl border border-[#d8e0e8] bg-[#fff7ed] p-6 shadow-sm ring-1 ring-[rgba(169,180,185,0.12)]">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-[#c26b27]">Billing Action</p>
                <h3 className="mt-2 text-2xl font-semibold tracking-tight text-[#2a3439]">
                  {currentPlan ? `${currentPlan.name} is selected but not active yet.` : 'Choose a workspace plan to unlock billing.'}
                </h3>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-[#7b5d42]">
                  {currentPlan
                    ? `${workspaceName} is queued for ${currentPlan.pricing[billingSummary?.billingCycle || 'monthly'].displayPrice} ${billingSummary?.billingCycle === 'yearly' ? 'yearly' : 'monthly'} billing. Authorize the selected plan in demo billing to activate it.`
                    : 'You have the pricing table wired up already. The last step is activating a workspace plan in demo billing.'}
                </p>
              </div>
              <Link
                href="/billing"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#455f87] px-5 py-3 text-sm font-medium text-white shadow-[0_18px_36px_rgba(69,95,135,0.16)] transition-all hover:bg-[#39537a]"
              >
                Open Billing
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </section>
        ) : null}

        <div className="mb-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-[rgba(169,180,185,0.12)]">
            <div className="mb-4 flex items-start justify-between">
              <p className="text-xs font-bold uppercase tracking-widest text-slate-500">Ideas Evaluated</p>
              <Lightbulb className="h-5 w-5 text-accent" />
            </div>
            <div className="flex items-end justify-between">
              <div>
                <h3 className="text-3xl font-bold leading-none text-navy">{ideasCount}</h3>
                <p className="mt-2 flex items-center gap-1 text-[10px] font-bold text-success">
                  <TrendingUp className="h-3 w-3" /> {ideaChangeText}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-[rgba(169,180,185,0.12)]">
            <div className="mb-4 flex items-start justify-between">
              <p className="text-xs font-bold uppercase tracking-widest text-slate-500">Tasks Due Today</p>
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-danger text-[10px] font-bold text-white">
                {String(dueTodayCount).padStart(2, '0')}
              </span>
            </div>
            <div className="flex items-end justify-between">
              <h3 className="text-3xl font-bold leading-none text-navy">{String(dueTodayCount).padStart(2, '0')}</h3>
              <div className="rounded-lg bg-red-50 p-2">
                <AlertCircle className="h-5 w-5 text-danger" />
              </div>
            </div>
            <p className="mt-3 text-[10px] font-medium italic text-slate-500">
              {nextTask?.title
                ? `Next: ${nextTask.title}${nextTask.due_date ? ` (${formatTime(nextTask.due_date) || formatShortDate(nextTask.due_date)})` : ''}`
                : overdueCount > 0
                  ? `${overdueCount} overdue task${overdueCount === 1 ? '' : 's'} need attention`
                  : 'No urgent task deadline scheduled'}
            </p>
          </div>

          <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-[rgba(169,180,185,0.12)]">
            <div className="mb-4 flex items-start justify-between">
              <p className="text-xs font-bold uppercase tracking-widest text-slate-500">Meetings Today</p>
              <Calendar className="h-5 w-5 text-slate-500" />
            </div>
            <div className="flex items-end justify-between">
              <div>
                <h3 className="text-3xl font-bold leading-none text-navy">{String(meetingsTodayCount).padStart(2, '0')}</h3>
                <p className="mt-2 text-[10px] font-bold text-accent">
                  {nextMeeting?.startsAt ? `Next: ${formatTime(nextMeeting.startsAt)}` : 'No meeting scheduled'}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-[rgba(169,180,185,0.12)]">
            <div className="mb-4 flex items-start justify-between">
              <p className="text-xs font-bold uppercase tracking-widest text-slate-500">Health Score</p>
              <CheckCircle2 className="h-5 w-5 text-success" />
            </div>
            <div className="flex items-center justify-between">
              <h3 className="text-3xl font-bold leading-none text-navy">
                {healthScore}
                <span className="text-sm font-medium text-slate-400">/100</span>
              </h3>
              <div className={`text-[10px] font-bold ${
                healthScore >= 70 ? 'text-success' : healthScore >= 55 ? 'text-orange-500' : 'text-danger'
              }`}>
                {healthLabel}
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-8 lg:col-span-7">
            <section className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-[rgba(169,180,185,0.12)]">
              <div className="flex items-center justify-between px-6 py-5">
                <h4 className="text-sm font-bold tracking-tight text-navy">Recent Evaluations</h4>
                <Link href="/ideas" className="text-xs font-bold uppercase tracking-widest text-accent">
                  View All
                </Link>
              </div>
              <div className="divide-y divide-slate-50">
                {recentIdeas.length === 0 ? (
                  <div className="px-6 py-8 text-sm font-medium text-slate-500">
                    No evaluated ideas yet. Run your first evaluation to populate this dashboard.
                  </div>
                ) : (
                  recentIdeas.map((idea, index) => {
                    const score = Number(idea.overall_score || 0);
                    const Icon = score >= 75 ? Rocket : score >= 45 ? Box : ShieldAlert;
                    const iconTone =
                      score >= 75 ? 'bg-blue-50 text-accent' : score >= 45 ? 'bg-slate-100 text-slate-500' : 'bg-red-50 text-red-400';
                    const badgeTone =
                      score >= 75 ? 'bg-green-50 text-green-700' : score >= 45 ? 'bg-blue-50 text-blue-700' : 'bg-red-50 text-red-700';

                    return (
                      <Link
                        key={idea.id || `${idea.title}-${index}`}
                        href={idea.id ? `/evaluate/results/${idea.id}` : '/ideas'}
                        className="group flex items-center justify-between px-6 py-4 transition-colors hover:bg-[#f0f4f7]"
                      >
                        <div className="flex items-center gap-4">
                          <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${iconTone}`}>
                            <Icon className="h-5 w-5" />
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-navy">{idea.title || 'Untitled Idea'}</p>
                            <p className="mt-0.5 text-[11px] text-slate-500">{formatShortDate(idea.created_at)}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-6">
                          <span className={`rounded-md px-2 py-1 text-[11px] font-bold ${badgeTone}`}>
                            {score}/100
                          </span>
                        </div>
                      </Link>
                    );
                  })
                )}
              </div>
            </section>

            <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-[rgba(169,180,185,0.12)]">
              <div className="mb-4 flex items-center justify-between">
                <h4 className="text-sm font-bold tracking-tight text-navy">Role-Based Flow</h4>
                <CheckSquare className="h-4 w-4 text-accent" />
              </div>
              <div className="space-y-3 text-sm text-slate-600">
                <div className="rounded-xl bg-slate-50 px-4 py-3">
                  1. Owner/Admin creates the workspace and defines teams.
                </div>
                <div className="rounded-xl bg-slate-50 px-4 py-3">
                  2. Managers assign work and keep team execution moving.
                </div>
                <div className="rounded-xl bg-slate-50 px-4 py-3">
                  3. Members execute tasks while idea evaluation keeps feeding better decisions.
                </div>
              </div>
            </section>
          </div>

          <div className="space-y-8 lg:col-span-5">
            <div className="relative flex min-h-[240px] flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br from-[#455f87] to-[#39537a] p-6 text-white shadow-[0_24px_60px_rgba(69,95,135,0.2)]">
              <div className="relative z-10 flex-1">
                <div className="mb-4 flex items-center gap-2">
                  <Sparkles className="h-4 w-4 animate-pulse text-accent" />
                  <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-blue-200">AI Intelligence Briefing</span>
                </div>
                <p className="animate-in fade-in slide-in-from-bottom-2 text-lg font-medium leading-snug duration-500">
                  {briefingData.briefing}
                </p>
              </div>
              <div className="relative z-10 mt-6 flex items-center justify-between border-t border-white/10 pt-4">
                <span className="text-[10px] font-medium text-blue-200">
                  Last updated: {new Date().toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}
                </span>
                <Link href="/management" className="group flex items-center gap-1 text-xs font-bold text-blue-300">
                  Take Action <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-1" />
                </Link>
              </div>
            </div>

            <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-[rgba(169,180,185,0.12)]">
              <div className="mb-4 flex items-center justify-between">
                <h4 className="text-sm font-bold tracking-tight text-navy">Financial Snapshot</h4>
                <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">{currency}</span>
              </div>
              <div className="space-y-4">
                <div className="flex items-end justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">Balance</p>
                    <p className="mt-2 text-3xl font-semibold tracking-[-0.05em] text-[#2a3439]">
                      {formatCurrency(balance, currency)}
                    </p>
                  </div>
                  <div className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                    balance >= 0 ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
                  }`}>
                    {balance >= 0 ? 'Positive' : 'Under Pressure'}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="rounded-xl bg-slate-50 p-4">
                    <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Income</p>
                    <p className="mt-2 text-lg font-semibold text-navy">{formatCurrency(totalIncome, currency)}</p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-4">
                    <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Expenses</p>
                    <p className="mt-2 text-lg font-semibold text-navy">{formatCurrency(totalExpenses, currency)}</p>
                  </div>
                </div>
                <p className="text-xs font-medium leading-relaxed text-slate-500">
                  {financeEntries[0]?.description
                    ? `Latest transaction: ${financeEntries[0].description} on ${formatShortDate(financeEntries[0].expense_date)}.`
                    : 'No finance transactions recorded yet.'}
                </p>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}

