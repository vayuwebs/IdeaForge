import { GoogleGenerativeAI } from '@google/generative-ai';
import { buildContextFiles, renderContextFiles, selectRelevantContextFiles } from '@/lib/context-files';

const apiKey = process.env.GEMINI_API_KEY;
const genAI = apiKey ? new GoogleGenerativeAI(apiKey) : null;

export type WorkspaceSnapshot = {
  staff?: Array<{ full_name?: string | null; role?: string | null; department?: string | null; email?: string | null }>;
  tasks?: Array<{ title?: string | null; status?: string | null; priority?: string | null }>;
  notes?: Array<{ title?: string | null; category?: string | null }>;
  ideas?: Array<{ title?: string | null; overall_score?: number | null; summary?: string | null }>;
  finance?: {
    balance?: number;
    income?: number;
    expenses?: number;
    currency?: string;
    recentEntries?: Array<{ description?: string | null; amount?: number | null; expense_date?: string | null }>;
  };
  calendar?: { connected?: boolean; upcoming?: Array<{ summary?: string | null; startsAt?: string | null }> };
};

export type PendingCommandContext = {
  originalCommand?: string;
  intent?: string;
  question?: string;
  suggestedIntent?: string;
};

export type ActiveActionContext = {
  intent?: string;
  originalCommand?: string;
  data?: any;
};

export type RecentConversationTurn = {
  role: 'user' | 'assistant';
  text: string;
};

function getSignOffName(ownerName?: string) {
  return ownerName?.trim() || 'IdeaForge User';
}

function getConversationalReply(command: string) {
  const trimmed = command.trim();
  const lowerCmd = trimmed.toLowerCase();

  if (/^(hi|hello|hey|hii+|yo)\b[!.? ]*$/i.test(trimmed)) {
    return 'Hello! How can I help you today?';
  }

  if (/^(good morning|good afternoon|good evening)\b[!.? ]*$/i.test(trimmed)) {
    return 'Hello! Hope your day is going well. What would you like me to help with?';
  }

  if (/(how are you|how are u|how's it going|whats up|what's up)/i.test(lowerCmd)) {
    return "I'm doing well and ready to help. What would you like to work on?";
  }

  if (/(thanks|thank you|thx)\b/i.test(lowerCmd)) {
    return "You're welcome. If you want, I can help with tasks, calendar, email, finance, notes, or idea evaluation.";
  }

  if (/(bye|goodbye|see you)\b/i.test(lowerCmd)) {
    return 'See you soon. I’ll be here whenever you want to continue.';
  }

  return null;
}

function isConversationalCommand(command: string) {
  return getConversationalReply(command) !== null;
}

function looksLikeRefinementCommand(command: string) {
  const lower = command.toLowerCase();
  return (
    lower.includes('make it') ||
    lower.includes('make this') ||
    lower.includes('change it') ||
    lower.includes('change this') ||
    lower.includes('update it') ||
    lower.includes('update this') ||
    lower.includes('shorten') ||
    lower.includes('soften') ||
    lower.includes('rewrite') ||
    lower.includes('rephrase') ||
    lower.includes('move it') ||
    lower.includes('reschedule') ||
    lower.includes('change the time') ||
    lower.includes('change the subject') ||
    lower.includes('edit this') ||
    lower.includes('rename it') ||
    lower.includes('rename this') ||
    lower.includes('due date') ||
    lower.includes('set it to') ||
    lower.includes('set this to') ||
    lower.includes('priority') ||
    lower.includes('mark it') ||
    lower.includes('mark this') ||
    lower.includes('expand it') ||
    lower.includes('expand this') ||
    lower.includes('same email') ||
    lower.includes('same message') ||
    lower.includes('same draft') ||
    lower.includes('send it to') ||
    lower.includes('send this to') ||
    lower.includes('send same to') ||
    lower.includes('also send to')
  );
}

function summarizeRecentConversation(recentConversation?: RecentConversationTurn[]) {
  if (!recentConversation || recentConversation.length === 0) {
    return 'No recent conversation context.';
  }

  return recentConversation
    .slice(-8)
    .map((turn) => `${turn.role === 'user' ? 'User' : 'Assistant'}: ${turn.text}`)
    .join('\n');
}

