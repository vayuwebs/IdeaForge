'use server'

import { revalidatePath } from 'next/cache'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase-admin'
import { ensureWorkspaceForUser, getActiveWorkspaceId } from '@/lib/workspaces'
import { getAccessContext } from '@/lib/access'
import { ensureProfile, getUserDisplayName } from '@/lib/profiles'
import { getPrimaryGoogleAccount, getGoogleTokens } from '@/lib/google-account'
import { getGoogleTokensFromSupabaseSession } from '@/lib/google-session'
import { sendEmail } from '@/lib/gmail'
import { guardSubmission } from '@/lib/submission-guard'
import { isMissingRelationError } from '@/lib/supabase-schema'

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 50) || 'team'
}

function getAppOrigin() {
  if (process.env.NEXT_PUBLIC_APP_URL) {
    return process.env.NEXT_PUBLIC_APP_URL.replace(/\/$/, '')
  }

  const requestHeaders = headers()
  const host = requestHeaders.get('x-forwarded-host') || requestHeaders.get('host') || 'localhost:3000'
  const proto = requestHeaders.get('x-forwarded-proto') || (host.includes('localhost') ? 'http' : 'https')
  return `${proto}://${host}`
}

export async function createWorkspaceTeam(formData: FormData) {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login?message=Must be logged in')
  }

  const admin = createAdminClient()
  const ensuredWorkspaceId = await ensureWorkspaceForUser(admin as any, user)
  const workspaceId = (await getActiveWorkspaceId(supabase, user.id)) || ensuredWorkspaceId
  const access = await getAccessContext(supabase, user)

  const name = String(formData.get('name') || '').trim()
  const description = String(formData.get('description') || '').trim()
  const managerUserId = String(formData.get('managerUserId') || '').trim()

  if (!workspaceId || !name) {
    redirect('/management/teams?error=missing-team-fields')
  }

  if (!access.canManageTeams) {
    redirect('/management/teams?error=forbidden')
  }

  const teamSlug = `${slugify(name)}-${workspaceId.slice(0, 6)}`

  const createTeamGuard = guardSubmission({
    actorId: user.id,
    scope: 'team-create',
    fingerprint: `${workspaceId}|${name}|${description}`,
    rateLimit: { windowMs: 10 * 60 * 1000, max: 8 },
    duplicateLimit: { windowMs: 24 * 60 * 60 * 1000, max: 2 },
  })

  if (!createTeamGuard.ok) {
    redirect(`/management/teams?error=${createTeamGuard.code}`)
  }

  const { data: team, error: teamError } = await admin
    .from('teams')
    .insert({
      workspace_id: workspaceId,
      name,
      slug: teamSlug,
      description: description || null,
      manager_id: managerUserId || null,
    })
    .select('id')
    .single()

  if (teamError || !team) {
    console.error('Create workspace team error', teamError)
    if (teamError?.code === '23505') {
      redirect('/management/teams?error=duplicate-team')
    }
    redirect('/management/teams?error=create-team-failed')
  }

  if (managerUserId) {
    const { error: membershipError } = await admin
      .from('team_members')
      .upsert(
        {
          team_id: team.id,
          user_id: managerUserId,
          role: 'manager',
        },
        { onConflict: 'team_id,user_id' }
      )

    if (membershipError) {
      console.error('Create manager membership error', membershipError)
      redirect('/management/teams?error=create-manager-membership-failed')
    }
  }

  revalidatePath('/management/teams')
  revalidatePath('/dashboard')
  redirect('/management/teams?success=team-created')
}

