export const TASK_ASSIGNMENT_TYPES = [
  'unassigned',
  'individual',
  'team',
  'team_member',
] as const;

export type TaskAssignmentType = (typeof TASK_ASSIGNMENT_TYPES)[number];

export type TaskAssignmentRecord = {
  assignment_type?: string | null;
  assigned_to?: string | null;
  assigned_team_id?: string | null;
};

export function normalizeTaskAssignmentType(
  value: string | null | undefined
): TaskAssignmentType {
  const normalized = (value || '').trim().toLowerCase().replace(/[\s-]+/g, '_');

  if (normalized === 'individual') return 'individual';
  if (normalized === 'team') return 'team';
  if (normalized === 'team_member') return 'team_member';
  return 'unassigned';
}

export function buildTaskAssignmentFields(options: {
  assignmentType?: string | null | undefined;
  assignedStaffId?: string | null | undefined;
  assignedTeamId?: string | null | undefined;
}) {
  const assignmentType = normalizeTaskAssignmentType(options.assignmentType);
  const assignedStaffId = (options.assignedStaffId || '').trim() || null;
  const assignedTeamId = (options.assignedTeamId || '').trim() || null;

  if (assignmentType === 'individual') {
    if (!assignedStaffId) {
      return {
        assignment_type: 'unassigned',
        assigned_to: null,
        assigned_team_id: null,
      };
    }

    return {
      assignment_type: 'individual',
      assigned_to: assignedStaffId,
      assigned_team_id: null,
    };
  }

  if (assignmentType === 'team') {
    if (!assignedTeamId) {
      return {
        assignment_type: 'unassigned',
        assigned_to: null,
        assigned_team_id: null,
      };
    }

    return {
      assignment_type: 'team',
      assigned_to: null,
      assigned_team_id: assignedTeamId,
    };
  }

  if (assignmentType === 'team_member') {
    if (!assignedTeamId || !assignedStaffId) {
      return {
        assignment_type: 'unassigned',
        assigned_to: null,
        assigned_team_id: null,
      };
    }

    return {
      assignment_type: 'team_member',
      assigned_to: assignedStaffId,
      assigned_team_id: assignedTeamId,
    };
  }

  return {
    assignment_type: 'unassigned',
    assigned_to: null,
    assigned_team_id: null,
  };
}

export function getTaskAssignmentLabel(
  task: TaskAssignmentRecord,
  lookups: {
    staffNamesById: Record<string, string>;
    teamNamesById: Record<string, string>;
  }
) {
  const assignmentType = normalizeTaskAssignmentType(task.assignment_type);
  const staffName = task.assigned_to ? lookups.staffNamesById[task.assigned_to] : null;
  const teamName = task.assigned_team_id
    ? lookups.teamNamesById[task.assigned_team_id]
    : null;

  if (assignmentType === 'team_member' && staffName && teamName) {
    return `${staffName} · ${teamName}`;
  }

  if (assignmentType === 'individual' && staffName) {
    return staffName;
  }

  if (assignmentType === 'team' && teamName) {
    return teamName;
  }

  if (staffName) {
    return staffName;
  }

  if (teamName) {
    return teamName;
  }

  return 'Unassigned';
}

export function getTaskAssignmentScopeLabel(task: TaskAssignmentRecord) {
  const assignmentType = normalizeTaskAssignmentType(task.assignment_type);

  if (assignmentType === 'team_member') return 'Team Member';
  if (assignmentType === 'individual') return 'Individual';
  if (assignmentType === 'team') return 'Team';
  return 'Unassigned';
}
