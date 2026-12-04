import type { User } from '@supabase/supabase-js';
import type { createClient as createServerClientFactory } from '@/lib/supabase/server';
import { getPrimaryGoogleAccount, getGoogleTokens } from '@/lib/google-account';
import { getGoogleTokensFromSupabaseSession } from '@/lib/google-session';
import { listCalendarEvents } from '@/lib/google-calendar';
import { getOrSetCached } from '@/lib/cache';

type SupabaseClient = ReturnType<typeof createServerClientFactory>;

const MONTHS = [
  'january',
  'february',
  'march',
  'april',
  'may',
  'june',
  'july',
  'august',
  'september',
  'october',
  'november',
  'december',
];

function getRequestedMonth(command: string) {
  const lower = command.toLowerCase();
  const monthIndex = MONTHS.findIndex((month) => lower.includes(month));
  if (monthIndex === -1) {
    return null;
  }

  const now = new Date();
  const explicitYear = lower.match(/\b(20\d{2})\b/);
  const year = explicitYear ? Number(explicitYear[1]) : now.getFullYear();

  return { monthIndex, year };
}

function formatEventLine(event: any) {
  const raw = event.start?.dateTime || event.start?.date;
  if (!raw) {
    return event.summary || 'Untitled event';
  }

  const date = new Date(raw);
  const when = Number.isNaN(date.getTime())
    ? raw
    : date.toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      });

  return `${when}: ${event.summary || 'Untitled event'}`;
}

function formatTaskLine(task: any) {
  const due = task.due_date
    ? `due ${new Date(task.due_date).toLocaleDateString()}`
    : 'no due date';
  return `${task.title} (${task.status || 'todo'}, ${due})`;
}

function formatCurrency(value: number) {
  return value.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatShortDate(value?: string | null) {
  if (!value) return 'unknown date';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

async function loadTasks(supabase: SupabaseClient, user: User) {
  const { value } = await getOrSetCached(`tasks:${user.id}`, 10_000, async () => {
    const { data: tasks, error } = await supabase
      .from('tasks')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Failed to load tasks: ${error.message}`);
    }

    return tasks || [];
  });

  return value;
}

async function loadNotes(supabase: SupabaseClient, user: User) {
  const { value } = await getOrSetCached(`notes:${user.id}`, 15_000, async () => {
    const { data: notes, error } = await supabase
      .from('notes')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Failed to load notes: ${error.message}`);
    }

    return notes || [];
  });

  return value;
}

async function loadIdeas(supabase: SupabaseClient, user: User) {
  const { value } = await getOrSetCached(`ideas:${user.id}`, 15_000, async () => {
    const { data: ideas, error } = await supabase
      .from('ideas')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Failed to load ideas: ${error.message}`);
    }

    return ideas || [];
  });

  return value;
}

async function loadStaff(supabase: SupabaseClient, user: User) {
  const { value } = await getOrSetCached(`staff:${user.id}`, 15_000, async () => {
    const { data: staff, error } = await supabase
      .from('staff')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Failed to load staff: ${error.message}`);
    }

    return staff || [];
  });

  return value;
}

async function loadFinance(supabase: SupabaseClient, user: User) {
  const { value } = await getOrSetCached(`finance:${user.id}`, 15_000, async () => {
    const { data: expenses, error } = await supabase
      .from('expenses')
      .select('*')
      .eq('user_id', user.id)
      .order('expense_date', { ascending: false });

    if (error) {
      throw new Error(`Failed to load finance data: ${error.message}`);
    }

    return expenses || [];
  });

  return value;
}

