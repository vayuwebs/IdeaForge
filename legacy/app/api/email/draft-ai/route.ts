import { NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { startTimer } from '@/lib/perf';
import { createClient } from '@/lib/supabase/server';
import { getUserDisplayName } from '@/lib/profiles';

const apiKey = process.env.GEMINI_API_KEY;
const genAI = apiKey ? new GoogleGenerativeAI(apiKey) : null;

type DraftEmailInput = {
  from?: string;
  subject?: string;
  snippet?: string;
  date?: string;
};

function buildContextualFallbackDraft(ownerName: string, email: DraftEmailInput) {
  const senderName = email.from?.split('<')[0]?.trim() || email.from?.trim() || 'there';
  const subject = (email.subject || '').toLowerCase();
  const snippet = (email.snippet || '').toLowerCase();

  if (subject.includes('budget') || snippet.includes('budget') || snippet.includes('spreadsheet')) {
    return `Hi ${senderName},\n\nThanks for sending this over. I've reviewed the budget details and everything looks in good shape from my side. Please go ahead with the next step, and keep me posted if anything changes.\n\nBest,\n${ownerName}`;
  }

  if (subject.includes('follow up') || snippet.includes('follow up') || snippet.includes('touching base')) {
    return `Hi ${senderName},\n\nThanks for following up. I've reviewed the latest update and I'm aligned on the direction. Please share the final version when ready, and I'll take a look right away.\n\nBest,\n${ownerName}`;
  }

  if (snippet.includes('update') || subject.includes('update')) {
    return `Hi ${senderName},\n\nThanks for the update. I appreciate you keeping me in the loop. This looks good on my end, and I'm happy to review any additional details if needed.\n\nBest,\n${ownerName}`;
  }

  return `Hi ${senderName},\n\nThanks for your email. I've reviewed your note and appreciate the update. This makes sense to me, and I'm happy to move forward on it. Please send across any next steps or anything else you want me to review.\n\nBest,\n${ownerName}`;
}

export async function POST(request: Request) {
  const timer = startTimer('api.email.draft');
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const ownerName = await getUserDisplayName(supabase, user);
    const { email, emailContext, instruction } = await request.json();
    const normalizedEmail: DraftEmailInput = {
      from: email?.from || '',
      subject: email?.subject || '',
      snippet: email?.snippet || emailContext || '',
      date: email?.date || '',
    };

    if (!normalizedEmail.snippet && !normalizedEmail.subject) {
      return NextResponse.json({ error: 'Missing email content to draft a reply from.' }, { status: 400 });
    }

    if (!genAI) {
      console.log('[MOCK AI DRAFT] Creating mock drafted email');
      await new Promise(resolve => setTimeout(resolve, 1500));
      timer.end({ mock: true });
      return NextResponse.json({
        draft: buildContextualFallbackDraft(ownerName, normalizedEmail),
        mock: true,
      });
    }

    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
    
    const prompt = `
      You are drafting an email reply on behalf of ${ownerName}.

      Incoming email details:
      - From: ${normalizedEmail.from || 'Unknown sender'}
      - Subject: ${normalizedEmail.subject || '(No subject)'}
      - Date: ${normalizedEmail.date || 'Unknown date'}
      - Snippet/body preview: ${normalizedEmail.snippet || 'No preview available'}

      User instruction:
      ${instruction || 'Draft a concise, professional reply tailored to the incoming email.'}

      Write a reply that is specific to this exact email thread.

      Requirements:
      - Address the actual topic from the incoming email, not a generic budget approval.
      - Acknowledge the sender's request, update, or follow-up naturally.
      - If the incoming email asks for approval, provide a clear approval only if the context suggests that.
      - If the message is just an update or follow-up, respond appropriately instead of forcing approval language.
      - Keep the reply professional, concise, and natural.
      - Use plain text only.
      - Do not include markdown fences.
      - End with:
        Best,
        ${ownerName}
    `;

    const result = await model.generateContent(prompt);
    timer.end();
    return NextResponse.json({ draft: result.response.text().trim(), mock: false });
  } catch (error: any) {
    console.error("AI Draft Error:", error);
    timer.end({ error: true });
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
