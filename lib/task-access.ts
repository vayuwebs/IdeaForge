import type { AccessContext } from '@/lib/access';

export type ScopedTaskRecord = {
  id: string;
  user_id?: string | null;
  workspace_id?: string | null;
  team_id?: string | null;
  assigned_to?: string | null;
  assigned_team_id?: string | null;
};

function getRelevantTeamIds(access: AccessContext) {
  if (access.role === 'owner' || access.role === 'admin') {
    return new Set(access.teams.map((team) => team.id));
  }

  if (access.role === 'manager') {
    return new Set(access.managedTeamIds);
  }

  return new Set(access.teams.map((team) => team.id));
}

function taskTouchesTeams(task: ScopedTaskRecord, teamIds: Set<string>) {
  if (task.team_id && teamIds.has(task.team_id)) return true;
  if (task.assigned_team_id && teamIds.has(task.assigned_team_id)) return true;
  return false;
}

export function canViewTask(task: ScopedTaskRecord, access: AccessContext, userId: string) {
  if (access.role === 'owner' || access.role === 'admin') {
    return true;
  }

  if (task.user_id === userId || task.assigned_to === userId) {
    return true;
  }

  const relevantTeamIds = getRelevantTeamIds(access);
  return taskTouchesTeams(task, relevantTeamIds);
}

export function canUpdateTask(task: ScopedTaskRecord, access: AccessContext, userId: string) {
  if (access.role === 'owner' || access.role === 'admin') {
    return true;
  }

  if (access.role === 'manager') {
    if (task.user_id === userId || task.assigned_to === userId) {
      return true;
    }

    return taskTouchesTeams(task, new Set(access.managedTeamIds));
  }

  if (access.role === 'member') {
    if (task.user_id === userId || task.assigned_to === userId) {
      return true;
    }
    return taskTouchesTeams(task, new Set(access.teams.map((team) => team.id)));
  }

  return false;
}

export function canDeleteTask(task: ScopedTaskRecord, access: AccessContext, userId: string) {
  if (access.role === 'owner' || access.role === 'admin') {
    return true;
  }

  if (access.role === 'manager') {
    if (task.user_id === userId) {
      return true;
    }

    return taskTouchesTeams(task, new Set(access.managedTeamIds));
  }

  if (access.role === 'member') {
    return task.user_id === userId;
  }

  return false;
}

export function getVisibleTasks<T extends ScopedTaskRecord>(tasks: T[], access: AccessContext, userId: string) {
  return tasks.filter((task) => canViewTask(task, access, userId));
}