export async function inviteWorkspaceMember(formData: FormData) {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login?message=Must be logged in')
  }

  const admin = createAdminClient()
  await ensureProfile(admin as any, user)
  const ensuredWorkspaceId = await ensureWorkspaceForUser(admin as any, user)
  const workspaceId = (await getActiveWorkspaceId(supabase, user.id)) || ensuredWorkspaceId
  const access = await getAccessContext(supabase, user)
  const senderDisplayName = await getUserDisplayName(admin as any, user)

  const email = String(formData.get('email') || '').trim().toLowerCase()
  const role = String(formData.get('role') || 'member').trim().toLowerCase()
  const teamId = String(formData.get('teamId') || '').trim()

  if (!workspaceId || !email) {
    redirect('/management/teams?error=missing-invite-fields')
  }

  if (!(access.canManageWorkspace || access.canManageTeams)) {
    redirect('/management/teams?error=forbidden')
  }

  const allowedRoles = access.canManageWorkspace
    ? ['admin', 'manager', 'member', 'viewer']
    : ['member', 'viewer']
  const normalizedRole = allowedRoles.includes(role) ? role : 'member'

  if (teamId) {
    const { data: team, error: teamError } = await admin
      .from('teams')
      .select('id')
      .eq('workspace_id', workspaceId)
      .eq('id', teamId)
      .maybeSingle()

    if (teamError) {
      console.error('Invite team lookup error', teamError)
      redirect('/management/teams?error=team-lookup-failed')
    }

    if (!team) {
      redirect('/management/teams?error=invalid-team')
    }

    if (access.role === 'manager' && !access.managedTeamIds.includes(teamId)) {
      redirect('/management/teams?error=forbidden')
    }
  } else if (access.role === 'manager') {
    redirect('/management/teams?error=team-required-for-manager-invite')
  }

  const inviteGuard = guardSubmission({
    actorId: user.id,
    scope: 'workspace-invite',
    fingerprint: `${workspaceId}|${email}|${normalizedRole}|${teamId || ''}`,
    rateLimit: { windowMs: 10 * 60 * 1000, max: 8 },
    duplicateLimit: { windowMs: 24 * 60 * 60 * 1000, max: 2 },
  })

  if (!inviteGuard.ok) {
    redirect(`/management/teams?error=${inviteGuard.code}`)
  }

  const { error } = await admin
    .from('workspace_invites')
    .insert({
      workspace_id: workspaceId,
      team_id: teamId || null,
      email,
      role: normalizedRole,
      invited_by: user.id,
      status: 'pending',
    })

  if (error) {
    console.error('Invite workspace member error', error)
    redirect('/management/teams?error=create-invite-failed')
  }

  const sessionTokens = await getGoogleTokensFromSupabaseSession(supabase)
  const account = await getPrimaryGoogleAccount(supabase as any, user)
  const activeTokens = sessionTokens || getGoogleTokens(account)

  if (!activeTokens) {
    redirect('/management/teams?error=invite-created-but-email-not-sent')
  }

  const origin = getAppOrigin()
  const workspaceName = access.workspace?.name || 'IdeaForge Workspace'
  const teamName = teamId
    ? (
        await admin
          .from('teams')
          .select('name')
          .eq('id', teamId)
          .maybeSingle()
      ).data?.name
    : null

  const inviteLink = `${origin}/login?message=${encodeURIComponent(`You were invited to join ${workspaceName}. Sign in with ${email} to accept.`)}`
  const subject = `Invitation to join ${workspaceName}`
  const body = [
    `Hi,`,
    ``,
    `${senderDisplayName} invited you to join ${workspaceName}${teamName ? ` and collaborate with the ${teamName} team` : ''}.`,
    ``,
    `Use this link to sign in and accept the invite:`,
    inviteLink,
    ``,
    `You should sign in using this email address: ${email}`,
    ``,
    `If you did not expect this invitation, you can ignore this message.`,
    ``,
    `IdeaForge`,
  ].join('\n')

  try {
    await sendEmail(activeTokens, email, subject, body)
  } catch (sendError) {
    console.error('Invite email send error', sendError)
    redirect('/management/teams?error=invite-created-but-email-not-sent')
  }

  revalidatePath('/management/teams')
  redirect('/management/teams?success=invite-created')
}

export async function deleteWorkspaceInvite(formData: FormData) {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login?message=Must be logged in')
  }

  const access = await getAccessContext(supabase, user)
  const admin = createAdminClient()
  const workspaceId = (await getActiveWorkspaceId(supabase, user.id)) || access.workspace?.id
  const inviteId = String(formData.get('inviteId') || '').trim()
  const selectedTeamId = String(formData.get('selectedTeamId') || '').trim()

  if (!workspaceId || !inviteId) {
    redirect('/management/teams?error=missing-invite-delete-fields')
  }

  const { data: invite, error: inviteLookupError } = await admin
    .from('workspace_invites')
    .select('id,workspace_id,team_id')
    .eq('id', inviteId)
    .maybeSingle()

  if (inviteLookupError || !invite || invite.workspace_id !== workspaceId) {
    console.error('Delete workspace invite lookup error', inviteLookupError)
    redirect('/management/teams?error=invalid-invite')
  }

  const canDeleteInvite =
    access.canManageWorkspace ||
    (access.canManageTeams &&
      !!invite.team_id &&
      access.managedTeamIds.includes(invite.team_id))

  if (!canDeleteInvite) {
    redirect('/management/teams?error=forbidden')
  }

  const { error } = await admin
    .from('workspace_invites')
    .delete()
    .eq('id', inviteId)
    .eq('workspace_id', workspaceId)

  if (error) {
    console.error('Delete workspace invite error', error)
    redirect('/management/teams?error=delete-invite-failed')
  }

  revalidatePath('/management/teams')
  redirect(
    selectedTeamId
      ? `/management/teams?team=${selectedTeamId}&success=invite-deleted`
      : '/management/teams?success=invite-deleted'
  )
}

