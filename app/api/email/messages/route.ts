import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase-admin';
import { getStoredGoogleAccounts, getPrimaryGoogleAccount, getGoogleTokens } from '@/lib/google-account';
import { listEmails } from '@/lib/gmail';
import { getGoogleTokensFromSupabaseSession } from '@/lib/google-session';
import { getUserDisplayName } from '@/lib/profiles';
import { getActiveWorkspaceId } from '@/lib/workspaces';

async function getWorkspacePeople(user: any) {
  const supabase = createClient();
  const admin = createAdminClient();
  const workspaceId = await getActiveWorkspaceId(supabase, user.id);

  if (!workspaceId) {
    return [];
  }

  const [{ data: memberships }, { data: profiles }] = await Promise.all([
    admin
      .from('workspace_members')
      .select('user_id,status')
      .eq('workspace_id', workspaceId)
      .eq('status', 'active'),
    admin.from('profiles').select('id,full_name'),
  ]);

  const memberList = memberships || [];
  if (memberList.length === 0) {
    return [];
  }

  const profileMap = new Map((profiles || []).map((profile) => [profile.id, profile]));
  const authUsers = await Promise.all(
    memberList.map(async (member) => {
      const result = await admin.auth.admin.getUserById(member.user_id);
      return result.data.user || null;
    })
  );
  const authUserMap = new Map(authUsers.filter(Boolean).map((authUser) => [authUser!.id, authUser!]));

  return memberList
    .map((member) => {
      const authUser = authUserMap.get(member.user_id);
      const email = authUser?.email || '';
      const displayName =
        profileMap.get(member.user_id)?.full_name ||
        authUser?.user_metadata?.full_name ||
        authUser?.user_metadata?.name ||
        (email ? email.split('@')[0] : '') ||
        'Workspace member';

      return {
        id: member.user_id,
        name: displayName,
        email,
      };
    })
    .filter((person) => person.email && person.id !== user.id)
    .sort((a, b) => a.name.localeCompare(b.name));
}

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
    const people = await getWorkspacePeople(user);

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
      people,
    });
  } catch (error: any) {
    console.error('Email GET error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
