'use server'

import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase-admin'
import { isMissingRelationError } from '@/lib/supabase-schema'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

function buildProfileRecord(user: any) {
  return {
    id: user.id,
    full_name:
      user.user_metadata?.full_name ||
      user.user_metadata?.name ||
      user.email?.split('@')[0] ||
      'IdeaForge User',
  }
}

export async function createTeam(formData: FormData) {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login?message=Must be logged in')
  }

  const admin = createAdminClient()
  await admin.from('profiles').upsert(buildProfileRecord(user), { onConflict: 'id' })

  const name = (formData.get('name') as string || '').trim()
  const department = (formData.get('department') as string || '').trim()
  const managerStaffId = (formData.get('managerStaffId') as string || '').trim()
  const selectedMemberIds = formData.getAll('memberIds').map((value) => String(value)).filter(Boolean)

  if (!name || !managerStaffId) {
    redirect('/management/staff/teams/new?error=missing-fields')
  }

  const memberIds = Array.from(new Set([managerStaffId, ...selectedMemberIds]))

  const { data: team, error: teamError } = await supabase
    .from('teams')
    .insert({
      user_id: user.id,
      name,
      department: department || null,
      manager_staff_id: managerStaffId,
    })
    .select('id')
    .single()

  if (teamError || !team) {
    if (isMissingRelationError(teamError, 'teams')) {
      redirect('/management/staff?error=teams-schema-pending')
    }
    console.error('Create team error', teamError)
    redirect('/management/staff/teams/new?error=create-team-fail')
  }

  const memberships = memberIds.map((staffId) => ({
    user_id: user.id,
    team_id: team.id,
    staff_id: staffId,
    is_manager: staffId === managerStaffId,
  }))

  const { error: membershipError } = await supabase.from('team_members').insert(memberships)

  if (membershipError) {
    if (isMissingRelationError(membershipError, 'team_members')) {
      redirect('/management/staff?error=teams-schema-pending')
    }
    console.error('Create team membership error', membershipError)
    redirect('/management/staff/teams/new?error=create-membership-fail')
  }

  revalidatePath('/management/staff')
  revalidatePath('/management/tasks')
  redirect('/management/staff')
}