async function loadUpcomingMeetings(supabase: SupabaseClient, user: User, start: Date, end: Date) {
  const sessionTokens = await getGoogleTokensFromSupabaseSession(supabase);
  const account = await getPrimaryGoogleAccount(supabase, user);
  const activeTokens = sessionTokens || getGoogleTokens(account);

  if (!activeTokens) {
    return [];
  }

  const { value: events } = await getOrSetCached(
    `calendar:window:${user.id}:${start.toISOString()}:${end.toISOString()}`,
    30_000,
    () => listCalendarEvents(activeTokens, start.toISOString(), end.toISOString())
  );

  return events || [];
}

async function resolveUrgentTodayQuery(supabase: SupabaseClient, user: User) {
  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);

  const [allTasks, todayMeetings] = await Promise.all([
    loadTasks(supabase, user),
    loadUpcomingMeetings(supabase, user, startOfDay, endOfDay),
  ]);
  const tasks = allTasks.filter((task) => task.status !== 'done');

  const overdue = tasks.filter((task) => task.due_date && new Date(task.due_date).getTime() < now.getTime());
  const dueToday = tasks.filter((task) => {
    if (!task.due_date) return false;
    const due = new Date(task.due_date).getTime();
    return due >= startOfDay.getTime() && due < endOfDay.getTime();
  });
  const highPriority = tasks.filter((task) => String(task.priority || '').toLowerCase() === 'high').slice(0, 3);
  const nextMeeting = todayMeetings[0];

  if (overdue.length === 0 && dueToday.length === 0 && todayMeetings.length === 0) {
    return {
      response: 'Nothing looks urgent today. There are no overdue tasks, no tasks due today, and your calendar is clear.',
    };
  }

  const lines = [
    `Today's priority snapshot: ${overdue.length} overdue task${overdue.length === 1 ? '' : 's'}, ${dueToday.length} due today, and ${todayMeetings.length} meeting${todayMeetings.length === 1 ? '' : 's'} on the calendar.`,
  ];

  if (overdue.length > 0) {
    lines.push(`Overdue: ${overdue.slice(0, 3).map(formatTaskLine).join('\n')}`);
  } else if (dueToday.length > 0) {
    lines.push(`Due today: ${dueToday.slice(0, 3).map(formatTaskLine).join('\n')}`);
  }

  if (highPriority.length > 0) {
    lines.push(`High priority: ${highPriority.map((task) => task.title).join(', ')}`);
  }

  if (nextMeeting) {
    lines.push(`Next meeting: ${formatEventLine(nextMeeting)}`);
  }

  return {
    response: lines.join('\n'),
  };
}

async function resolveHighPriorityOverdueQuery(supabase: SupabaseClient, user: User) {
  const tasks = await loadTasks(supabase, user);
  const now = Date.now();
  const flagged = tasks.filter((task) => {
    const priority = String(task.priority || '').toLowerCase();
    const dueTime = task.due_date ? new Date(task.due_date).getTime() : null;
    return task.status !== 'done' && priority === 'high' && dueTime !== null && dueTime < now;
  });

  if (flagged.length === 0) {
    return {
      response: 'There are no tasks that are both overdue and high priority right now.',
    };
  }

  return {
    response: `${flagged.length} tasks are both overdue and high priority.\n${flagged
      .slice(0, 6)
      .map(formatTaskLine)
      .join('\n')}`,
  };
}

