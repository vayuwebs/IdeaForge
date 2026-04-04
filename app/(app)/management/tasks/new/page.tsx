import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase-admin'
import TaskAssignmentFields from '@/components/tasks/TaskAssignmentFields'
import SubmitButton from '@/components/ui/submit-button'
import { addTask } from './actions'
import { getAccessContext } from '@/lib/access'
import { syncUserWorkspaceAccess } from '@/lib/invitations'
import { getActiveWorkspaceId } from '@/lib/workspaces'
import { getVisibleWorkspaceMembers, getVisibleWorkspaceTeams } from '@/lib/workspace-team-access'
import { getReturnToPath } from '@/lib/return-to'

export default async function NewTaskPage({
  searchParams,
}: {
  searchParams?: { error?: string; returnTo?: string }
}) {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login?message=Must be logged in')
  }

  const admin = createAdminClient()
  await syncUserWorkspaceAccess(admin as any, user)
  const access = await getAccessContext(supabase, user)

  if (!access.canAssignTasks) {
    redirect('/management/tasks?error=forbidden')
  }

  const workspaceId = await getActiveWorkspaceId(supabase, user.id)

  const [{ data: workspaceMembers }, { data: profiles }, { data: teams }, { data: teamMemberships }] = await Promise.all([
    workspaceId
      ? supabase
          .from('workspace_members')
          .select('user_id,role,status')
          .eq('workspace_id', workspaceId)
          .eq('status', 'active')
      : Promise.resolve({ data: [] as any[] }),
    supabase
      .from('profiles')
      .select('id,full_name,role')
      .order('full_name', { ascending: true }),
    workspaceId
      ? supabase
          .from('teams')
          .select('id,name,slug')
          .eq('workspace_id', workspaceId)
          .order('name', { ascending: true })
      : Promise.resolve({ data: [] as any[] }),
    workspaceId
      ? supabase
          .from('team_members')
          .select('team_id,user_id,role')
      : Promise.resolve({ data: [] as any[] }),
  ])

  const profileMap = new Map((profiles || []).map((profile) => [profile.id, profile]))
  const visibleMembers = getVisibleWorkspaceMembers({
    members: workspaceMembers || [],
    teamMemberships: teamMemberships || [],
    access,
    userId: user.id,
  }).map((member) => ({
    id: member.user_id,
    full_name: profileMap.get(member.user_id)?.full_name || 'Unnamed member',
    role: member.role || profileMap.get(member.user_id)?.role || 'member',
  }))

  const visibleTeams = getVisibleWorkspaceTeams(teams || [], access).map((team) => ({
    id: team.id,
    name: team.name || 'Untitled team',
    department: null,
  }))

  const visibleTeamMemberships = (teamMemberships || [])
    .filter((membership) => visibleTeams.some((team) => team.id === membership.team_id))
    .map((membership) => ({
      team_id: membership.team_id,
      staff_id: membership.user_id,
    }))
  const returnTo = getReturnToPath(searchParams?.returnTo, '/management/tasks')

  return (
    <div className="mx-auto min-h-screen max-w-2xl bg-background p-8">
      <header className="mb-8">
        <h1 className="text-4xl font-semibold tracking-tight text-[#2a3439]">Add New Task</h1>
        <p className="mt-2 max-w-xl text-base font-medium text-[#566166]">
          Create a workspace-scoped task with clear ownership, priority, and timing so execution stays aligned with your role and team structure.
        </p>
      </header>

      {searchParams?.error && (
        <div className="mb-4 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {searchParams.error === 'duplicate-limit'
            ? 'Very similar tasks can only be created twice in a day. Please adjust the task details.'
            : searchParams.error === 'rate-limit'
              ? 'Too many task submissions in a short time. Please wait a little and try again.'
              : 'Failed to create task.'}
        </div>
      )}

      <form action={addTask} className="space-y-5 rounded-[1.5rem] bg-white p-8 shadow-sm ring-1 ring-[rgba(169,180,185,0.12)]">
        <input type="hidden" name="returnTo" value={returnTo} />
        <div className="rounded-2xl bg-[#f7f4ee] p-4 text-sm leading-7 text-[#566166] ring-1 ring-[rgba(169,180,185,0.1)]">
          Managers can assign only within the teams they manage. Owners and admins can assign across the workspace.
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-[#2a3439]" htmlFor="title">Title</label>
          <input required name="title" type="text" className="w-full rounded-2xl bg-[#f0f4f7] px-4 py-3 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15" placeholder="Implement new feature" />
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-[#2a3439]" htmlFor="description">Description</label>
          <textarea name="description" rows={3} className="w-full rounded-2xl bg-[#f0f4f7] px-4 py-3 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15" placeholder="Task details here..." />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="mb-2 block text-sm font-medium text-[#2a3439]" htmlFor="status">Status</label>
            <select name="status" className="w-full rounded-2xl bg-[#f0f4f7] px-4 py-3 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15">
              <option value="todo">To Do</option>
              <option value="in_progress">In Progress</option>
              <option value="review">In Review</option>
              <option value="done">Done</option>
            </select>
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium text-[#2a3439]" htmlFor="priority">Priority</label>
            <select name="priority" className="w-full rounded-2xl bg-[#f0f4f7] px-4 py-3 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15">
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium text-[#2a3439]" htmlFor="dueDate">Due Date</label>
            <input name="dueDate" type="date" className="w-full rounded-2xl bg-[#f0f4f7] px-4 py-3 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15" />
          </div>
        </div>

        <TaskAssignmentFields
          staff={visibleMembers}
          teams={visibleTeams}
          teamMemberships={visibleTeamMemberships}
        />

        <div className="flex justify-end gap-3 pt-4">
          <Link href={returnTo} className="rounded-xl px-4 py-2.5 text-sm font-medium text-[#566166] transition-colors hover:bg-[#f0f4f7]">
            Cancel
          </Link>
          <SubmitButton
            label="Save Task"
            pendingLabel="Saving Task..."
            className="inline-flex items-center gap-2 rounded-xl bg-[#455f87] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#39537a] disabled:cursor-not-allowed disabled:opacity-60"
          />
        </div>
      </form>
    </div>
  )
}
