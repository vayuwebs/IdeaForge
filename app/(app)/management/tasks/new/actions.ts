'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase-admin'
import { buildTaskAssignmentFields, normalizeTaskAssignmentType } from '@/lib/task-assignment'
import { getAccessContext } from '@/lib/access'
import { syncUserWorkspaceAccess } from '@/lib/invitations'
import { getActiveWorkspaceId } from '@/lib/workspaces'
import { getVisibleWorkspaceMembers, getVisibleWorkspaceTeams } from '@/lib/workspace-team-access'
import { insertTaskWithSchemaFallback } from '@/lib/supabase-schema'
import { getReturnToPath } from '@/lib/return-to'
import { guardSubmission } from '@/lib/submission-guard'

export async function addTask(formData: FormData) {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login?message=Must be logged in')
  }

  const admin = createAdminClient()
  await admin.from('profiles').upsert({
    id: user.id,
    full_name:
      user.user_metadata?.full_name ||
      user.user_metadata?.name ||
      user.email?.split('@')[0] ||
      'IdeaForge User',
  }, { onConflict: 'id' })

  await syncUserWorkspaceAccess(admin as any, user)
  const access = await getAccessContext(supabase, user)

  if (!access.canAssignTasks) {
    redirect('/management/tasks?error=forbidden')
  }

  const workspaceId = await getActiveWorkspaceId(supabase, user.id)
  if (!workspaceId) {
    redirect('/management/tasks?error=no-workspace')
  }

  const assignmentType = normalizeTaskAssignmentType(formData.get('assignmentType') as string)
  const assignedStaffId = String(formData.get('assignedStaffId') || '').trim()
  const assignedTeamId = String(formData.get('assignedTeamId') || '').trim()
  const returnTo = formData.get('returnTo') as string | null
  const errorReturnTo = getReturnToPath(returnTo, '')
  const returnToQuery = errorReturnTo ? `&returnTo=${encodeURIComponent(errorReturnTo)}` : ''

  const [{ data: workspaceMembers }, { data: teams }, { data: teamMemberships }] = await Promise.all([
    admin
      .from('workspace_members')
      .select('user_id,role,status')
      .eq('workspace_id', workspaceId)
      .eq('status', 'active'),
    admin
      .from('teams')
      .select('id,name,workspace_id')
      .eq('workspace_id', workspaceId),
    admin
      .from('team_members')
      .select('team_id,user_id,role'),
  ])

  const visibleMembers = getVisibleWorkspaceMembers({
    members: workspaceMembers || [],
    teamMemberships: teamMemberships || [],
    access,
    userId: user.id,
  })
  const visibleTeams = getVisibleWorkspaceTeams(teams || [], access)

  if (
    (assignmentType === 'individual' || assignmentType === 'team_member') &&
    assignedStaffId &&
    !visibleMembers.some((member) => member.user_id === assignedStaffId)
  ) {
    redirect(`/management/tasks/new?error=invalid-assignee${returnToQuery}`)
  }

  if (
    (assignmentType === 'team' || assignmentType === 'team_member') &&
    assignedTeamId &&
    !visibleTeams.some((team) => team.id === assignedTeamId)
  ) {
    redirect(`/management/tasks/new?error=invalid-team${returnToQuery}`)
  }

  if (assignmentType === 'team_member' && assignedTeamId && assignedStaffId) {
    const isInTeam = (teamMemberships || []).some(
      (membership) => membership.team_id === assignedTeamId && membership.user_id === assignedStaffId
    )
    if (!isInTeam) {
      redirect(`/management/tasks/new?error=member-not-in-team${returnToQuery}`)
    }
  }

  const assignmentFields = buildTaskAssignmentFields({
    assignmentType,
    assignedStaffId,
    assignedTeamId,
  })

  const newTask = {
    user_id: user.id,
    workspace_id: workspaceId,
    team_id: assignedTeamId || null,
    title: (formData.get('title') as string).trim(),
    description: ((formData.get('description') as string) || '').trim() || null,
    status: (formData.get('status') as string) || 'todo',
    priority: (formData.get('priority') as string) || 'medium',
    due_date: formData.get('dueDate') ? new Date(formData.get('dueDate') as string).toISOString() : null,
    ...assignmentFields,
  }

  const guard = guardSubmission({
    actorId: user.id,
    scope: 'task-create',
    fingerprint: `${newTask.title}|${newTask.description || ''}|${newTask.due_date || ''}`,
    rateLimit: { windowMs: 10 * 60 * 1000, max: 12 },
    duplicateLimit: { windowMs: 24 * 60 * 60 * 1000, max: 2 },
  })

  if (!guard.ok) {
    redirect(`/management/tasks/new?error=${guard.code}${returnToQuery}`)
  }

  const { error } = await insertTaskWithSchemaFallback(admin, newTask)

  if (error) {
    console.error('Insert error', error)
    redirect(`/management/tasks/new?error=Fail${returnToQuery}`)
  }

  revalidatePath('/management/tasks')
  revalidatePath('/dashboard')
  redirect(getReturnToPath(returnTo, '/management/tasks'))
}
