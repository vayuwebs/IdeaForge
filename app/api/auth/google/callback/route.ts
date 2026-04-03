import { NextResponse } from 'next/server';
import { getTokens, getUserProfile } from '@/lib/gmail';
import { createClient } from '@/lib/supabase/server';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get('code');

  if (!code) {
    return NextResponse.json({ error: 'No code provided' }, { status: 400 });
  }

  try {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized user session.' }, { status: 401 });
    }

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
          user_id: user.id 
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