async function resolveChangedThisWeekQuery(supabase: SupabaseClient, user: User) {
  const now = new Date();
  const startOfWindow = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const [tasks, notes, ideas, finance] = await Promise.all([
    loadTasks(supabase, user),
    loadNotes(supabase, user),
    loadIdeas(supabase, user),
    loadFinance(supabase, user),
  ]);

  const newTasks = tasks.filter((task) => new Date(task.created_at).getTime() >= startOfWindow.getTime());
  const completedTasks = tasks.filter((task) => {
    if (task.status !== 'done') return false;
    const referenceDate = task.updated_at || task.created_at;
    return new Date(referenceDate).getTime() >= startOfWindow.getTime();
  });
  const newNotes = notes.filter((note) => new Date(note.created_at).getTime() >= startOfWindow.getTime());
  const newIdeas = ideas.filter((idea) => new Date(idea.created_at).getTime() >= startOfWindow.getTime());
  const recentSpend = finance
    .filter((entry) => entry.amount < 0 && new Date(entry.expense_date).getTime() >= startOfWindow.getTime())
    .reduce((sum, entry) => sum + Math.abs(Number(entry.amount)), 0);

  const lines = [
    `In the last 7 days: ${newTasks.length} task${newTasks.length === 1 ? '' : 's'} created, ${completedTasks.length} completed, ${newNotes.length} note${newNotes.length === 1 ? '' : 's'} added, and ${newIdeas.length} idea evaluation${newIdeas.length === 1 ? '' : 's'} recorded.`,
  ];

  if (newIdeas.length > 0) {
    const bestIdea = [...newIdeas].sort((a, b) => Number(b.overall_score || 0) - Number(a.overall_score || 0))[0];
    lines.push(`Best new idea: ${bestIdea.title} (${bestIdea.overall_score || 0}/100).`);
  }

  if (newTasks.length > 0) {
    lines.push(`Latest tasks: ${newTasks.slice(0, 3).map((task) => task.title).join(', ')}.`);
  }

  if (recentSpend > 0) {
    lines.push(`Recorded spend over the same period: ${formatCurrency(recentSpend)}.`);
  }

  return {
    response: lines.join('\n'),
  };
}

async function resolveFounderSummaryQuery(supabase: SupabaseClient, user: User) {
  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const [tasks, ideas, finance, notes, meetings, staff] = await Promise.all([
    loadTasks(supabase, user),
    loadIdeas(supabase, user),
    loadFinance(supabase, user),
    loadNotes(supabase, user),
    loadUpcomingMeetings(supabase, user, startOfDay, endOfDay),
    loadStaff(supabase, user),
  ]);

  const pendingTasks = tasks.filter((task) => task.status !== 'done');
  const overdueTasks = pendingTasks.filter((task) => task.due_date && new Date(task.due_date).getTime() < now.getTime());
  const dueToday = pendingTasks.filter((task) => {
    if (!task.due_date) return false;
    const due = new Date(task.due_date).getTime();
    return due >= startOfDay.getTime() && due < endOfDay.getTime();
  });
  const highPriority = pendingTasks.filter((task) => String(task.priority || '').toLowerCase() === 'high');
  const latestIdea = ideas[0];
  const thisMonthSpend = finance
    .filter((entry) => {
      if (!(entry.amount < 0) || !entry.expense_date) return false;
      const date = new Date(entry.expense_date);
      return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
    })
    .reduce((sum, entry) => sum + Math.abs(Number(entry.amount)), 0);

  const lines = [
    `Founder summary for today: ${pendingTasks.length} open tasks, ${overdueTasks.length} overdue, ${dueToday.length} due today, and ${meetings.length} meeting${meetings.length === 1 ? '' : 's'} scheduled.`,
  ];

  if (highPriority.length > 0) {
    lines.push(`Top priorities: ${highPriority.slice(0, 3).map((task) => task.title).join(', ')}.`);
  }

  if (latestIdea) {
    lines.push(`Latest idea: ${latestIdea.title} scored ${latestIdea.overall_score || 0}/100 on ${formatShortDate(latestIdea.created_at)}.`);
  }

  if (finance.length > 0) {
    lines.push(`Month-to-date spend: ${formatCurrency(thisMonthSpend)} across ${finance.filter((entry) => entry.amount < 0).length} recorded expense entries.`);
  }

  if (notes.length > 0) {
    lines.push(`Latest note: ${notes[0].title || 'Untitled note'} (${notes[0].category || 'General'}).`);
  }

  if (staff.length > 0) {
    lines.push(`Team size in workspace: ${staff.length}.`);
  }

  if (meetings[0]) {
    lines.push(`Next meeting: ${formatEventLine(meetings[0])}`);
  }

  return {
    response: lines.join('\n'),
  };
}

