import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getStoredGoogleAccounts, getPrimaryGoogleAccount, getGoogleTokens } from '@/lib/google-account';
import { listEmails } from '@/lib/gmail';
import { getGoogleTokensFromSupabaseSession } from '@/lib/google-session';
import { getUserDisplayName } from '@/lib/profiles';

export async function GET() {
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const accounts = await getStoredGoogleAccounts(supabase, user);
    const ownerName = await getUserDisplayName(supabase, user);
    const sessionTokens = await getGoogleTokensFromSupabaseSession(supabase);
    const primaryAccount = await getPrimaryGoogleAccount(supabase, user);
    const activeTokens = sessionTokens || getGoogleTokens(primaryAccount);
    const emails = activeTokens ? await listEmails(activeTokens, 10) : [];

    return NextResponse.json({
      success: true,
      synced: Boolean(activeTokens),
      ownerName,
      accounts: accounts.map((account) => ({
        id: account.id,
        email: account.email_address,
        displayName: account.display_name,
        isPrimary: account.is_primary,
      })),
      emails,
    });
  } catch (error: any) {
    console.error('Email GET error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
