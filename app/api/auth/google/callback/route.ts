import { NextResponse } from 'next/server';
import { getTokens, getUserProfile } from '@/lib/gmail';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase-admin';
import { ensureProfile } from '@/lib/profiles';

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const next = searchParams.get('state') || '/management/email';

  if (!code) {
    return NextResponse.json({ error: 'No code provided' }, { status: 400 });
  }

  try {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized user session.' }, { status: 401 });
    }

    const admin = createAdminClient();
    await ensureProfile(admin, user);

    const { tokens } = await getTokens(code, origin);
    const profile = await getUserProfile(tokens);

    // Save tokens and account info to Supabase email_accounts table
    if (profile.email) {
      const existingAccountQuery = await supabase
        .from('email_accounts')
        .select('id')
        .eq('user_id', user.id)
        .eq('email_address', profile.email)
        .maybeSingle();

      if (existingAccountQuery.error) {
        console.error('DB Error loading existing email account:', existingAccountQuery.error);
      }

      const payload = {
        email_address: profile.email,
        display_name:
          profile.name ||
          profile.given_name ||
          profile.email.split('@')[0],
        provider: 'google',
        access_token: tokens.access_token || '',
        refresh_token: tokens.refresh_token || '',
        user_id: user.id,
        is_primary: true,
      };

      const query = existingAccountQuery.data?.id
        ? supabase.from('email_accounts').update(payload).eq('id', existingAccountQuery.data.id)
        : supabase.from('email_accounts').insert(payload);

      const { error } = await query;

      if (existingAccountQuery.data?.id) {
        await supabase
          .from('email_accounts')
          .update({ is_primary: false })
          .eq('user_id', user.id)
          .neq('id', existingAccountQuery.data.id);
      } else {
        await supabase
          .from('email_accounts')
          .update({ is_primary: false })
          .eq('user_id', user.id)
          .eq('provider', 'google')
          .neq('email_address', profile.email);
      }

      if (error) {
        console.error("DB Error saving email account:", error);
        return NextResponse.redirect(new URL(`${next}?error=sync_failed`, request.url));
      }
    }

    const separator = next.includes('?') ? '&' : '?';
    return NextResponse.redirect(new URL(`${next}${separator}synced=true`, request.url));
  } catch (error) {
    console.error('OAuth Callback Error:', error);
    return NextResponse.json({ error: 'Authentication failed' }, { status: 500 });
  }
}