async function resolveCalendarQuery(supabase: SupabaseClient, user: User, command: string) {
  const requestedMonth = getRequestedMonth(command);
  const now = new Date();
  const year = requestedMonth?.year ?? now.getFullYear();
  const monthIndex = requestedMonth?.monthIndex ?? now.getMonth();
  const start = new Date(year, monthIndex, 1);
  const end = new Date(year, monthIndex + 1, 1);

  const sessionTokens = await getGoogleTokensFromSupabaseSession(supabase);
  const account = await getPrimaryGoogleAccount(supabase, user);
  const activeTokens = sessionTokens || getGoogleTokens(account);

  if (!activeTokens) {
    return {
      response: 'Google Calendar is not connected yet, so I cannot check meetings for that month.',
    };
  }

  const cacheKey = `calendar:${user.id}:${start.toISOString()}:${end.toISOString()}`;
  const { value: events } = await getOrSetCached(cacheKey, 30_000, () =>
    listCalendarEvents(activeTokens, start.toISOString(), end.toISOString())
  );
  const meetings = events.filter((event: any) => event.summary || event.start?.dateTime || event.start?.date);
  const monthLabel = start.toLocaleString(undefined, { month: 'long', year: 'numeric' });

  if (meetings.length === 0) {
    return {
      response: `There are no meetings scheduled in ${monthLabel}.`,
    };
  }

  return {
    response: `Yes, there ${meetings.length === 1 ? 'is 1 meeting' : `are ${meetings.length} meetings`} in ${monthLabel}.\n${meetings
      .slice(0, 6)
      .map(formatEventLine)
      .join('\n')}`,
  };
}

async function resolveTaskQuery(supabase: SupabaseClient, user: User, command: string) {
  const lower = command.toLowerCase();
  const taskList = await loadTasks(supabase, user);
  const pending = taskList.filter((task) => task.status !== 'done');
  const overdue = pending.filter((task) => task.due_date && new Date(task.due_date).getTime() < Date.now());
  const atRisk = taskList.filter((task) => task.ai_risk_flag);

  if (lower.includes('pending') || lower.includes('due') || lower.includes('remaining')) {
    if (pending.length === 0) {
      return { response: 'There are no pending tasks right now.' };
    }

    return {
      response: `Yes, ${pending.length} tasks are still pending.\n${pending
        .slice(0, 6)
        .map(formatTaskLine)
        .join('\n')}`,
    };
  }

  if (lower.includes('overdue') || lower.includes('late')) {
    if (overdue.length === 0) {
      return { response: 'No tasks are overdue right now.' };
    }

    return {
      response: `${overdue.length} tasks are overdue.\n${overdue.slice(0, 6).map(formatTaskLine).join('\n')}`,
    };
  }

  if (lower.includes('risk')) {
    if (atRisk.length === 0) {
      return { response: 'There are no tasks currently flagged as at risk.' };
    }

    return {
      response: `${atRisk.length} tasks are flagged as at risk.\n${atRisk
        .slice(0, 6)
        .map(formatTaskLine)
        .join('\n')}`,
    };
  }

  if (taskList.length === 0) {
    return { response: 'There are no tasks in the workspace yet.' };
  }

  return {
    response: `There are ${taskList.length} total tasks, with ${pending.length} still pending and ${overdue.length} overdue.`,
  };
}

