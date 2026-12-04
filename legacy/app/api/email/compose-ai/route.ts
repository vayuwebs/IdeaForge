import { NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { createClient } from '@/lib/supabase/server';
import { getUserDisplayName } from '@/lib/profiles';

const apiKey = process.env.GEMINI_API_KEY;
const genAI = apiKey ? new GoogleGenerativeAI(apiKey) : null;

function buildFallbackComposeDraft(ownerName: string, subject: string, recipientNames: string[], prompt: string) {
  const names = recipientNames.length > 0 ? recipientNames.join(', ') : 'there';
  const goal = prompt.trim() || `share a concise update about ${subject || 'the latest work'}`;

  return `Hi ${names},\n\nI wanted to ${goal}. Here is a quick note so we can stay aligned and keep things moving.\n\nPlease let me know if you would like me to send more detail or set up a follow-up.\n\nBest,\n${ownerName}`;
}

export async function POST(request: Request) {
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const ownerName = await getUserDisplayName(supabase, user);
    const { subject, recipients, body, prompt } = await request.json();

    const recipientNames = Array.isArray(recipients)
      ? recipients.map((recipient: any) => recipient?.name || recipient?.email || '').filter(Boolean)
      : [];

    if (!genAI) {
      return NextResponse.json({
        success: true,
        draft: buildFallbackComposeDraft(ownerName, subject || '', recipientNames, prompt || body || ''),
        mock: true,
      });
    }

    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
    const draftGoal = (prompt || body || '').trim();
    const promptText = `
      You are drafting a brand-new outgoing email on behalf of ${ownerName}.

      Context:
      - Sender name: ${ownerName}
      - Subject: ${subject || 'No subject yet'}
      - Recipients: ${recipientNames.join(', ') || 'No recipients selected yet'}
      - Existing draft notes: ${body || 'None'}
      - User instruction: ${draftGoal || 'Write a concise professional email.'}

      Requirements:
      - Write a complete, polished email body in plain text.
      - Keep it professional, concise, and natural.
      - Use the recipients naturally if available.
      - Do not include markdown.
      - End with:
        Best,
        ${ownerName}
    `;

    const result = await model.generateContent(promptText);

    return NextResponse.json({
      success: true,
      draft: result.response.text().trim(),
      mock: false,
    });
  } catch (error: any) {
    console.error('Compose AI error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
