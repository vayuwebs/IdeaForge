import { getActiveWorkspaceId } from '@/lib/workspaces';
import type { User } from '@supabase/supabase-js';

export const APP_ROLES = ['owner', 'admin', 'manager', 'member', 'viewer'] as const;

export type AppRole = (typeof APP_ROLES)[number];

export type AccessContext = {
  role: AppRole;
  legacyRole: 'admin' | 'user';
  workspace: {
    id: string | null;
    name: string;
    slug: string | null;
  } | null;
  teams: Array<{
    id: string;
    name: string;
    slug: string | null;
    role: AppRole;
  }>;
  managedTeamIds: string[];
  canAccessAdmin: boolean;
  canManageWorkspace: boolean;
  canManageTeams: boolean;
  canAssignTasks: boolean;
  canAccessFinance: boolean;
  isAuthenticated: boolean;
};

const ROLE_PRIORITY: Record<AppRole, number> = {
  viewer: 0,
  member: 1,
  manager: 2,
  admin: 3,
  owner: 4,
};

function isAppRole(value: string | null | undefined): value is AppRole {
  return !!value && APP_ROLES.includes(value as AppRole);
}

function normalizeLegacyRole(value: string | null | undefined): 'admin' | 'user' {
  return value === 'admin' ? 'admin' : 'user';
}

function normalizeRole(value: string | null | undefined, fallback: AppRole = 'member'): AppRole {
  if (!value) return fallback;
  if (value === 'user') return 'member';
  return isAppRole(value) ? value : fallback;
}

function getHighestRole(roles: Array<string | null | undefined>, fallback: AppRole): AppRole {
  const normalizedRoles = roles.map((role) => normalizeRole(role, fallback));
  return normalizedRoles.sort((a, b) => ROLE_PRIORITY[b] - ROLE_PRIORITY[a])[0] || fallback;
}

function emptyAccessContext(): AccessContext {
  return {
    role: 'viewer',
    legacyRole: 'user',
    workspace: null,
    teams: [],
    managedTeamIds: [],
    canAccessAdmin: false,
    canManageWorkspace: false,
    canManageTeams: false,
    canAssignTasks: false,
    canAccessFinance: false,
    isAuthenticated: false,
  };
}

function buildAccessContext(params: {
  role: AppRole;
  legacyRole: 'admin' | 'user';
  workspace: AccessContext['workspace'];
  teams: AccessContext['teams'];
}): AccessContext {
  const role = params.role;
  const managedTeamIds = params.teams
    .filter((team) => team.role === 'manager' || role === 'owner' || role === 'admin')
    .map((team) => team.id);

  return {
    role,
    legacyRole: params.legacyRole,
    workspace: params.workspace,
    teams: params.teams,
    managedTeamIds,
    canAccessAdmin: role === 'owner' || role === 'admin',
    canManageWorkspace: role === 'owner' || role === 'admin',
    canManageTeams: role === 'owner' || role === 'admin' || role === 'manager',
    canAssignTasks: role === 'owner' || role === 'admin' || role === 'manager' || role === 'member',
    canAccessFinance: role === 'owner' || role === 'admin',
    isAuthenticated: true,
  };
}

export function getDefaultRouteForRole(role: AppRole) {
  switch (role) {
    case 'owner':
    case 'admin':
    case 'manager':
    case 'member':
    case 'viewer':
    default:
      return '/dashboard';
  }
}

export async function getAccessContext(
  supabase: any,
  user: User | null | undefined
): Promise<AccessContext> {
  if (!user) {
    return emptyAccessContext();
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role, business_name')
    .eq('id', user.id)
    .maybeSingle();

  const legacyRole = normalizeLegacyRole(profile?.role);
  const fallbackRole = normalizeRole(profile?.role, legacyRole === 'admin' ? 'admin' : 'member');

  try {
    const { data: memberships, error: membershipError } = await supabase
      .from('workspace_members')
      .select('workspace_id, role')
      .eq('user_id', user.id)
      .eq('status', 'active');

    if (membershipError) {
      throw membershipError;
    }

    if (!memberships || memberships.length === 0) {
      return buildAccessContext({
        role: fallbackRole,
        legacyRole,
        workspace: profile?.business_name
          ? { id: null, name: profile.business_name, slug: null }
          : null,
        teams: [],
      });
    }

    const activeWorkspaceId = await getActiveWorkspaceId(supabase, user.id);
    const primaryMembership =
      memberships.find((membership: any) => membership.workspace_id === activeWorkspaceId) || memberships[0];

    const { data: workspace } = await supabase
      .from('workspaces')
      .select('id, name, slug')
      .eq('id', primaryMembership.workspace_id)
      .maybeSingle();

    const { data: teamMemberships, error: teamMembershipError } = await supabase
      .from('team_members')
      .select('team_id, role')
      .eq('user_id', user.id);

    if (teamMembershipError) {
      throw teamMembershipError;
    }

    const teamIds = (teamMemberships || []).map((item: any) => item.team_id).filter(Boolean);
    const teamsById = new Map<string, { id: string; name: string; slug: string | null }>();

    if (teamIds.length > 0) {
      const { data: teams, error: teamsError } = await supabase
        .from('teams')
        .select('id, name, slug')
        .in('id', teamIds);

      if (teamsError) {
        throw teamsError;
      }

      for (const team of teams || []) {
        teamsById.set(team.id, team);
      }
    }

    const normalizedTeams = (teamMemberships || [])
      .map((membership: any) => {
        const team = teamsById.get(membership.team_id);
        if (!team) return null;

        return {
          id: team.id,
          name: team.name,
          slug: team.slug,
          role: normalizeRole(membership.role, 'member'),
        };
      })
      .filter(Boolean) as AccessContext['teams'];

    const effectiveRole = getHighestRole(
      [primaryMembership.role, ...normalizedTeams.map((team) => team.role)],
      fallbackRole
    );

    return buildAccessContext({
      role: effectiveRole,
      legacyRole,
      workspace: workspace
        ? {
            id: workspace.id,
            name: workspace.name,
            slug: workspace.slug,
          }
        : profile?.business_name
          ? { id: null, name: profile.business_name, slug: null }
          : null,
      teams: normalizedTeams,
    });
  } catch {
    return buildAccessContext({
      role: fallbackRole,
      legacyRole,
      workspace: profile?.business_name
        ? { id: null, name: profile.business_name, slug: null }
        : null,
      teams: [],
    });
  }
}
