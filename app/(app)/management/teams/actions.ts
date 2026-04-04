'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase-admin'
import { ensureWorkspaceForUser, getActiveWorkspaceId } from '@/lib/workspaces'

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 50) || 'team'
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

  const name = String(formData.get('name') || '').trim()
  const description = String(formData.get('description') || '').trim()
  const managerUserId = String(formData.get('managerUserId') || '').trim()

  if (!workspaceId || !name) {
    redirect('/management/teams?error=missing-team-fields')
  }

  const teamSlug = `${slugify(name)}-${workspaceId.slice(0, 6)}`

  const { data: team, error: teamError } = await supabase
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
    redirect('/management/teams?error=create-team-failed')
  }

  if (managerUserId) {
    const { error: membershipError } = await supabase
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
  redirect('/management/teams')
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
  const ensuredWorkspaceId = await ensureWorkspaceForUser(admin as any, user)
  const workspaceId = (await getActiveWorkspaceId(supabase, user.id)) || ensuredWorkspaceId

  const email = String(formData.get('email') || '').trim().toLowerCase()
  const role = String(formData.get('role') || 'member').trim().toLowerCase()
  const teamId = String(formData.get('teamId') || '').trim()

  if (!workspaceId || !email) {
    redirect('/management/teams?error=missing-invite-fields')
  }

  const allowedRoles = ['admin', 'manager', 'member', 'viewer']
  const normalizedRole = allowedRoles.includes(role) ? role : 'member'

  const { error } = await supabase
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

  revalidatePath('/management/teams')
  redirect('/management/teams')
}

export async function assignMemberToTeam(formData: FormData) {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login?message=Must be logged in')
  }

  const teamId = String(formData.get('teamId') || '').trim()
  const memberUserId = String(formData.get('memberUserId') || '').trim()
  const role = String(formData.get('role') || 'member').trim().toLowerCase()

  if (!teamId || !memberUserId) {
    redirect('/management/teams?error=missing-assignment-fields')
  }

  const normalizedRole = role === 'manager' ? 'manager' : role === 'viewer' ? 'viewer' : 'member'

  const { error } = await supabase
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
    await supabase.from('teams').update({ manager_id: memberUserId }).eq('id', teamId)
  }

  revalidatePath('/management/teams')
  revalidatePath('/dashboard')
  redirect('/management/teams')
}
