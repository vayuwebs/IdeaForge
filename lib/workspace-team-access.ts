import type { AccessContext } from '@/lib/access';

type TeamRecord = {
  id: string;
  name?: string | null;
  workspace_id?: string | null;
};

type WorkspaceMemberRecord = {
  user_id: string;
  role?: string | null;
  status?: string | null;
};

type TeamMembershipRecord = {
  team_id: string;
  user_id: string;
  role?: string | null;
};

export function getVisibleWorkspaceTeams(
  teams: TeamRecord[],
  access: AccessContext
) {
  if (access.role === 'owner' || access.role === 'admin') {
    return teams;
  }

  if (access.role === 'manager') {
    return teams.filter((team) => access.managedTeamIds.includes(team.id));
  }

  const memberTeamIds = new Set(access.teams.map((team) => team.id));
  return teams.filter((team) => memberTeamIds.has(team.id));
}

export function getVisibleWorkspaceMembers(params: {
  members: WorkspaceMemberRecord[];
  teamMemberships: TeamMembershipRecord[];
  access: AccessContext;
  userId: string;
}) {
  const { members, teamMemberships, access, userId } = params;

  if (access.role === 'owner' || access.role === 'admin') {
    return members;
  }

  if (access.role === 'manager') {
    const allowedUserIds = new Set<string>();
    for (const membership of teamMemberships) {
      if (access.managedTeamIds.includes(membership.team_id)) {
        allowedUserIds.add(membership.user_id);
      }
    }
    return members.filter((member) => allowedUserIds.has(member.user_id));
  }

  const memberTeamIds = new Set(access.teams.map((team) => team.id));
  const allowedUserIds = new Set<string>();
  allowedUserIds.add(userId);
  for (const membership of teamMemberships) {
    if (memberTeamIds.has(membership.team_id)) {
      allowedUserIds.add(membership.user_id);
    }
  }
  return members.filter((member) => allowedUserIds.has(member.user_id));
}

export function canAssignWithinTeam(
  access: AccessContext,
  teamId: string | null | undefined
) {
  if (!teamId) return false;
  if (access.role === 'owner' || access.role === 'admin') return true;
  if (access.role === 'manager') return access.managedTeamIds.includes(teamId);
  return access.teams.some((team) => team.id === teamId);
}
