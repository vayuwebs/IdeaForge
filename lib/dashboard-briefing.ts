import { GoogleGenerativeAI } from '@google/generative-ai';

const apiKey = process.env.GEMINI_API_KEY;
const genAI = apiKey ? new GoogleGenerativeAI(apiKey) : null;

export type DashboardBriefingData = {
  ownerName: string;
  ideaCount: number;
  latestIdea?: {
    title?: string | null;
    overallScore?: number | null;
  } | null;
  dueTodayCount: number;
  overdueCount: number;
  nextTask?: {
    title?: string | null;
    dueDate?: string | null;
    priority?: string | null;
  } | null;
  todayMeetingsCount: number;
  nextMeeting?: {
    summary?: string | null;
    startsAt?: string | null;
  } | null;
  balance: number;
  income: number;
  expenses: number;
  currency: string;
  latestExpense?: {
    description?: string | null;
    amount?: number | null;
    expenseDate?: string | null;
  } | null;
};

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

function formatMeetingTime(startsAt?: string | null) {
  if (!startsAt) return '';
  const date = new Date(startsAt);
  if (Number.isNaN(date.getTime())) return '';

  return date.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function buildDashboardBriefingFallback(data: DashboardBriefingData) {
  const parts: string[] = [];

  if (data.todayMeetingsCount > 0) {
    const nextMeetingTime = formatMeetingTime(data.nextMeeting?.startsAt);
    parts.push(
      nextMeetingTime
        ? `You have ${data.todayMeetingsCount} meeting${data.todayMeetingsCount === 1 ? '' : 's'} today, with ${data.nextMeeting?.summary || 'your next one'} at ${nextMeetingTime}.`
        : `You have ${data.todayMeetingsCount} meeting${data.todayMeetingsCount === 1 ? '' : 's'} on the calendar today.`
    );
  } else {
    parts.push('Your calendar looks relatively clear today.');
  }

  if (data.overdueCount > 0 || data.dueTodayCount > 0) {
    const nextTaskTitle = data.nextTask?.title ? ` Next up is ${data.nextTask.title}.` : '';
    parts.push(
      `There ${data.overdueCount === 1 ? 'is' : 'are'} ${data.overdueCount} overdue task${data.overdueCount === 1 ? '' : 's'} and ${data.dueTodayCount} due today.${nextTaskTitle}`
    );
  } else {
    parts.push('You do not have any overdue tasks, which puts the execution side in good shape.');
  }

  if (data.latestIdea?.title) {
    const scoreText =
      typeof data.latestIdea.overallScore === 'number'
        ? ` at ${data.latestIdea.overallScore}/100`
        : '';
    parts.push(`Your latest idea, ${data.latestIdea.title}, is the freshest strategic item in the workspace${scoreText}.`);
  } else if (data.ideaCount > 0) {
    parts.push(`You have ${data.ideaCount} evaluated idea${data.ideaCount === 1 ? '' : 's'} in the workspace.`);
  }

  if (data.latestExpense?.description && typeof data.latestExpense.amount === 'number') {
    parts.push(
      `Recent finance activity shows ${data.latestExpense.description} for ${formatCurrency(Math.abs(data.latestExpense.amount), data.currency)}.`
    );
  } else {
    parts.push(`Current tracked balance stands at ${formatCurrency(data.balance, data.currency)}.`);
  }

  return parts.slice(0, 3).join(' ');
}

export async function generateDashboardBriefing(data: DashboardBriefingData) {
  const fallback = buildDashboardBriefingFallback(data);

  if (!genAI) {
    return { briefing: fallback, mock: true };
  }

  const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
  const prompt = `
    You are preparing a daily executive briefing for ${data.ownerName}.

    Workspace facts:
    - Total evaluated ideas: ${data.ideaCount}
    - Latest idea: ${data.latestIdea?.title || 'none'}${typeof data.latestIdea?.overallScore === 'number' ? ` (${data.latestIdea?.overallScore}/100)` : ''}
    - Tasks overdue: ${data.overdueCount}
    - Tasks due today: ${data.dueTodayCount}
    - Next task: ${data.nextTask?.title || 'none'}${data.nextTask?.priority ? ` (${data.nextTask.priority} priority)` : ''}${data.nextTask?.dueDate ? ` due ${data.nextTask.dueDate}` : ''}
    - Meetings today: ${data.todayMeetingsCount}
    - Next meeting: ${data.nextMeeting?.summary || 'none'}${data.nextMeeting?.startsAt ? ` at ${data.nextMeeting.startsAt}` : ''}
    - Balance: ${data.balance} ${data.currency}
    - Income: ${data.income} ${data.currency}
    - Expenses: ${data.expenses} ${data.currency}
    - Latest expense: ${data.latestExpense?.description || 'none'}${typeof data.latestExpense?.amount === 'number' ? ` (${data.latestExpense?.amount} ${data.currency})` : ''}

    Write a concise executive briefing in 2-3 sentences.
    Requirements:
    - Mention the most important operational and financial signals first.
    - Be specific to the facts above.
    - Sound polished and useful, not generic.
    - Avoid bullet points, markdown, and hype.
    - Return plain text only.
  `;

  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text().trim();
    return { briefing: text || fallback, mock: false };
  } catch (error) {
    console.error('Dashboard briefing fallback triggered:', error);
    return { briefing: fallback, mock: false };
  }
}