export async function assignMemberToTeam(formData: FormData) {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login?message=Must be logged in')
  }

  const access = await getAccessContext(supabase, user)
  const admin = createAdminClient()
  const workspaceId = (await getActiveWorkspaceId(supabase, user.id)) || access.workspace?.id

  const teamId = String(formData.get('teamId') || '').trim()
  const memberUserId = String(formData.get('memberUserId') || '').trim()
  const role = String(formData.get('role') || 'member').trim().toLowerCase()

  if (!workspaceId || !teamId || !memberUserId) {
    redirect('/management/teams?error=missing-assignment-fields')
  }

  if (!access.canManageTeams) {
    redirect('/management/teams?error=forbidden')
  }

  if (access.role === 'manager' && !access.managedTeamIds.includes(teamId)) {
    redirect('/management/teams?error=forbidden')
  }

  const normalizedRole = role === 'manager' ? 'manager' : role === 'viewer' ? 'viewer' : 'member'

  const [{ data: team, error: teamError }, { data: member, error: memberError }] = await Promise.all([
    admin
      .from('teams')
      .select('id')
      .eq('workspace_id', workspaceId)
      .eq('id', teamId)
      .maybeSingle(),
    admin
      .from('workspace_members')
      .select('user_id')
      .eq('workspace_id', workspaceId)
      .eq('user_id', memberUserId)
      .eq('status', 'active')
      .maybeSingle(),
  ])

  if (teamError || !team) {
    console.error('Assign member team lookup error', teamError)
    redirect('/management/teams?error=invalid-team')
  }

  if (memberError || !member) {
    console.error('Assign member workspace lookup error', memberError)
    redirect('/management/teams?error=invalid-member')
  }

  const { error } = await admin
    .from('team_members')
    .upsert(
      {
        team_id: teamId,
        user_id: memberUserId,
        role: normalizedRole,
      },
      { onConflict: 'team_id,user_id' }
    )

  if (error) {
    console.error('Assign member to team error', error)
    redirect('/management/teams?error=assign-member-failed')
  }

  if (normalizedRole === 'manager') {
    await admin.from('teams').update({ manager_id: memberUserId }).eq('id', teamId)
  }

  revalidatePath('/management/teams')
  revalidatePath('/dashboard')
  redirect('/management/teams')
}

export async function updateWorkspaceMemberRole(formData: FormData) {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login?message=Must be logged in')
  }

  const access = await getAccessContext(supabase, user)
  if (!access.canManageWorkspace) {
    redirect('/management/teams?error=forbidden')
  }

  const admin = createAdminClient()
  const workspaceId = (await getActiveWorkspaceId(supabase, user.id)) || access.workspace?.id
  const memberUserId = String(formData.get('memberUserId') || '').trim()
  const role = String(formData.get('role') || 'member').trim().toLowerCase()

  if (!workspaceId || !memberUserId) {
    redirect('/management/teams?error=missing-member-role-fields')
  }

  const normalizedRole = ['owner', 'admin', 'manager', 'member', 'viewer'].includes(role) ? role : 'member'

  const { error } = await admin
    .from('workspace_members')
    .update({ role: normalizedRole })
    .eq('workspace_id', workspaceId)
    .eq('user_id', memberUserId)

  if (error) {
    console.error('Update workspace member role error', error)
    redirect('/management/teams?error=update-workspace-role-failed')
  }

  revalidatePath('/management/teams')
  redirect('/management/teams')
}

