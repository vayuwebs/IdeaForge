"use client";

import { useMemo, useState } from 'react';
import {
  Briefcase,
  Building2,
  Crown,
  Mail,
  Search,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react';

type StaffRecord = {
  id: string;
  full_name: string | null;
  email: string | null;
  role: string | null;
  department: string | null;
  avatar_color: string | null;
  created_at?: string | null;
};

type TeamRecord = {
  id: string;
  name: string | null;
  department: string | null;
  manager_staff_id: string | null;
  created_at?: string | null;
};

type TeamMembershipRecord = {
  id: string;
  team_id: string;
  staff_id: string;
  is_manager?: boolean | null;
};

function normalizeValue(value: string | null | undefined) {
  return (value || '').trim();
}

function getInitials(name: string | null | undefined) {
  const cleaned = normalizeValue(name);
  if (!cleaned) return 'ST';

  return cleaned
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');
}

function getDepartmentLabel(member: StaffRecord) {
  return normalizeValue(member.department) || 'General';
}

function getRoleLabel(member: StaffRecord) {
  return normalizeValue(member.role) || 'Team Member';
}

function buildInsights(params: {
  staff: StaffRecord[];
  teams: TeamRecord[];
  membershipsByStaffId: Map<string, TeamMembershipRecord[]>;
}) {
  const { staff, teams, membershipsByStaffId } = params;

  if (staff.length === 0) {
    return [];
  }

  const departmentCounts = new Map<string, number>();

  for (const member of staff) {
    const department = getDepartmentLabel(member);
    departmentCounts.set(department, (departmentCounts.get(department) || 0) + 1);
  }

  const topDepartment = Array.from(departmentCounts.entries()).sort((a, b) => b[1] - a[1])[0];
  const independentCount = staff.filter((member) => !membershipsByStaffId.get(member.id)?.length).length;
  const managedTeams = teams.filter((team) => team.manager_staff_id).length;

  const insights = [
    topDepartment
      ? `${topDepartment[0]} is the largest staff area with ${topDepartment[1]} member${topDepartment[1] === 1 ? '' : 's'}.`
      : null,
    teams.length > 0
      ? `${teams.length} team${teams.length === 1 ? '' : 's'} are now available for structured task ownership.`
      : `No teams have been created yet, so everyone is still operating as individual staff.`,
    independentCount > 0
      ? `${independentCount} staff member${independentCount === 1 ? '' : 's'} currently operate independently outside a team.`
      : `Every staff member is currently attached to at least one team.`,
    managedTeams === teams.length && teams.length > 0
      ? `Each team has a visible manager, which keeps delegation clearer.`
      : `Some teams may still need a clearer manager assignment.`,
  ];

  return insights.filter(Boolean) as string[];
}

export default function StaffDirectoryClient({
  staff,
  teams,
  teamMemberships,
}: {
  staff: StaffRecord[];
  teams: TeamRecord[];
  teamMemberships: TeamMembershipRecord[];
}) {
  const [query, setQuery] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('All Departments');
  const [roleFilter, setRoleFilter] = useState('All Roles');

  const staffById = useMemo(
    () => Object.fromEntries(staff.map((member) => [member.id, member])),
    [staff]
  );

  const teamsById = useMemo(
    () => Object.fromEntries(teams.map((team) => [team.id, team])),
    [teams]
  );

  const membershipsByStaffId = useMemo(() => {
    const map = new Map<string, TeamMembershipRecord[]>();
    for (const membership of teamMemberships) {
      const existing = map.get(membership.staff_id) || [];
      existing.push(membership);
      map.set(membership.staff_id, existing);
    }
    return map;
  }, [teamMemberships]);

  const membershipsByTeamId = useMemo(() => {
    const map = new Map<string, TeamMembershipRecord[]>();
    for (const membership of teamMemberships) {
      const existing = map.get(membership.team_id) || [];
      existing.push(membership);
      map.set(membership.team_id, existing);
    }
    return map;
  }, [teamMemberships]);

  const departments = useMemo(() => {
    return [
      'All Departments',
      ...Array.from(
        new Set(staff.map((member) => getDepartmentLabel(member)).sort((a, b) => a.localeCompare(b)))
      ),
    ];
  }, [staff]);

  const roles = useMemo(() => {
    return [
      'All Roles',
      ...Array.from(
        new Set(staff.map((member) => getRoleLabel(member)).sort((a, b) => a.localeCompare(b)))
      ),
    ];
  }, [staff]);

  const filteredStaff = useMemo(() => {
    const lowerQuery = query.trim().toLowerCase();

    return staff.filter((member) => {
      const teamNames = (membershipsByStaffId.get(member.id) || [])
        .map((membership) => normalizeValue(teamsById[membership.team_id]?.name))
        .join(' ')
        .toLowerCase();

      const matchesQuery =
        !lowerQuery ||
        [member.full_name, member.email, member.role, member.department]
          .some((value) => normalizeValue(value).toLowerCase().includes(lowerQuery)) ||
        teamNames.includes(lowerQuery);

      const matchesDepartment =
        departmentFilter === 'All Departments' || getDepartmentLabel(member) === departmentFilter;

      const matchesRole =
        roleFilter === 'All Roles' || getRoleLabel(member) === roleFilter;

      return matchesQuery && matchesDepartment && matchesRole;
    });
  }, [departmentFilter, membershipsByStaffId, query, roleFilter, staff, teamsById]);

  const summary = useMemo(() => {
    const departmentsCount = new Set(staff.map((member) => getDepartmentLabel(member))).size;
    const leadershipCount = staff.filter((member) =>
      /lead|head|manager|director|chief|founder/i.test(getRoleLabel(member))
    ).length;
    const contactCoverage = staff.filter((member) => normalizeValue(member.email)).length;
    const independentCount = staff.filter((member) => !membershipsByStaffId.get(member.id)?.length).length;

    return {
      totalMembers: staff.length,
      departmentsCount,
      leadershipCount,
      contactCoverage,
      teamCount: teams.length,
      independentCount,
    };
  }, [membershipsByStaffId, staff, teams.length]);

  const insights = useMemo(
    () => buildInsights({ staff, teams, membershipsByStaffId }),
    [membershipsByStaffId, staff, teams]
  );

  if (staff.length === 0) {
    return (
      <div className="rounded-2xl bg-white p-12 text-center shadow-sm ring-1 ring-[rgba(169,180,185,0.12)]">
        <UserPlus className="mx-auto mb-4 h-12 w-12 text-slate-300" />
        <h2 className="text-lg font-bold text-navy">No staff members yet</h2>
        <p className="mb-6 text-sm text-slate-500">Get started by adding your first team member.</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5">
        <div className="rounded-[1.5rem] bg-white p-5 shadow-sm ring-1 ring-[rgba(169,180,185,0.12)]">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">Team Size</p>
              <p className="mt-2 text-3xl font-semibold tracking-[-0.05em] text-[#2a3439]">{summary.totalMembers}</p>
            </div>
            <div className="rounded-2xl bg-[#edf2f7] p-3 text-[#455f87]">
              <Users className="h-5 w-5" />
            </div>
          </div>
        </div>

        <div className="rounded-[1.5rem] bg-white p-5 shadow-sm ring-1 ring-[rgba(169,180,185,0.12)]">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">Teams</p>
              <p className="mt-2 text-3xl font-semibold tracking-[-0.05em] text-[#2a3439]">{summary.teamCount}</p>
            </div>
            <div className="rounded-2xl bg-[#edf2f7] p-3 text-[#455f87]">
              <Building2 className="h-5 w-5" />
            </div>
          </div>
        </div>

        <div className="rounded-[1.5rem] bg-white p-5 shadow-sm ring-1 ring-[rgba(169,180,185,0.12)]">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">Independent Staff</p>
              <p className="mt-2 text-3xl font-semibold tracking-[-0.05em] text-[#2a3439]">{summary.independentCount}</p>
            </div>
            <div className="rounded-2xl bg-[#edf2f7] p-3 text-[#455f87]">
              <Briefcase className="h-5 w-5" />
            </div>
          </div>
        </div>

        <div className="rounded-[1.5rem] bg-white p-5 shadow-sm ring-1 ring-[rgba(169,180,185,0.12)]">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">Leadership Roles</p>
              <p className="mt-2 text-3xl font-semibold tracking-[-0.05em] text-[#2a3439]">{summary.leadershipCount}</p>
            </div>
            <div className="rounded-2xl bg-[#edf2f7] p-3 text-[#455f87]">
              <ShieldCheck className="h-5 w-5" />
            </div>
          </div>
        </div>

        <div className="rounded-[1.5rem] bg-white p-5 shadow-sm ring-1 ring-[rgba(169,180,185,0.12)]">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">Contact Coverage</p>
              <p className="mt-2 text-3xl font-semibold tracking-[-0.05em] text-[#2a3439]">
                {staff.length === 0 ? '0%' : `${Math.round((summary.contactCoverage / staff.length) * 100)}%`}
              </p>
            </div>
            <div className="rounded-2xl bg-[#edf2f7] p-3 text-[#455f87]">
              <Mail className="h-5 w-5" />
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.3fr_0.7fr]">
        <div className="space-y-6">
          <div className="rounded-[1.75rem] bg-white p-5 shadow-sm ring-1 ring-[rgba(169,180,185,0.12)]">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search by name, role, email, department, or team..."
                  className="w-full rounded-full bg-[#f0f4f7] py-2.5 pl-10 pr-4 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15"
                />
              </div>
              <div className="flex flex-col gap-3 sm:flex-row">
                <select
                  value={departmentFilter}
                  onChange={(event) => setDepartmentFilter(event.target.value)}
                  className="rounded-xl bg-[#f0f4f7] px-4 py-2.5 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15"
                >
                  {departments.map((department) => (
                    <option key={department} value={department}>
                      {department}
                    </option>
                  ))}
                </select>
                <select
                  value={roleFilter}
                  onChange={(event) => setRoleFilter(event.target.value)}
                  className="rounded-xl bg-[#f0f4f7] px-4 py-2.5 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15"
                >
                  {roles.map((role) => (
                    <option key={role} value={role}>
                      {role}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filteredStaff.map((member) => {
                const memberships = membershipsByStaffId.get(member.id) || [];
                const teamLabels = memberships
                  .map((membership) => teamsById[membership.team_id]?.name)
                  .filter(Boolean) as string[];
                const managesTeam = teams.some((team) => team.manager_staff_id === member.id);

                return (
                  <div key={member.id} className="group rounded-2xl bg-[#fbfaf7] p-6 shadow-sm ring-1 ring-[rgba(169,180,185,0.1)] transition-all hover:-translate-y-0.5 hover:shadow-md">
                    <div className="mb-4 flex items-start justify-between">
                      <div className={`flex h-12 w-12 items-center justify-center rounded-xl text-lg font-bold ${member.avatar_color || 'bg-slate-100 text-slate-700'}`}>
                        {getInitials(member.full_name)}
                      </div>
                      <div className="flex flex-wrap justify-end gap-2">
                        {managesTeam && (
                          <span className="rounded-md bg-amber-50 px-2 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-amber-600">
                            Manager
                          </span>
                        )}
                        <span className="rounded-md bg-green-50 px-2 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-green-600">
                          {teamLabels.length > 0 ? 'In Team' : 'Independent'}
                        </span>
                      </div>
                    </div>
                    <h3 className="text-lg font-semibold tracking-[-0.03em] text-[#2a3439]">{member.full_name || 'Unnamed member'}</h3>
                    <p className="mt-1 text-sm font-medium text-[#566166]">{getRoleLabel(member)}</p>
                    <div className="mt-4 space-y-2 text-xs text-slate-500">
                      <div className="flex items-center gap-2">
                        <Briefcase className="h-3.5 w-3.5 text-slate-400" />
                        {getDepartmentLabel(member)}
                      </div>
                      <div className="flex items-center gap-2">
                        <Mail className="h-3.5 w-3.5 text-slate-400" />
                        {member.email || 'No email on file'}
                      </div>
                      <div className="flex items-center gap-2">
                        <Users className="h-3.5 w-3.5 text-slate-400" />
                        {teamLabels.length > 0 ? teamLabels.join(', ') : 'Works independently'}
                      </div>
                    </div>
                    <div className="mt-5 flex items-center gap-2">
                      {member.email ? (
                        <a
                          href={`mailto:${member.email}`}
                          className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-[#455f87] ring-1 ring-[rgba(169,180,185,0.15)] transition-colors hover:bg-[#f0f4f7]"
                        >
                          <Mail className="h-3.5 w-3.5" />
                          Email
                        </a>
                      ) : (
                        <button
                          type="button"
                          disabled
                          className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-400"
                        >
                          <Mail className="h-3.5 w-3.5" />
                          No Email
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {filteredStaff.length === 0 && (
              <div className="mt-6 rounded-2xl bg-[#fbfaf7] p-8 text-center text-sm font-medium text-slate-500 ring-1 ring-[rgba(169,180,185,0.1)]">
                No staff members match your current search and filter combination.
              </div>
            )}
          </div>

          <div className="rounded-[1.75rem] bg-white p-5 shadow-sm ring-1 ring-[rgba(169,180,185,0.12)]">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">Teams</p>
              <span className="rounded-full bg-[#edf2f7] px-3 py-1 text-xs font-semibold text-[#455f87]">
                {teams.length} total
              </span>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
              {teams.map((team) => {
                const members = membershipsByTeamId.get(team.id) || [];
                const manager = team.manager_staff_id ? staffById[team.manager_staff_id] : null;

                return (
                  <div key={team.id} className="rounded-2xl bg-[#fbfaf7] p-5 ring-1 ring-[rgba(169,180,185,0.1)]">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h3 className="text-base font-semibold text-[#2a3439]">{team.name || 'Untitled team'}</h3>
                        <p className="mt-1 text-sm text-[#566166]">{team.department || 'General'}</p>
                      </div>
                      <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#455f87] ring-1 ring-[rgba(169,180,185,0.12)]">
                        {members.length} member{members.length === 1 ? '' : 's'}
                      </span>
                    </div>

                    <div className="mt-4 space-y-2 text-sm text-[#566166]">
                      <div className="flex items-center gap-2">
                        <Crown className="h-4 w-4 text-amber-500" />
                        Manager: {manager?.full_name || 'Not assigned'}
                      </div>
                      <div className="flex items-center gap-2">
                        <Users className="h-4 w-4 text-slate-400" />
                        {(members
                          .map((membership) => staffById[membership.staff_id]?.full_name)
                          .filter(Boolean)
                          .slice(0, 4) as string[]).join(', ') || 'No members yet'}
                      </div>
                    </div>
                  </div>
                );
              })}

              {teams.length === 0 && (
                <div className="rounded-2xl bg-[#fbfaf7] p-6 text-sm leading-7 text-slate-500 ring-1 ring-[rgba(169,180,185,0.1)]">
                  Teams have not been created yet. Add a team to assign tasks at the group level and identify a manager for that unit.
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="rounded-[1.75rem] bg-white p-5 shadow-sm ring-1 ring-[rgba(169,180,185,0.12)]">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">Team Insights</p>
          <div className="mt-5 space-y-4">
            {insights.map((insight, index) => (
              <div key={index} className="rounded-2xl bg-[#fbfaf7] p-4 text-sm leading-7 text-[#566166] ring-1 ring-[rgba(169,180,185,0.1)]">
                {insight}
              </div>
            ))}
          </div>

          <div className="mt-6 rounded-2xl bg-[#edf2f7] p-4">
            <p className="text-sm font-semibold text-[#2a3439]">Directory Coverage</p>
            <div className="mt-4 space-y-3 text-sm text-[#566166]">
              <div className="flex items-center justify-between">
                <span>Members with email</span>
                <span className="font-semibold text-[#2a3439]">{summary.contactCoverage}/{summary.totalMembers}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Teams created</span>
                <span className="font-semibold text-[#2a3439]">{summary.teamCount}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Independent staff</span>
                <span className="font-semibold text-[#2a3439]">{summary.independentCount}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Leadership coverage</span>
                <span className="font-semibold text-[#2a3439]">{summary.leadershipCount}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
