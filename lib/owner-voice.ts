import { GoogleGenerativeAI } from '@google/generative-ai';

const apiKey = process.env.GEMINI_API_KEY;
const genAI = apiKey ? new GoogleGenerativeAI(apiKey) : null;

function heuristicCommandIntent(command: string) {
  const lowerCmd = command.toLowerCase();

  if (lowerCmd.includes('email') || lowerCmd.includes('mail') || lowerCmd.includes('message')) {
    const emailMatch = command.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
    return {
      intent: 'EMAIL',
      data: {
        to: emailMatch?.[0] || '',
        subject: 'Follow-up from IdeaForge',
        draft: `Hello,\n\n${command}\n\nBest,\nArjun`,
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
  const lowerCmd = command.toLowerCase();

  const obviousEmail =
    (lowerCmd.includes('email') || lowerCmd.includes('mail') || lowerCmd.includes('message')) &&
    /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(command);

  const obviousMeeting =
    lowerCmd.includes('meet') ||
    lowerCmd.includes('schedule') ||
    lowerCmd.includes('calendar');

  const obviousTask =
    lowerCmd.includes('task') ||
    lowerCmd.includes('todo') ||
    lowerCmd.includes('to do') ||
    lowerCmd.includes('remind') ||
    lowerCmd.includes('mark') ||
    lowerCmd.includes('move') ||
    lowerCmd.includes('delete') ||
    lowerCmd.includes('remove');

  const groundedQuery =
    lowerCmd.includes('pending') ||
    lowerCmd.includes('overdue') ||
    lowerCmd.includes('balance') ||
    lowerCmd.includes('expense') ||
    lowerCmd.includes('income') ||
    lowerCmd.includes('revenue') ||
    lowerCmd.includes('meeting') ||
    lowerCmd.includes('event') ||
    lowerCmd.includes('calendar') ||
    lowerCmd.includes('note') ||
    lowerCmd.includes('document') ||
    lowerCmd.includes('idea') ||
    lowerCmd.includes('score') ||
    lowerCmd.includes('staff') ||
    lowerCmd.includes('team');

  return obviousEmail || obviousMeeting || obviousTask || groundedQuery;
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

export async function parseCommandIntent(command: string) {
  if (!genAI) {
    console.log('[MOCK COMMAND AI] Parsing:', command);
    await new Promise(resolve => setTimeout(resolve, 1500));
    return heuristicCommandIntent(command);
  }

  if (shouldUseHeuristicFirst(command)) {
    return heuristicCommandIntent(command);
  }

  const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
  
  const prompt = `
    You are an AI assistant for an executive named Arjun. Parse the following command and return structured JSON.
    Command: "${command}"
    
    Determine the intent and return one of these EXACT JSON structures:

    For EMAIL (drafting/sending emails):
    { "intent": "EMAIL", "data": { "to": "recipient name", "subject": "email subject", "draft": "full email body text" }, "originalCommand": "${command}" }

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
    return parsed;
  } catch (e) {
    console.error('Command parsing fallback triggered:', e);
    return heuristicCommandIntent(command);
  }
}