export async function removeWorkspaceMember(formData: FormData) {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login?message=Must be logged in')
  }

  const access = await getAccessContext(supabase, user)
  if (!access.canManageWorkspace) {
    redirect('/management/teams?error=forbidden')
  }

  const admin = createAdminClient()
  const workspaceId = (await getActiveWorkspaceId(supabase, user.id)) || access.workspace?.id
  const memberUserId = String(formData.get('memberUserId') || '').trim()

  if (!workspaceId || !memberUserId || memberUserId === user.id) {
    redirect('/management/teams?error=invalid-member-removal')
  }

  const { data: workspaceTeams } = await admin
    .from('teams')
    .select('id')
    .eq('workspace_id', workspaceId)

  const teamIds = (workspaceTeams || []).map((team) => team.id)

  if (teamIds.length > 0) {
    await admin
      .from('team_members')
      .delete()
      .eq('user_id', memberUserId)
      .in('team_id', teamIds)
  }

  await admin
    .from('teams')
    .update({ manager_id: null })
    .eq('workspace_id', workspaceId)
    .eq('manager_id', memberUserId)

  const { error } = await admin
    .from('workspace_members')
    .delete()
    .eq('workspace_id', workspaceId)
    .eq('user_id', memberUserId)

  if (error) {
    console.error('Remove workspace member error', error)
    redirect('/management/teams?error=remove-workspace-member-failed')
  }

  revalidatePath('/management/teams')
  redirect('/management/teams')
}

export async function updateTeamDetails(formData: FormData) {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login?message=Must be logged in')
  }

  const access = await getAccessContext(supabase, user)
  const teamId = String(formData.get('teamId') || '').trim()
  const name = String(formData.get('name') || '').trim()
  const description = String(formData.get('description') || '').trim()
  const managerUserId = String(formData.get('managerUserId') || '').trim()

  if (!teamId || !name) {
    redirect('/management/teams?error=missing-team-update-fields')
  }

  if (!(access.canManageTeams && (access.role === 'owner' || access.role === 'admin' || access.managedTeamIds.includes(teamId)))) {
    redirect('/management/teams?error=forbidden')
  }

  const admin = createAdminClient()
  const workspaceId = (await getActiveWorkspaceId(supabase, user.id)) || access.workspace?.id
  if (!workspaceId) {
    redirect('/management/teams?error=no-workspace')
  }

  const { data: teamRecord, error: teamLookupError } = await admin
    .from('teams')
    .select('id')
    .eq('workspace_id', workspaceId)
    .eq('id', teamId)
    .maybeSingle()

  if (teamLookupError || !teamRecord) {
    console.error('Update team lookup error', teamLookupError)
    redirect('/management/teams?error=invalid-team')
  }

  const updates: Record<string, any> = {
    name,
    description: description || null,
    manager_id: managerUserId || null,
  }

  const { error } = await admin
    .from('teams')
    .update(updates)
    .eq('id', teamId)

  if (error) {
    console.error('Update team details error', error)
    redirect('/management/teams?error=update-team-failed')
  }

  if (managerUserId) {
    await admin
      .from('team_members')
      .upsert(
        {
          team_id: teamId,
          user_id: managerUserId,
          role: 'manager',
        },
        { onConflict: 'team_id,user_id' }
      )
  }

  revalidatePath('/management/teams')
  redirect('/management/teams')
}

export async function removeTeamMember(formData: FormData) {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login?message=Must be logged in')
  }

  const access = await getAccessContext(supabase, user)
  const teamId = String(formData.get('teamId') || '').trim()
  const memberUserId = String(formData.get('memberUserId') || '').trim()

  if (!teamId || !memberUserId) {
    redirect('/management/teams?error=missing-team-member-fields')
  }

  if (!(access.canManageTeams && (access.role === 'owner' || access.role === 'admin' || access.managedTeamIds.includes(teamId)))) {
    redirect('/management/teams?error=forbidden')
  }

  const admin = createAdminClient()
  const workspaceId = (await getActiveWorkspaceId(supabase, user.id)) || access.workspace?.id
  if (!workspaceId) {
    redirect('/management/teams?error=no-workspace')
  }

  const { data: teamRecord, error: teamLookupError } = await admin
    .from('teams')
    .select('id')
    .eq('workspace_id', workspaceId)
    .eq('id', teamId)
    .maybeSingle()

  if (teamLookupError || !teamRecord) {
    console.error('Remove team member lookup error', teamLookupError)
    redirect('/management/teams?error=invalid-team')
  }

  const { error } = await admin
    .from('team_members')
    .delete()
    .eq('team_id', teamId)
    .eq('user_id', memberUserId)

  if (error) {
    console.error('Remove team member error', error)
    redirect('/management/teams?error=remove-team-member-failed')
  }

  await admin
    .from('teams')
    .update({ manager_id: null })
    .eq('id', teamId)
    .eq('manager_id', memberUserId)

  revalidatePath('/management/teams')
  redirect('/management/teams')
}