async function resolveFinanceQuery(supabase: SupabaseClient, user: User, command: string) {
  const lower = command.toLowerCase();
  const txs = await loadFinance(supabase, user);
  const totalIncome = txs.filter((t) => t.amount > 0).reduce((sum, t) => sum + Number(t.amount), 0);
  const totalExpenses = txs
    .filter((t) => t.amount < 0)
    .reduce((sum, t) => sum + Math.abs(Number(t.amount)), 0);
  const balance = totalIncome - totalExpenses;

  if (txs.length === 0) {
    return { response: 'There are no finance transactions recorded yet.' };
  }

  if (lower.includes('expense') || lower.includes('spend') || lower.includes('spent')) {
    return {
      response: `Total recorded expenses are ${formatCurrency(totalExpenses)}. The latest entries are:\n${txs
        .filter((t) => t.amount < 0)
        .slice(0, 5)
        .map((t) => `${new Date(t.expense_date).toLocaleDateString()}: ${t.description} (${Math.abs(Number(t.amount)).toFixed(2)} ${t.currency})`)
        .join('\n') || 'No expense entries found.'}`,
    };
  }

  if (lower.includes('income') || lower.includes('revenue')) {
    return {
      response: `Total recorded income is ${formatCurrency(totalIncome)}.`,
    };
  }

  return {
    response: `Current balance is ${formatCurrency(balance)} with ${formatCurrency(totalIncome)} income and ${formatCurrency(totalExpenses)} expenses recorded.`,
  };
}

async function resolveNotesQuery(supabase: SupabaseClient, user: User, command: string) {
  const lower = command.toLowerCase();
  const noteList = await loadNotes(supabase, user);
  if (noteList.length === 0) {
    return { response: 'There are no notes or documents saved yet.' };
  }

  if (lower.includes('latest') || lower.includes('recent')) {
    const latest = noteList[0];
    return {
      response: `The latest note is "${latest.title}" from ${new Date(latest.created_at).toLocaleDateString()}.`,
    };
  }

  return {
    response: `There are ${noteList.length} notes/documents in the workspace. Recent items:\n${noteList
      .slice(0, 5)
      .map((note) => `${note.title} (${note.category || 'General'})`)
      .join('\n')}`,
  };
}

async function resolveIdeasQuery(supabase: SupabaseClient, user: User, command: string) {
  const lower = command.toLowerCase();
  const ideaList = await loadIdeas(supabase, user);
  if (ideaList.length === 0) {
    return { response: 'There are no evaluated ideas yet.' };
  }

  if (lower.includes('best') || lower.includes('top') || lower.includes('highest')) {
    const best = [...ideaList].sort((a, b) => (b.overall_score || 0) - (a.overall_score || 0))[0];
    return {
      response: `Your top idea is "${best.title}" with a score of ${best.overall_score || 0}/100.`,
    };
  }

  if (lower.includes('latest') || lower.includes('recent')) {
    const latest = ideaList[0];
    return {
      response: `The latest evaluated idea is "${latest.title}" with a score of ${latest.overall_score || 0}/100.`,
    };
  }

  const averageScore =
    ideaList.reduce((sum, idea) => sum + Number(idea.overall_score || 0), 0) / ideaList.length;

  return {
    response: `There are ${ideaList.length} evaluated ideas with an average score of ${averageScore.toFixed(1)}/100.`,
  };
}

async function resolveStaffQuery(supabase: SupabaseClient, user: User) {
  const members = await loadStaff(supabase, user);
  if (members.length === 0) {
    return { response: 'There are no staff members recorded yet.' };
  }

  return {
    response: `There are ${members.length} staff members in the directory. Recent entries:\n${members
      .slice(0, 5)
      .map((member) => `${member.full_name} (${member.role || 'No role set'})`)
      .join('\n')}`,
  };
}

