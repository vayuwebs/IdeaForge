import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getUserDisplayName } from '@/lib/profiles';
import { getOrSetCached } from '@/lib/cache';
import { startTimer } from '@/lib/perf';
import { getGoogleTokensFromSupabaseSession } from '@/lib/google-session';
import { getPrimaryGoogleAccount, getGoogleTokens } from '@/lib/google-account';
import { listCalendarEvents } from '@/lib/google-calendar';
import { generateDashboardBriefing } from '@/lib/dashboard-briefing';

export async function GET() {
  const timer = startTimer('api.dashboard.briefing');
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const ownerName = await getUserDisplayName(supabase, user);
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);

    const [{ count: ideaCount }, { data: latestIdea }, { count: dueTodayCount }, { count: overdueCount }, { data: nextTask }, recentExpensesResult] = await Promise.all([
      supabase.from('ideas').select('*', { count: 'exact', head: true }).eq('user_id', user.id),
      supabase
        .from('ideas')
        .select('title,overall_score')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from('tasks')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .neq('status', 'done')
        .gte('due_date', startOfDay.toISOString())
        .lt('due_date', endOfDay.toISOString()),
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
      getOrSetCached(`dashboard:expenses:${user.id}`, 30_000, async () => {
        const { data } = await supabase
          .from('expenses')
          .select('description,amount,currency,expense_date')
          .eq('user_id', user.id)
          .order('expense_date', { ascending: false })
          .limit(50);
        return data || [];
      }),
    ]);

    let todayMeetingsCount = 0;
    let nextMeeting: { summary?: string | null; startsAt?: string | null } | null = null;

    try {
      const sessionTokens = await getGoogleTokensFromSupabaseSession(supabase);
      const account = await getPrimaryGoogleAccount(supabase, user);
      const activeTokens = sessionTokens || getGoogleTokens(account);

      if (activeTokens) {
        const { value: events } = await getOrSetCached(
          `dashboard:calendar:${user.id}:${startOfDay.toISOString().slice(0, 10)}`,
          30_000,
          () => listCalendarEvents(activeTokens, startOfDay.toISOString(), endOfDay.toISOString())
        );

        const normalizedEvents = (events || []).map((event: any) => ({
          summary: event.summary || null,
          startsAt: event.start?.dateTime || event.start?.date || null,
        }));

        todayMeetingsCount = normalizedEvents.length;
        nextMeeting = normalizedEvents[0] || null;
      }
    } catch (calendarError) {
      console.error('Dashboard briefing calendar load failed:', calendarError);
    }

    const expenses = recentExpensesResult.value || [];
    const income = expenses
      .filter((item: any) => Number(item.amount) > 0)
      .reduce((sum: number, item: any) => sum + Number(item.amount), 0);
    const totalExpenses = expenses
      .filter((item: any) => Number(item.amount) < 0)
      .reduce((sum: number, item: any) => sum + Math.abs(Number(item.amount)), 0);
    const latestExpense = expenses[0]
      ? {
          description: expenses[0].description || null,
          amount: Number(expenses[0].amount),
          expenseDate: expenses[0].expense_date || null,
        }
      : null;
    const currency = expenses[0]?.currency || 'INR';

    const { briefing, mock } = await generateDashboardBriefing({
      ownerName,
      ideaCount: ideaCount || 0,
      latestIdea,
      dueTodayCount: dueTodayCount || 0,
      overdueCount: overdueCount || 0,
      nextTask: nextTask
        ? {
            title: nextTask.title || null,
            dueDate: nextTask.due_date || null,
            priority: nextTask.priority || null,
          }
        : null,
      todayMeetingsCount,
      nextMeeting,
      balance: income - totalExpenses,
      income,
      expenses: totalExpenses,
      currency,
      latestExpense,
    });

    timer.end({ mock });
    return NextResponse.json({
      success: true,
      briefing,
      lastUpdated: new Date().toISOString(),
      mock,
    });
  } catch (error: any) {
    console.error('Dashboard briefing error:', error);
    timer.end({ error: true });
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
