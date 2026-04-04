"use client";

import { useMemo, useState } from 'react';
import { normalizeTaskAssignmentType } from '@/lib/task-assignment';

type StaffRecord = {
  id: string;
  full_name: string | null;
  role: string | null;
};

type TeamRecord = {
  id: string;
  name: string | null;
  department: string | null;
};

type TeamMembershipRecord = {
  team_id: string;
  staff_id: string;
};

export default function TaskAssignmentFields({
  staff,
  teams,
  teamMemberships,
}: {
  staff: StaffRecord[];
  teams: TeamRecord[];
  teamMemberships: TeamMembershipRecord[];
}) {
  const [assignmentType, setAssignmentType] = useState('unassigned');
  const [selectedTeamId, setSelectedTeamId] = useState('');

  const staffById = useMemo(
    () => Object.fromEntries(staff.map((member) => [member.id, member])),
    [staff]
  );

  const teamMembers = useMemo(() => {
    if (!selectedTeamId) return [];

    return teamMemberships
      .filter((membership) => membership.team_id === selectedTeamId)
      .map((membership) => staffById[membership.staff_id])
      .filter(Boolean);
  }, [selectedTeamId, staffById, teamMemberships]);

  const normalizedType = normalizeTaskAssignmentType(assignmentType);

  return (
    <div className="space-y-4 rounded-2xl bg-[#f7f4ee] p-4 ring-1 ring-[rgba(169,180,185,0.1)]">
      <div>
        <label className="mb-2 block text-sm font-medium text-[#2a3439]" htmlFor="assignmentType">Assign Task To</label>
        <select
          name="assignmentType"
          value={assignmentType}
          onChange={(event) => setAssignmentType(event.target.value)}
          className="w-full rounded-2xl bg-white px-4 py-3 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15"
        >
          <option value="unassigned">Leave unassigned</option>
          <option value="individual">Independent staff member</option>
          <option value="team">Whole team</option>
          <option value="team_member">Specific member of a team</option>
        </select>
      </div>

      {(normalizedType === 'team' || normalizedType === 'team_member') && (
        <div>
          <label className="mb-2 block text-sm font-medium text-[#2a3439]" htmlFor="assignedTeamId">Team</label>
          <select
            name="assignedTeamId"
            value={selectedTeamId}
            onChange={(event) => setSelectedTeamId(event.target.value)}
            className="w-full rounded-2xl bg-white px-4 py-3 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15"
          >
            <option value="">Select a team</option>
            {teams.map((team) => (
              <option key={team.id} value={team.id}>
                {team.name}{team.department ? ` · ${team.department}` : ''}
              </option>
            ))}
          </select>
        </div>
      )}

      {normalizedType === 'individual' && (
        <div>
          <label className="mb-2 block text-sm font-medium text-[#2a3439]" htmlFor="assignedStaffId">Staff Member</label>
          <select
            name="assignedStaffId"
            defaultValue=""
            className="w-full rounded-2xl bg-white px-4 py-3 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15"
          >
            <option value="">Select a staff member</option>
            {staff.map((member) => (
              <option key={member.id} value={member.id}>
                {member.full_name}{member.role ? ` · ${member.role}` : ''}
              </option>
            ))}
          </select>
        </div>
      )}

      {normalizedType === 'team_member' && (
        <div>
          <label className="mb-2 block text-sm font-medium text-[#2a3439]" htmlFor="assignedStaffId">Team Member</label>
          <select
            name="assignedStaffId"
            defaultValue=""
            disabled={!selectedTeamId}
            className="w-full rounded-2xl bg-white px-4 py-3 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <option value="">Select a member</option>
            {teamMembers.map((member) => (
              <option key={member.id} value={member.id}>
                {member.full_name}{member.role ? ` · ${member.role}` : ''}
              </option>
            ))}
          </select>
        </div>
      )}

      <p className="text-xs leading-6 text-slate-500">
        Tasks can stay unassigned, go to an independent individual, be owned by a whole team, or target a specific member inside a team.
      </p>
    </div>
  );
}