export async function resolveCommandQuery(
  supabase: SupabaseClient,
  user: User,
  command: string
) {
  if (!canResolveCommandQuery(command)) {
    return {
      response:
        "I’m not fully sure which workspace area you want me to check yet. You can ask me about tasks, calendar, finance, notes, ideas, or staff, or give me a direct action like drafting an email or creating a note.",
    };
  }

  const lower = command.toLowerCase();

  if (
    (lower.includes('founder') && lower.includes('summary')) ||
    (lower.includes('executive') && lower.includes('summary')) ||
    (lower.includes('today') && lower.includes('summary')) ||
    (lower.includes('today') && lower.includes('briefing'))
  ) {
    return resolveFounderSummaryQuery(supabase, user);
  }

  if (
    (lower.includes('what changed') && lower.includes('week')) ||
    (lower.includes('changed') && lower.includes('this week')) ||
    (lower.includes('this week') && lower.includes('summary')) ||
    (lower.includes('weekly') && lower.includes('summary'))
  ) {
    return resolveChangedThisWeekQuery(supabase, user);
  }

  if (
    lower.includes('overdue') &&
    (lower.includes('high priority') || lower.includes('priority high') || lower.includes('critical'))
  ) {
    return resolveHighPriorityOverdueQuery(supabase, user);
  }

  if (
    lower.includes('urgent') ||
    lower.includes("what's urgent") ||
    lower.includes('whats urgent') ||
    (lower.includes('today') && (lower.includes('priority') || lower.includes('priorities') || lower.includes('summary')))
  ) {
    return resolveUrgentTodayQuery(supabase, user);
  }

  if (lower.includes('meeting') || lower.includes('calendar') || lower.includes('event')) {
    return resolveCalendarQuery(supabase, user, command);
  }

  if (
    lower.includes('task') ||
    lower.includes('todo') ||
    lower.includes('pending') ||
    lower.includes('overdue')
  ) {
    return resolveTaskQuery(supabase, user, command);
  }

  if (
    lower.includes('finance') ||
    lower.includes('expense') ||
    lower.includes('income') ||
    lower.includes('revenue') ||
    lower.includes('balance') ||
    lower.includes('spend')
  ) {
    return resolveFinanceQuery(supabase, user, command);
  }

  if (
    lower.includes('note') ||
    lower.includes('document') ||
    lower.includes('doc') ||
    lower.includes('knowledge')
  ) {
    return resolveNotesQuery(supabase, user, command);
  }

  if (
    lower.includes('idea') ||
    lower.includes('evaluation') ||
    lower.includes('valuator') ||
    lower.includes('score')
  ) {
    return resolveIdeasQuery(supabase, user, command);
  }

  if (
    lower.includes('staff') ||
    lower.includes('team') ||
    lower.includes('employee') ||
    lower.includes('member')
  ) {
    return resolveStaffQuery(supabase, user);
  }

  return {
    response:
      "I’m not fully sure which workspace area you want me to check yet. You can ask me about tasks, calendar, finance, notes, ideas, or staff, or give me a direct action like drafting an email or creating a note.",
  };
}

export function canResolveCommandQuery(command: string) {
  const lower = command.toLowerCase();

  return (
    lower.includes('urgent') ||
    lower.includes('today') ||
    lower.includes('priority') ||
    lower.includes('priorities') ||
    lower.includes('briefing') ||
    lower.includes('founder summary') ||
    lower.includes('executive summary') ||
    lower.includes('this week') ||
    lower.includes('weekly summary') ||
    lower.includes('what changed') ||
    lower.includes('meeting') ||
    lower.includes('calendar') ||
    lower.includes('event') ||
    lower.includes('task') ||
    lower.includes('todo') ||
    lower.includes('pending') ||
    lower.includes('overdue') ||
    lower.includes('finance') ||
    lower.includes('expense') ||
    lower.includes('income') ||
    lower.includes('revenue') ||
    lower.includes('balance') ||
    lower.includes('spend') ||
    lower.includes('note') ||
    lower.includes('document') ||
    lower.includes('doc') ||
    lower.includes('knowledge') ||
    lower.includes('idea') ||
    lower.includes('evaluation') ||
    lower.includes('valuator') ||
    lower.includes('score') ||
    lower.includes('staff') ||
    lower.includes('team') ||
    lower.includes('employee') ||
    lower.includes('member')
  );
}
