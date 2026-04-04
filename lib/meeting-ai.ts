import { GoogleGenerativeAI } from '@google/generative-ai';

const apiKey = process.env.GEMINI_API_KEY;
const genAI = apiKey ? new GoogleGenerativeAI(apiKey) : null;

export type MeetingWorkspaceContext = {
  ownerName: string;
  summary: string;
  recentTasks: Array<{ title?: string | null; status?: string | null; priority?: string | null; due_date?: string | null }>;
  recentNotes: Array<{ title?: string | null; category?: string | null; content?: string | null }>;
  recentIdeas: Array<{ title?: string | null; overall_score?: number | null; summary?: string | null }>;
  staff: Array<{ full_name?: string | null; role?: string | null; department?: string | null }>;
};

type MeetingEventInput = {
  summary?: string;
  description?: string;
  start?: string;
  end?: string;
};

function buildContextBlock(context: MeetingWorkspaceContext) {
  return [
    `Workspace summary: ${context.summary}`,
    `Recent tasks: ${context.recentTasks.slice(0, 5).map((task) => `${task.title || 'Untitled'} (${task.status || 'todo'}${task.priority ? `, ${task.priority}` : ''}${task.due_date ? `, due ${task.due_date}` : ''})`).join('; ') || 'none'}`,
    `Recent notes: ${context.recentNotes.slice(0, 4).map((note) => `${note.title || 'Untitled'} (${note.category || 'General'})${note.content ? ` - ${note.content.slice(0, 120)}` : ''}`).join('; ') || 'none'}`,
    `Recent ideas: ${context.recentIdeas.slice(0, 3).map((idea) => `${idea.title || 'Untitled'}${typeof idea.overall_score === 'number' ? ` (${idea.overall_score}/100)` : ''}${idea.summary ? ` - ${idea.summary}` : ''}`).join('; ') || 'none'}`,
    `Relevant staff: ${context.staff.slice(0, 6).map((member) => `${member.full_name || 'Unknown'}${member.role ? ` (${member.role})` : ''}${member.department ? `, ${member.department}` : ''}`).join('; ') || 'none'}`,
  ].join('\n');
}

function buildAgendaFallback(event: MeetingEventInput, context: MeetingWorkspaceContext) {
  const firstTask = context.recentTasks[0]?.title || 'review active priorities';
  const firstNote = context.recentNotes[0]?.title || 'recap recent updates';
  return [
    `Agenda for ${event.summary || 'the meeting'}:`,
    '',
    '1. Quick context and objective for the meeting',
    `2. Review current status on ${firstTask}`,
    `3. Discuss open points from ${firstNote}`,
    '4. Confirm decisions, owners, and next steps',
  ].join('\n');
}

function buildPrepFallback(event: MeetingEventInput, context: MeetingWorkspaceContext) {
  const topTask = context.recentTasks[0]?.title || 'No major task highlighted';
  const topIdea = context.recentIdeas[0]?.title || 'No recent idea activity';
  return [
    `Prep brief for ${event.summary || 'this meeting'}:`,
    '',
    `Likely focus: ${topTask}.`,
    `Strategic backdrop: ${topIdea}.`,
    'Suggested prep: confirm the decision needed, gather blockers, and leave with explicit owners and next steps.',
  ].join('\n');
}

export async function generateMeetingAgenda(event: MeetingEventInput, context: MeetingWorkspaceContext) {
  const fallback = buildAgendaFallback(event, context);

  if (!genAI) {
    return { text: fallback, mock: true };
  }

  const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
  const prompt = `
    You are preparing a practical meeting agenda for ${context.ownerName}.

    Meeting details:
    - Title: ${event.summary || 'Untitled meeting'}
    - Existing description: ${event.description || 'none'}
    - Start: ${event.start || 'unspecified'}
    - End: ${event.end || 'unspecified'}

    Workspace context:
    ${buildContextBlock(context)}

    Write a concise meeting agenda in plain text.
    Requirements:
    - Keep it useful and specific to the meeting title and workspace context.
    - Use short numbered sections.
    - Include decisions or next steps if relevant.
    - Do not use markdown fences.
    - Return only the agenda text.
  `;

  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text().trim();
    return { text: text || fallback, mock: false };
  } catch (error) {
    console.error('Meeting agenda fallback triggered:', error);
    return { text: fallback, mock: false };
  }
}

export async function generateMeetingPrepBrief(event: MeetingEventInput, context: MeetingWorkspaceContext) {
  const fallback = buildPrepFallback(event, context);

  if (!genAI) {
    return { text: fallback, mock: true };
  }

  const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
  const prompt = `
    You are preparing a short executive meeting prep brief for ${context.ownerName}.

    Meeting details:
    - Title: ${event.summary || 'Untitled meeting'}
    - Existing description: ${event.description || 'none'}
    - Start: ${event.start || 'unspecified'}
    - End: ${event.end || 'unspecified'}

    Workspace context:
    ${buildContextBlock(context)}

    Write a prep brief in plain text with these sections:
    Summary:
    Key talking points:
    What to prepare:
    Desired outcome:

    Keep it concise, specific, and actionable.
    Return plain text only.
  `;

  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text().trim();
    return { text: text || fallback, mock: false };
  } catch (error) {
    console.error('Meeting prep fallback triggered:', error);
    return { text: fallback, mock: false };
  }
}