export async function sendTeamMessage(formData: FormData) {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login?message=Must be logged in')
  }

  const access = await getAccessContext(supabase, user)
  const admin = createAdminClient()
  await ensureProfile(admin as any, user)

  const workspaceId = (await getActiveWorkspaceId(supabase, user.id)) || access.workspace?.id
  const teamId = String(formData.get('teamId') || '').trim()
  const message = String(formData.get('message') || '').trim()

  if (!workspaceId || !teamId || !message) {
    redirect(`/management/teams${teamId ? `?team=${teamId}&error=missing-team-message-fields` : '?error=missing-team-message-fields'}`)
  }

  const { data: team, error: teamLookupError } = await admin
    .from('teams')
    .select('id')
    .eq('workspace_id', workspaceId)
    .eq('id', teamId)
    .maybeSingle()

  if (teamLookupError || !team) {
    console.error('Send team message lookup error', teamLookupError)
    redirect(`/management/teams?team=${teamId}&error=invalid-team`)
  }

  const selectedTeamAccess = access.teams.find((teamMembership) => teamMembership.id === teamId)
  const canSendMessage =
    access.role === 'owner' ||
    access.role === 'admin' ||
    access.managedTeamIds.includes(teamId) ||
    (selectedTeamAccess && selectedTeamAccess.role !== 'viewer')

  if (!canSendMessage) {
    redirect(`/management/teams?team=${teamId}&error=team-chat-readonly`)
  }

  const { error } = await admin
    .from('team_messages')
    .insert({
      workspace_id: workspaceId,
      team_id: teamId,
      user_id: user.id,
      body: message.slice(0, 1500),
    })

  if (error) {
    console.error('Send team message error', error)
    if (isMissingRelationError(error, 'team_messages')) {
      redirect(`/management/teams?team=${teamId}&error=team-chat-not-configured`)
    }
    redirect(`/management/teams?team=${teamId}&error=team-message-send-failed`)
  }

  revalidatePath('/management/teams')
  redirect(`/management/teams?team=${teamId}`)
}
export async function generateTeamInviteCode(formData: FormData) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    redirect('/login');
  }

  const access = await getAccessContext(supabase, user);
  const teamId = formData.get('teamId') as string;
  if (!teamId || !(access.canManageTeams && (access.role === 'owner' || access.role === 'admin' || access.managedTeamIds.includes(teamId)))) {
    redirect('/management/teams?error=Not+authorized');
  }

  const code = Math.random().toString(36).substring(2, 10).toUpperCase();
  const admin = createAdminClient();
  const { error } = await (admin as any).from('teams').update({ invite_code: code }).eq('id', teamId);

  if (error) {
    redirect('/management/teams?error=' + encodeURIComponent(error.message));
  }

  revalidatePath('/management/teams');
  redirect(`/management/teams?team=${teamId}&success=Invite+code+generated`);
}

export async function joinTeamWithCode(formData: FormData) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const inviteCode = formData.get('inviteCode') as string;
  if (!inviteCode) {
    redirect('/management/teams?error=Missing+invite+code');
  }

  const admin = createAdminClient();
  
  // Re-use the existing processInviteCode function
  // But wait, processInviteCode uses lib/invitations
  // So let's import it here if possible, but actually we can just inline it since it's short,
  // or we can just import it. Let's inline it to avoid import issues.
  
  try {
    const { data: team, error: teamError } = await (admin as any)
      .from('teams')
      .select('id, workspace_id')
      .eq('invite_code', inviteCode.trim())
      .maybeSingle();

    if (teamError || !team) {
      redirect('/management/teams?error=Invalid+or+expired+invitation+code');
    }

    await (admin as any).from('workspace_members').upsert({
      workspace_id: team.workspace_id,
      user_id: user.id,
      role: 'member',
      status: 'active',
      joined_at: new Date().toISOString(),
    }, { onConflict: 'workspace_id,user_id' });

    await (admin as any).from('team_members').upsert({
      team_id: team.id,
      user_id: user.id,
      role: 'member',
      joined_at: new Date().toISOString(),
    }, { onConflict: 'team_id,user_id' });
    
  } catch (error: any) {
    redirect('/management/teams?error=' + encodeURIComponent(error.message));
  }

  revalidatePath('/management/teams');
  redirect('/management/teams?success=Successfully+joined+team');
}