function extractEmailDraftParts(command: string, ownerName?: string) {
  const signOffName = getSignOffName(ownerName);
  const emailMatch = command.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  const quotedBody =
    command.match(/"(.*?)"/)?.[1]?.trim() ||
    command.match(/'(.*?)'/)?.[1]?.trim() ||
    '';

  const toMatch =
    command.match(/\b(?:email|mail|message|send(?: an?)? email)\s+to\s+(.+?)(?:\s+about\b|\s+regarding\b|\s+re\b|\s+that\b|\s+saying\b|$)/i) ||
    command.match(/\b(?:email|mail|message)\s+(.+?)(?:\s+about\b|\s+regarding\b|\s+re\b|\s+that\b|\s+saying\b|$)/i) ||
    command.match(/\bto\s+(.+?)(?:\s+about\b|\s+regarding\b|\s+re\b|\s+that\b|\s+saying\b|$)/i);

  const recipientHint = toMatch?.[1]?.trim() || '';

  const explicitBodyMatch =
    command.match(/\bthat\s+(.+)$/i)?.[1]?.trim() ||
    command.match(/\bsaying\s+(.+)$/i)?.[1]?.trim() ||
    command.match(/\babout\s+(.+)$/i)?.[1]?.trim() ||
    '';

  const rawBody = quotedBody || explicitBodyMatch || '';
  const cleanedBody = rawBody
    .replace(/^that\s+/i, '')
    .replace(/^about\s+/i, '')
    .replace(/^saying\s+/i, '')
    .replace(/[“”"]/g, '')
    .trim();

  const subject = cleanedBody
    ? cleanedBody.split(/[.!?]/)[0].trim().slice(0, 72) || 'Follow-up from IdeaForge'
    : 'Follow-up from IdeaForge';

  const draft = cleanedBody
    ? `Hello,\n\n${cleanedBody}\n\nBest,\n${signOffName}`
    : `Hello,\n\nI wanted to follow up with you.\n\nBest,\n${signOffName}`;

  return {
    to: emailMatch?.[0] || recipientHint,
    recipientHint: recipientHint || emailMatch?.[0] || '',
    subject,
    draft,
    bodyInstruction: cleanedBody || command,
  };
}

function heuristicCommandIntent(command: string, ownerName?: string) {
  const conversationalReply = getConversationalReply(command);
  if (conversationalReply) {
    return {
      intent: 'CHAT',
      data: {
        response: conversationalReply,
      },
      originalCommand: command,
    };
  }

  const lowerCmd = command.toLowerCase();

  const looksLikeNoteCommand =
    lowerCmd.includes('note') ||
    lowerCmd.includes('document') ||
    lowerCmd.includes('memo') ||
    lowerCmd.includes('knowledge base');

  if (
    looksLikeNoteCommand &&
    (
      lowerCmd.includes('create') ||
      lowerCmd.includes('add') ||
      lowerCmd.includes('save') ||
      lowerCmd.includes('write') ||
      lowerCmd.includes('make') ||
      lowerCmd.includes('edit') ||
      lowerCmd.includes('update') ||
      lowerCmd.includes('delete') ||
      lowerCmd.includes('remove')
    )
  ) {
    const operation =
      lowerCmd.includes('delete') || lowerCmd.includes('remove')
        ? 'delete'
        : lowerCmd.includes('edit') || lowerCmd.includes('update')
          ? 'update'
          : 'create';

    const quotedContent =
      command.match(/"(.*?)"/)?.[1] ||
      command.match(/'(.*?)'/)?.[1] ||
      null;

    const containsMatch = command.match(/contains?\s+(.+)$/i)?.[1]?.trim();
    const aboutMatch = command.match(/about\s+(.+)$/i)?.[1]?.trim();
    const content = quotedContent || containsMatch || aboutMatch || command;
    const normalizedContent = content
      .replace(/^that\s+/i, '')
      .replace(/\s+(in|into)\s+(notes?|documents?)$/i, '')
      .trim();

    const titleSource = normalizedContent
      .replace(/[“”"]/g, '')
      .split(/\s+/)
      .slice(0, 6)
      .join(' ')
      .trim();

    return {
      intent: 'NOTE',
      data: {
        title: titleSource ? `Note: ${titleSource}` : 'Quick Note',
        content: normalizedContent,
        category: 'General',
        operation,
      },
      originalCommand: command,
    };
  }

  if (lowerCmd.includes('email') || lowerCmd.includes('mail') || lowerCmd.includes('message')) {
    const emailData = extractEmailDraftParts(command, ownerName);

    return {
      intent: 'EMAIL',
      data: {
        ...emailData,
      },
      originalCommand: command,
    };
  }

  if (lowerCmd.includes('meet') || lowerCmd.includes('schedule') || lowerCmd.includes('calendar')) {
    const startsAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    startsAt.setHours(14, 0, 0, 0);
    const endsAt = new Date(startsAt.getTime() + 60 * 60 * 1000);

    return {
      intent: 'MEETING',
      data: {
        title: 'New Meeting',
        time: startsAt.toLocaleString(),
        duration: '1 Hour',
        startsAt: startsAt.toISOString(),
        endsAt: endsAt.toISOString(),
      },
      originalCommand: command,
    };
  }

  const looksLikeTaskCommand =
    lowerCmd.includes('task') ||
    lowerCmd.includes('remind') ||
    lowerCmd.includes('todo') ||
    lowerCmd.includes('to do') ||
    ((lowerCmd.includes('delete') || lowerCmd.includes('remove') || lowerCmd.includes('move') || lowerCmd.includes('mark') || lowerCmd.includes('update')) &&
      (lowerCmd.includes('in progress') || lowerCmd.includes('review') || lowerCmd.includes('done') || lowerCmd.includes('complete') || lowerCmd.includes('to do') || lowerCmd.includes('todo')));

  if (looksLikeTaskCommand) {
    const operation = lowerCmd.includes('delete') || lowerCmd.includes('remove')
      ? 'delete'
      : lowerCmd.includes('move') || lowerCmd.includes('mark') || lowerCmd.includes('update')
        ? 'update'
        : 'create';

    const statusMatch =
      lowerCmd.includes('in progress') ? 'in_progress' :
      lowerCmd.includes('review') ? 'review' :
      lowerCmd.includes('done') || lowerCmd.includes('complete') ? 'done' :
      lowerCmd.includes('to do') || lowerCmd.includes('todo') ? 'todo' :
      null;

    const cleanedTitle = command
      .replace(/^(delete|remove|move|mark|update|create)\s+/i, '')
      .replace(/\s+(to|into)\s+(to do|todo|in progress|review|done|completed?)$/i, '')
      .replace(/^task\s+/i, '')
      .trim();

    const dueDate = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);
    return {
      intent: 'TASK',
      data: {
        title: cleanedTitle || command,
        priority: 'Medium',
        assignee: 'Owner',
        dueDate: dueDate.toISOString(),
        operation,
        status: statusMatch,
      },
      originalCommand: command,
    };
  }

  return {
    intent: 'QUERY',
    data: {
      response: `I've analyzed your request: "${command}". I can help turn this into an email, meeting, or task if you want a concrete action.`,
    },
    originalCommand: command,
  };
}

function shouldUseHeuristicFirst(command: string) {
  return isConversationalCommand(command);
}

function summarizeWorkspaceSnapshot(snapshot?: WorkspaceSnapshot) {
  if (!snapshot) return 'No workspace snapshot available.';

  const staff = (snapshot.staff || [])
    .slice(0, 8)
    .map((member) => `${member.full_name || 'Unknown'} (${member.role || 'No role'}${member.department ? `, ${member.department}` : ''}${member.email ? `, ${member.email}` : ''})`)
    .join('; ');

  const tasks = (snapshot.tasks || [])
    .slice(0, 8)
    .map((task) => `${task.title || 'Untitled'} [${task.status || 'todo'}${task.priority ? `, ${task.priority}` : ''}]`)
    .join('; ');

  const notes = (snapshot.notes || [])
    .slice(0, 6)
    .map((note) => `${note.title || 'Untitled'} (${note.category || 'General'})`)
    .join('; ');

  const upcoming = (snapshot.calendar?.upcoming || [])
    .slice(0, 6)
    .map((event) => `${event.summary || 'Untitled'} at ${event.startsAt || 'unknown time'}`)
    .join('; ');

  const finance = snapshot.finance
    ? `balance=${snapshot.finance.balance ?? 0}, income=${snapshot.finance.income ?? 0}, expenses=${snapshot.finance.expenses ?? 0}, currency=${snapshot.finance.currency || 'INR'}`
    : 'No finance summary';
  const financeRecent = (snapshot.finance?.recentEntries || [])
    .slice(0, 5)
    .map((entry) => `${entry.expense_date || 'unknown date'}: ${entry.description || 'Untitled entry'} (${entry.amount ?? 0})`)
    .join('; ');

  return [
    `Staff: ${staff || 'none'}`,
    `Tasks: ${tasks || 'none'}`,
    `Notes: ${notes || 'none'}`,
    `Finance: ${finance}`,
    `Recent finance entries: ${financeRecent || 'none'}`,
    `Calendar connected: ${snapshot.calendar?.connected ? 'yes' : 'no'}`,
    `Upcoming calendar items: ${upcoming || 'none'}`,
  ].join('\n');
}

function summarizeRelevantContextFiles(command: string, snapshot?: WorkspaceSnapshot) {
  const files = buildContextFiles(snapshot);
  const relevant = selectRelevantContextFiles(command, files);
  return renderContextFiles(relevant);
}

function parseModelJson(text: string) {
  const cleaned = text.replace(/```json/g, '').replace(/```/g, '').trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
    }
    throw new Error('Unable to extract JSON payload.');
  }
}

export async function parseCommandIntent(
  command: string,
  workspaceSnapshot?: WorkspaceSnapshot,
  pendingContext?: PendingCommandContext,
  recentConversation?: RecentConversationTurn[],
  ownerName?: string
) {
  if (!genAI) {
    console.log('[MOCK COMMAND AI] Parsing:', command);
    await new Promise(resolve => setTimeout(resolve, 1500));
    return heuristicCommandIntent(
      pendingContext?.originalCommand ? `${pendingContext.originalCommand}\nFollow-up: ${command}` : command
    );
  }

  if (!pendingContext?.originalCommand && shouldUseHeuristicFirst(command)) {
    return heuristicCommandIntent(command, ownerName);
  }

  const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
  const workspaceContext = summarizeWorkspaceSnapshot(workspaceSnapshot);
  const relevantContextFiles = summarizeRelevantContextFiles(
    pendingContext?.originalCommand ? `${pendingContext.originalCommand}\n${command}` : command,
    workspaceSnapshot
  );
  const recentConversationSummary = summarizeRecentConversation(recentConversation);
  const pendingContextSummary = pendingContext?.originalCommand
    ? `
    The user is replying to a previous clarification.
    Previous command: "${pendingContext.originalCommand}"
    Previous clarification question: "${pendingContext.question || ''}"
    Previously suggested intent: "${pendingContext.suggestedIntent || pendingContext.intent || ''}"
    You should interpret the new user message as a continuation of that pending task unless it clearly changes topic.
    `
    : '';
  
  const prompt = `
    You are an AI command center for an executive named ${getSignOffName(ownerName)}. You have access to the user's workspace and should interpret the command intelligently using the workspace snapshot below.

    Workspace snapshot:
    ${workspaceContext}

    Relevant context files:
    ${relevantContextFiles}

    Recent conversation:
    ${recentConversationSummary}

    ${pendingContextSummary}

    Parse the following command and return structured JSON.
    Command: "${command}"
    
    Determine the intent and return one of these EXACT JSON structures:

    For CHAT (greetings, thanks, casual conversational replies):
    { "intent": "CHAT", "data": { "response": "natural short reply" }, "originalCommand": "${command}" }

    For CLARIFY (when one important detail is missing before you can act confidently):
    { "intent": "CLARIFY", "data": { "question": "one short follow-up question", "suggestedIntent": "EMAIL|MEETING|TASK|NOTE|QUERY" }, "originalCommand": "${command}" }

    For NOTE (creating, updating, or deleting notes/documents):
    { "intent": "NOTE", "data": { "title": "note title", "content": "note body text", "category": "folder/category", "operation": "create|update|delete" }, "originalCommand": "${command}" }

    For EMAIL (drafting/sending emails):
    { "intent": "EMAIL", "data": { "to": "recipient name or email", "recipientHint": "staff name or hint if present", "subject": "email subject", "draft": "full email body text", "bodyInstruction": "the actual intended message in plain language" }, "originalCommand": "${command}" }

    For MEETING (scheduling events):
    { "intent": "MEETING", "data": { "title": "meeting title", "time": "when", "duration": "how long", "startsAt": "ISO-8601 datetime", "endsAt": "ISO-8601 datetime" }, "originalCommand": "${command}" }

    For TASK (creating, updating, or deleting tasks/reminders):
    { "intent": "TASK", "data": { "title": "task description", "priority": "High/Medium/Low", "assignee": "person name", "dueDate": "ISO-8601 datetime or null", "operation": "create|update|delete", "status": "todo|in_progress|review|done|null" }, "originalCommand": "${command}" }

    For QUERY (questions about data, analytics, finances, or general questions):
    { "intent": "QUERY", "data": { "response": "your detailed professional answer here" }, "originalCommand": "${command}" }

    Return ONLY valid JSON. No markdown, no explanation, just the JSON object.
  `;

  const result = await model.generateContent(prompt);
  try {
    const parsed = parseModelJson(result.response.text());
    if (!parsed?.intent || !parsed?.data) {
      throw new Error('Parsed response missing required fields.');
    }
    if (pendingContext?.originalCommand && parsed.intent === 'CLARIFY') {
      parsed.originalCommand = pendingContext.originalCommand;
    }
    return parsed;
  } catch (e) {
    console.error('Command parsing fallback triggered:', e);
    return heuristicCommandIntent(
      pendingContext?.originalCommand ? `${pendingContext.originalCommand}\nFollow-up: ${command}` : command,
      ownerName
    );
  }
}

export async function generateConversationalResponse(
  command: string,
  workspaceSnapshot?: WorkspaceSnapshot,
  recentConversation?: RecentConversationTurn[]
) {
  const conversationalReply = getConversationalReply(command);
  if (conversationalReply) {
    return conversationalReply;
  }

  if (!genAI) {
    return 'I’m here and ready to help across your workspace. You can ask naturally about tasks, notes, calendar, finance, staff, ideas, or ask me to do something for you.';
  }

  const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
  const relevantContextFiles = summarizeRelevantContextFiles(command, workspaceSnapshot);
  const recentConversationSummary = summarizeRecentConversation(recentConversation);
  const prompt = `
    You are IdeaForge AI Command Centre, a natural business assistant with access to the user's workspace modules:
    tasks, calendar, notes, finance, staff, ideas, and email drafting.

    The user just said: "${command}"

    Relevant workspace context files:
    ${relevantContextFiles}

    Recent conversation:
    ${recentConversationSummary}

    Reply naturally like a polished assistant chat experience.
    Keep the tone warm, concise, and helpful.
    Do not mention JSON, parsing, routing, or internal limitations.
    If the message is casual, respond conversationally.
    If the message sounds like a work request but lacks enough detail, respond naturally and gently ask for the one missing detail in one sentence.
    `;

  try {
    const result = await model.generateContent(prompt);
    return result.response.text().trim() || 'How can I help you with your workspace today?';
  } catch (error) {
    console.error('Conversational response fallback triggered:', error);
    return 'How can I help you with your workspace today?';
  }
}

export async function generateEmailActionDraft(
  instruction: string,
  recipient?: string,
  workspaceSnapshot?: WorkspaceSnapshot,
  ownerName?: string
) {
  const signOffName = getSignOffName(ownerName);
  const fallback = extractEmailDraftParts(instruction, signOffName);
  const financeContext = workspaceSnapshot?.finance
    ? `
      Financial context from the app:
      - Balance: ${workspaceSnapshot.finance.balance ?? 0} ${workspaceSnapshot.finance.currency || 'INR'}
      - Income: ${workspaceSnapshot.finance.income ?? 0} ${workspaceSnapshot.finance.currency || 'INR'}
      - Expenses: ${workspaceSnapshot.finance.expenses ?? 0} ${workspaceSnapshot.finance.currency || 'INR'}
      - Recent entries: ${(workspaceSnapshot.finance.recentEntries || [])
        .slice(0, 5)
        .map((entry) => `${entry.expense_date || 'unknown date'} - ${entry.description || 'Untitled entry'} (${entry.amount ?? 0})`)
        .join('; ') || 'none'}
    `
    : 'No financial context available.';
  const relevantContextFiles = summarizeRelevantContextFiles(
    `${instruction}\n${recipient || ''}`,
    workspaceSnapshot
  );

  if (!genAI) {
    return fallback;
  }

  const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
  const prompt = `
    You are an executive AI assistant drafting an email on behalf of ${signOffName}.

    User instruction:
    "${instruction}"

    Intended recipient:
    "${recipient || fallback.recipientHint || 'the intended recipient'}"

    Workspace context:
    ${financeContext}

    Relevant context files:
    ${relevantContextFiles}

    Convert the user's instruction into a natural, professional email action.
    Requirements:
    - Remove command phrasing like "mail", "email", "send", "that", or "tell".
    - Infer a concise, realistic subject line.
    - Write only the email body content in a polished tone.
    - Preserve the user's core intent, but express it naturally.
    - If the wording is harsh or awkward, rewrite it into professional workplace language.
    - Keep it concise.
    - If the request is about budget, finance, expenses, income, revenue, or financial summary, use the actual financial context above in the draft instead of generic placeholders.
    - Include concrete numbers when they are available and relevant.

    Return ONLY valid JSON in this exact shape:
    { "subject": "subject line", "draft": "Hello,\\n\\nBody text\\n\\nBest,\\n${signOffName}" }
  `;

  try {
    const result = await model.generateContent(prompt);
    const parsed = parseModelJson(result.response.text());
    return {
      ...fallback,
      subject: parsed?.subject?.trim() || fallback.subject,
      draft: parsed?.draft?.trim() || fallback.draft,
    };
  } catch (error) {
    console.error('Email action draft fallback triggered:', error);
    return fallback;
  }
}

export async function reviseActiveAction(
  command: string,
  activeActionContext: ActiveActionContext,
  recentConversation?: RecentConversationTurn[]
) {
  if (!genAI || !activeActionContext?.intent) {
    return null;
  }

  const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

  if (activeActionContext.intent === 'EMAIL') {
    const recentConversationSummary = summarizeRecentConversation(recentConversation);
    const prompt = `
      You are revising an in-progress email draft for an executive assistant.

      Current email action:
      ${JSON.stringify(activeActionContext.data)}

      User refinement request:
      "${command}"

      Recent conversation:
      ${recentConversationSummary}

      Update the email naturally.
      If the user asks to send the same email or same message to someone else, preserve the current subject and body unless they asked to change them, and update only the recipient details.
      Return ONLY valid JSON in this exact shape:
      {
        "intent": "EMAIL",
        "data": {
          "to": "recipient email or name",
          "recipientHint": "recipient hint",
          "subject": "updated subject",
          "draft": "updated email body",
          "bodyInstruction": "short plain-language summary of the intended message"
        }
      }
    `;

    try {
      const result = await model.generateContent(prompt);
      const parsed = parseModelJson(result.response.text());
      if (parsed?.intent === 'EMAIL' && parsed?.data) {
        return parsed;
      }
    } catch (error) {
      console.error('Email refinement fallback triggered:', error);
    }
  }

  if (activeActionContext.intent === 'MEETING') {
    const prompt = `
      You are revising an in-progress calendar event.

      Current meeting action:
      ${JSON.stringify(activeActionContext.data)}

      User refinement request:
      "${command}"

      Update the meeting details naturally.
      Preserve existing values unless the user asked to change them.
      Return ONLY valid JSON in this exact shape:
      {
        "intent": "MEETING",
        "data": {
          "title": "meeting title",
          "time": "human-readable time",
          "duration": "duration label",
          "startsAt": "ISO-8601 datetime",
          "endsAt": "ISO-8601 datetime"
        }
      }
    `;

    try {
      const result = await model.generateContent(prompt);
      const parsed = parseModelJson(result.response.text());
      if (parsed?.intent === 'MEETING' && parsed?.data) {
        return parsed;
      }
    } catch (error) {
      console.error('Meeting refinement fallback triggered:', error);
    }
  }

  if (activeActionContext.intent === 'TASK') {
    const prompt = `
      You are revising an in-progress task action.

      Current task action:
      ${JSON.stringify(activeActionContext.data)}

      User refinement request:
      "${command}"

      Update the task naturally.
      Preserve existing values unless the user clearly asked to change them.
      Return ONLY valid JSON in this exact shape:
      {
        "intent": "TASK",
        "data": {
          "title": "task description",
          "priority": "High|Medium|Low",
          "assignee": "person name",
          "dueDate": "ISO-8601 datetime or null",
          "operation": "create|update|delete",
          "status": "todo|in_progress|review|done|null"
        }
      }
    `;

    try {
      const result = await model.generateContent(prompt);
      const parsed = parseModelJson(result.response.text());
      if (parsed?.intent === 'TASK' && parsed?.data) {
        return parsed;
      }
    } catch (error) {
      console.error('Task refinement fallback triggered:', error);
    }
  }

  if (activeActionContext.intent === 'NOTE') {
    const prompt = `
      You are revising an in-progress note action.

      Current note action:
      ${JSON.stringify(activeActionContext.data)}

      User refinement request:
      "${command}"

      Update the note naturally.
      Preserve existing values unless the user clearly asked to change them.
      Return ONLY valid JSON in this exact shape:
      {
        "intent": "NOTE",
        "data": {
          "title": "note title",
          "content": "note body text",
          "category": "folder/category",
          "operation": "create|update|delete"
        }
      }
    `;

    try {
      const result = await model.generateContent(prompt);
      const parsed = parseModelJson(result.response.text());
      if (parsed?.intent === 'NOTE' && parsed?.data) {
        return parsed;
      }
    } catch (error) {
      console.error('Note refinement fallback triggered:', error);
    }
  }

  return null;
}

export function shouldReviseActiveAction(command: string, activeActionContext?: ActiveActionContext | null) {
  return !!activeActionContext?.intent && looksLikeRefinementCommand(command);
}

export async function generateActionAssistantMessage(parsed: any) {
  if (!parsed) {
    return 'How can I help you with your workspace today?';
  }

  if (parsed.intent === 'CHAT') {
    return parsed.data?.response || 'How can I help you today?';
  }

  if (!genAI) {
    if (parsed.intent === 'CLARIFY') {
      return parsed.data?.question || 'Could you clarify one detail for me?';
    }
    if (parsed.intent === 'EMAIL') {
      if (Array.isArray(parsed.data?.similarRecipients) && parsed.data.similarRecipients.length > 1) {
        return 'I found a few possible recipients in your staff directory. Pick the right person and I can send the draft.';
      }
      return 'I drafted the email and matched the recipient from your workspace. Review it and send when ready.';
    }
    if (parsed.intent === 'TASK') {
      if (Array.isArray(parsed.data?.similarTasks) && parsed.data.similarTasks.length > 0 && !parsed.data?.selectedTaskId) {
        return 'I found a few matching tasks. Pick the right one and I can apply the change.';
      }
      return 'I prepared the task action. Review it and confirm when you are ready.';
    }
    if (parsed.intent === 'NOTE') {
      if (Array.isArray(parsed.data?.similarNotes) && parsed.data.similarNotes.length > 0 && !parsed.data?.selectedNoteId) {
        return 'I found a few matching notes. Pick the right one and I can apply the change.';
      }
      return 'I prepared the note action for you. Review it and save when ready.';
    }
    if (parsed.intent === 'MEETING') {
      return 'I prepared the calendar event. Review the details and confirm if you want me to create it.';
    }
    if (parsed.intent === 'QUERY') {
      return parsed.data?.response || 'Here is what I found.';
    }
    return 'I understood what you want and prepared the next step.';
  }

  const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
  const prompt = `
    You are IdeaForge AI Command Centre.
    Write one short, natural assistant reply for the user based on the prepared result below.

    Parsed result:
    ${JSON.stringify(parsed)}

    Requirements:
    - Sound like a smart assistant with access to the app.
    - Be concise, warm, and natural.
    - If an action is prepared, briefly say what you did and what the user can confirm/select next.
    - If there are multiple candidate recipients, tasks, or notes, explicitly tell the user to select the right one.
    - If the result is a clarification, ask the follow-up question naturally.
    - Do not mention JSON, parsing, or internal logic.
    - Return plain text only.
  `;

  try {
    const result = await model.generateContent(prompt);
    return result.response.text().trim() || 'I prepared the next step for you.';
  } catch (error) {
    console.error('Assistant action message fallback triggered:', error);
    return 'I prepared the next step for you.';
  }
}
