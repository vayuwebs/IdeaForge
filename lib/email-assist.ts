import { GoogleGenerativeAI } from '@google/generative-ai';

const apiKey = process.env.GEMINI_API_KEY;
const genAI = apiKey ? new GoogleGenerativeAI(apiKey) : null;

export type EmailAssistInput = {
  from?: string;
  subject?: string;
  snippet?: string;
  date?: string;
};

export type SuggestedEmailAction = {
  type: 'task' | 'note';
  title: string;
  content: string;
  priority?: 'High' | 'Medium' | 'Low';
  category?: string;
};

function parseJson<T>(text: string): T | null {
  try {
    const sanitized = text.replace(/```json/g, '').replace(/```/g, '').trim();
    return JSON.parse(sanitized) as T;
  } catch {
    return null;
  }
}

export function buildEmailSummaryFallback(email: EmailAssistInput) {
  const sender = email.from || 'Unknown sender';
  const subject = email.subject || '(No subject)';
  const snippet = email.snippet || 'No preview available.';
  return `${sender} sent an email about "${subject}". Main context: ${snippet}`;
}

export function buildEmailActionsFallback(email: EmailAssistInput): SuggestedEmailAction[] {
  const subject = email.subject || 'Email follow-up';
  const snippet = email.snippet || 'Review the email and decide next steps.';

  return [
    {
      type: 'task',
      title: `Follow up: ${subject}`.slice(0, 80),
      content: snippet,
      priority: 'Medium',
    },
    {
      type: 'note',
      title: `Email note: ${subject}`.slice(0, 80),
      content: `From: ${email.from || 'Unknown'}\nDate: ${email.date || 'Unknown'}\n\n${snippet}`,
      category: 'Email',
    },
  ];
}

export async function generateEmailSummary(email: EmailAssistInput, ownerName: string) {
  const fallback = buildEmailSummaryFallback(email);

  if (!genAI) {
    return { text: fallback, mock: true };
  }

  const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
  const prompt = `
    Summarize this email for ${ownerName} in 2-3 concise sentences.

    Email details:
    - From: ${email.from || 'Unknown sender'}
    - Subject: ${email.subject || '(No subject)'}
    - Date: ${email.date || 'Unknown'}
    - Snippet/body preview: ${email.snippet || 'No preview available'}

    Requirements:
    - Capture the likely ask, update, or decision point.
    - Be specific and practical.
    - Return plain text only.
  `;

  try {
    const result = await model.generateContent(prompt);
    return { text: result.response.text().trim() || fallback, mock: false };
  } catch (error) {
    console.error('Email summary fallback triggered:', error);
    return { text: fallback, mock: false };
  }
}

export async function generateEmailActions(email: EmailAssistInput, ownerName: string) {
  const fallback = buildEmailActionsFallback(email);

  if (!genAI) {
    return { actions: fallback, mock: true };
  }

  const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
  const prompt = `
    You are suggesting useful follow-up actions for ${ownerName} based on an email.

    Email details:
    - From: ${email.from || 'Unknown sender'}
    - Subject: ${email.subject || '(No subject)'}
    - Date: ${email.date || 'Unknown'}
    - Snippet/body preview: ${email.snippet || 'No preview available'}

    Suggest exactly 2 actions:
    - one task action
    - one note action

    Return strict JSON as:
    {
      "actions": [
        {
          "type": "task",
          "title": "short task title",
          "content": "task description",
          "priority": "High|Medium|Low"
        },
        {
          "type": "note",
          "title": "short note title",
          "content": "note content",
          "category": "Email|Follow-up|General"
        }
      ]
    }

    Keep outputs specific to the actual email.
  `;

  try {
    const result = await model.generateContent(prompt);
    const parsed = parseJson<{ actions?: SuggestedEmailAction[] }>(result.response.text());
    const actions = Array.isArray(parsed?.actions) && parsed?.actions.length > 0 ? parsed.actions : fallback;
    return { actions, mock: false };
  } catch (error) {
    console.error('Email actions fallback triggered:', error);
    return { actions: fallback, mock: false };
  }
}
