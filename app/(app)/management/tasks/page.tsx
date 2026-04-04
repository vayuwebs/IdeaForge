import { Plus } from 'lucide-react';
import Link from 'next/link';
import TasksOverviewClient from '@/components/tasks/TasksOverviewClient';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase-admin';
import { getAccessContext } from '@/lib/access';
import { syncUserWorkspaceAccess } from '@/lib/invitations';
import { canDeleteTask, canUpdateTask, getVisibleTasks } from '@/lib/task-access';
import { withReturnTo } from '@/lib/return-to';

export default async function TasksPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return null;
  }

  const admin = createAdminClient();
  await syncUserWorkspaceAccess(admin as any, user);
  const access = await getAccessContext(supabase, user);
  const workspaceId = access.workspace?.id;

  const [{ data: tasksList }, { data: workspaceMembers }, { data: profiles }, { data: teamsList }] = await Promise.all([
    workspaceId
      ? supabase
          .from('tasks')
          .select('*')
          .eq('workspace_id', workspaceId)
          .order('created_at', { ascending: false })
      : Promise.resolve({ data: [] as any[] }),
    workspaceId
      ? supabase
          .from('workspace_members')
          .select('user_id,role,status')
          .eq('workspace_id', workspaceId)
          .eq('status', 'active')
      : Promise.resolve({ data: [] as any[] }),
    supabase.from('profiles').select('id,full_name').order('full_name', { ascending: true }),
    workspaceId
      ? supabase
          .from('teams')
          .select('id,name')
          .eq('workspace_id', workspaceId)
          .order('name', { ascending: true })
      : Promise.resolve({ data: [] as any[] }),
  ]);

  const profileMap = new Map((profiles || []).map((profile) => [profile.id, profile]));
  const staff = (workspaceMembers || []).map((member) => ({
    id: member.user_id,
    full_name: profileMap.get(member.user_id)?.full_name || 'Unnamed member',
  }));
  const teams = (teamsList || []).filter((team) => {
    if (access.role === 'owner' || access.role === 'admin') {
      return true;
    }

    if (access.role === 'manager') {
      return access.managedTeamIds.includes(team.id);
    }

    return access.teams.some((memberTeam) => memberTeam.id === team.id);
  });

  const tasks = getVisibleTasks(tasksList || [], access, user.id);
  const updatableTaskIds = tasks
    .filter((task) => canUpdateTask(task, access, user.id))
    .map((task) => task.id);
  const deletableTaskIds = tasks
    .filter((task) => canDeleteTask(task, access, user.id))
    .map((task) => task.id);

  return (
    <div className="flex min-h-screen min-w-0 flex-col overflow-x-hidden bg-background p-4 md:p-6 xl:p-8">
      <header className="mb-8 flex shrink-0 flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <h1 className="text-4xl font-semibold tracking-tight text-[#2a3439]">Project Tasks</h1>
          <p className="mt-2 max-w-2xl text-base font-medium text-[#566166]">
            {access.canAssignTasks
              ? 'Track execution across active initiatives with clearer urgency signals, workload visibility, and a calmer planning view.'
              : 'Track the work visible to your role, follow deadlines, and move your assigned execution forward.'}
          </p>
        </div>
        {access.canAssignTasks && (
          <Link href={withReturnTo('/management/tasks/new', '/management/tasks')} className="inline-flex w-full items-center justify-center gap-2 self-start rounded-xl bg-[#455f87] px-4 py-2.5 text-sm font-medium text-white shadow-[0_18px_36px_rgba(69,95,135,0.16)] transition-opacity hover:bg-[#39537a] sm:w-auto lg:self-auto">
            <Plus className="h-4 w-4" /> New Task
          </Link>
        )}
      </header>
      <TasksOverviewClient
        tasks={tasks}
        staff={staff}
        teams={teams}
        canCreateTasks={access.canAssignTasks}
        updatableTaskIds={updatableTaskIds}
        deletableTaskIds={deletableTaskIds}
      />
    </div>
  );
}
