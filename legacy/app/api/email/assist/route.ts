import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getUserDisplayName } from '@/lib/profiles';
import { startTimer } from '@/lib/perf';
import { generateEmailSummary, generateEmailActions } from '@/lib/email-assist';

export async function POST(request: Request) {
  const timer = startTimer('api.email.assist');
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { mode, email } = await request.json();
    if (!mode || !email) {
      return NextResponse.json({ success: false, error: 'Email input is required.' }, { status: 400 });
    }

    const ownerName = await getUserDisplayName(supabase, user);

    if (mode === 'summary') {
      const result = await generateEmailSummary(email, ownerName);
      timer.end({ mode, mock: result.mock });
      return NextResponse.json({ success: true, text: result.text, mock: result.mock });
    }

    if (mode === 'actions') {
      const result = await generateEmailActions(email, ownerName);
      timer.end({ mode, mock: result.mock });
      return NextResponse.json({ success: true, actions: result.actions, mock: result.mock });
    }

    return NextResponse.json({ success: false, error: 'Unsupported assist mode.' }, { status: 400 });
  } catch (error: any) {
    console.error('Email assist error:', error);
    timer.end({ error: true });
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
