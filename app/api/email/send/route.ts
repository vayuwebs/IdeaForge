import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getPrimaryGoogleAccount, getGoogleTokens } from '@/lib/google-account';
import { sendEmail } from '@/lib/gmail';
import { getGoogleTokensFromSupabaseSession } from '@/lib/google-session';

export async function POST(request: Request) {
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { to, subject, body } = await request.json();

    if (!to || !subject || !body) {
      return NextResponse.json(
        { success: false, error: 'Missing required email fields.' },
        { status: 400 }
      );
    }

    const sessionTokens = await getGoogleTokensFromSupabaseSession(supabase);
    const account = await getPrimaryGoogleAccount(supabase, user);
    const activeTokens = sessionTokens || getGoogleTokens(account);

    if (!activeTokens) {
      return NextResponse.json(
        { success: false, error: 'Connect a Google account before sending email.' },
        { status: 400 }
      );
    }

    const result = await sendEmail(activeTokens, to, subject, body);

    return NextResponse.json({ success: true, result, mock: false });
  } catch (error: any) {
    console.error('Email send error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
