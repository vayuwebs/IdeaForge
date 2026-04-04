import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getGoogleTokensFromSupabaseSession } from '@/lib/google-session';
import { getGoogleTokens, getPrimaryGoogleAccount } from '@/lib/google-account';
import { getWorkspaceKeepConfiguration, getWorkspaceKeepTokensForUser } from '@/lib/google-workspace-keep';
import { chooseGoogleKeepTokens } from '@/lib/google-token-scopes';

export async function GET() {
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const primaryAccount = await getPrimaryGoogleAccount(supabase, user);
    const sessionTokens = await getGoogleTokensFromSupabaseSession(supabase);
    const workspaceConfig = getWorkspaceKeepConfiguration(user.email);
    const workspaceTokens = await getWorkspaceKeepTokensForUser(user.email);

    const { activeTokens, inspections, selectedSource } = await chooseGoogleKeepTokens([
      { tokens: workspaceTokens, source: 'workspace_service_account' },
      { tokens: getGoogleTokens(primaryAccount), source: 'stored_account' },
      { tokens: sessionTokens, source: 'session' },
    ]);

    return NextResponse.json({
      success: true,
      selectedSource,
      hasActiveTokens: Boolean(activeTokens),
      workspace: {
        configured: workspaceConfig.configured,
        allowedDomain: workspaceConfig.allowedDomain,
        emailAllowed: workspaceConfig.emailAllowed,
        userDomain: workspaceConfig.userDomain,
        hasAccessToken: Boolean(workspaceTokens?.access_token),
      },
      account: primaryAccount
        ? {
            email: primaryAccount.email_address,
            displayName: primaryAccount.display_name,
            hasAccessToken: Boolean(primaryAccount.access_token),
            hasRefreshToken: Boolean(primaryAccount.refresh_token),
            isPrimary: primaryAccount.is_primary,
            createdAt: primaryAccount.created_at,
          }
        : null,
      session: {
        hasAccessToken: Boolean(sessionTokens?.access_token),
        hasRefreshToken: Boolean(sessionTokens?.refresh_token),
      },
      inspections,
    });
  } catch (error: any) {
    console.error('Google Keep debug error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
