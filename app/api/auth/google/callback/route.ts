import { NextResponse } from 'next/server';
import { getTokens, getUserProfile } from '@/lib/gmail';
import { supabase } from '@/lib/supabase';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get('code');

  if (!code) {
    return NextResponse.json({ error: 'No code provided' }, { status: 400 });
  }

  try {
    const { tokens } = await getTokens(code);
    const profile = await getUserProfile(tokens);

    // Save tokens and account info to Supabase email_accounts table
    if (profile.email) {
      const { error } = await supabase
        .from('email_accounts')
        .insert({
          email: profile.email,
          provider: 'google',
          access_token: tokens.access_token,
          refresh_token: tokens.refresh_token || '',
          provider_account_id: profile.id,
          // user_id would typically come from an auth session, 
          // mock hardcoded for now:
          user_id: '123' 
        });
        
      if (error) {
        console.error("DB Error saving email account:", error);
      }
    }

    return NextResponse.redirect(new URL('/management/email?synced=true', request.url));
  } catch (error) {
    console.error('OAuth Callback Error:', error);
    return NextResponse.json({ error: 'Authentication failed' }, { status: 500 });
  }
}
