import type { User } from '@supabase/supabase-js';
import { ensureWorkspaceForUser } from '@/lib/workspaces';

function normalizeInviteRole(role: string | null | undefined) {
  if (role === 'admin') return 'admin';
  if (role === 'manager') return 'manager';
  if (role === 'viewer') return 'viewer';
  return 'member';
}

function getTeamRoleFromInvite(role: string | null | undefined) {
  if (role === 'manager') return 'manager';
  if (role === 'viewer') return 'viewer';
  return 'member';
}

export async function acceptPendingWorkspaceInvites(supabase: any, user: User) {
  if (!user.email) {
    return { acceptedCount: 0 };
  }

  const normalizedEmail = user.email.trim().toLowerCase();
  const { data: invites, error } = await supabase
    .from('workspace_invites')
    .select('id,workspace_id,team_id,role,status')
    .eq('email', normalizedEmail)
    .eq('status', 'pending');

  if (error) {
    throw new Error(`Failed to load workspace invites: ${error.message}`);
  }

  if (!invites || invites.length === 0) {
    return { acceptedCount: 0 };
  }

  for (const invite of invites) {
    const workspaceRole = normalizeInviteRole(invite.role);
    const teamRole = getTeamRoleFromInvite(invite.role);

    const { error: workspaceMemberError } = await supabase
      .from('workspace_members')
      .upsert(
        {
          workspace_id: invite.workspace_id,
          user_id: user.id,
          role: workspaceRole,
          status: 'active',
          joined_at: new Date().toISOString(),
        },
        { onConflict: 'workspace_id,user_id' }
      );

    if (workspaceMemberError) {
      throw new Error(`Failed to accept workspace invite: ${workspaceMemberError.message}`);
    }

    if (invite.team_id) {
      const { error: teamMemberError } = await supabase
        .from('team_members')
        .upsert(
          {
            team_id: invite.team_id,
            user_id: user.id,
            role: teamRole,
            joined_at: new Date().toISOString(),
          },
          { onConflict: 'team_id,user_id' }
        );

      if (teamMemberError) {
        throw new Error(`Failed to accept team invite: ${teamMemberError.message}`);
      }
    }

    const { error: inviteUpdateError } = await supabase
      .from('workspace_invites')
      .update({ status: 'accepted' })
      .eq('id', invite.id);

    if (inviteUpdateError) {
      throw new Error(`Failed to mark invite accepted: ${inviteUpdateError.message}`);
    }
  }

  return { acceptedCount: invites.length };
}

export async function syncUserWorkspaceAccess(supabase: any, user: User) {
  const inviteResult = await acceptPendingWorkspaceInvites(supabase, user);

  const { data: membership } = await supabase
    .from('workspace_members')
    .select('workspace_id')
    .eq('user_id', user.id)
    .eq('status', 'active')
    .limit(1)
    .maybeSingle();

  if (membership?.workspace_id) {
    return {
      workspaceId: membership.workspace_id,
      acceptedInviteCount: inviteResult.acceptedCount,
    };
  }

  const workspaceId = await ensureWorkspaceForUser(supabase, user);
  return {
    workspaceId,
    acceptedInviteCount: inviteResult.acceptedCount,
  };
}
