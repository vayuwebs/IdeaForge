import Link from 'next/link';
import { Building2, MailPlus, Shield, Users } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase-admin';
import SubmitButton from '@/components/ui/submit-button';
import { getAccessContext } from '@/lib/access';
import { syncUserWorkspaceAccess } from '@/lib/invitations';
import { getActiveWorkspaceId } from '@/lib/workspaces';
import {
  assignMemberToTeam,
  createWorkspaceTeam,
  deleteWorkspaceInvite,
  inviteWorkspaceMember,
  removeTeamMember,
  removeWorkspaceMember,
  updateTeamDetails,
  updateWorkspaceMemberRole,
} from './actions';

export default async function TeamsPage({
  searchParams,
}: {
  searchParams?: { error?: string; success?: string; team?: string }
}) {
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
  const workspaceId = await getActiveWorkspaceId(supabase, user.id);

  const canViewWorkspaceData = access.canManageTeams || access.canManageWorkspace || access.role === 'owner' || access.role === 'admin';
  const [{ data: teams }, { data: workspaceMembers }, { data: invites }, { data: profiles }, { data: teamMembers }] = await Promise.all([
    workspaceId && canViewWorkspaceData
      ? admin
          .from('teams')
          .select('id,name,slug,description,manager_id,created_at')
          .eq('workspace_id', workspaceId)
          .order('created_at', { ascending: false })
      : Promise.resolve({ data: [] as any[] }),
    workspaceId && canViewWorkspaceData
      ? admin
          .from('workspace_members')
          .select('user_id,role,status')
          .eq('workspace_id', workspaceId)
          .eq('status', 'active')
      : Promise.resolve({ data: [] as any[] }),
    workspaceId && access.canManageWorkspace
      ? admin
          .from('workspace_invites')
          .select('id,email,role,status,team_id,created_at')
          .eq('workspace_id', workspaceId)
          .order('created_at', { ascending: false })
          .limit(10)
      : Promise.resolve({ data: [] as any[] }),
    canViewWorkspaceData
      ? admin
          .from('profiles')
          .select('id,full_name,role')
          .order('full_name', { ascending: true })
      : Promise.resolve({ data: [] as any[] }),
    workspaceId && canViewWorkspaceData
      ? admin
          .from('team_members')
          .select('team_id,user_id,role')
      : Promise.resolve({ data: [] as any[] }),
  ]);

  const allTeams = teams || [];
  const memberList = workspaceMembers || [];
  const inviteList = invites || [];
  const profileList = profiles || [];
  const teamMemberList = teamMembers || [];
  const authUsers = canViewWorkspaceData
    ? await Promise.all(
        memberList.map(async (member) => {
          const result = await admin.auth.admin.getUserById(member.user_id);
          return result.data.user || null;
        })
      )
    : [];

  const teamList = canViewWorkspaceData
    ? allTeams
    : allTeams.filter((team) => access.teams.some((memberTeam) => memberTeam.id === team.id));

  const profileMap = new Map(profileList.map((profile) => [profile.id, profile]));
  const authUserMap = new Map(authUsers.filter(Boolean).map((authUser) => [authUser!.id, authUser!]));

  function getMemberDisplay(memberUserId: string) {
    const profile = profileMap.get(memberUserId);
    const authUser = authUserMap.get(memberUserId);
    const email = authUser?.email || '';
    const displayName =
      profile?.full_name ||
      authUser?.user_metadata?.full_name ||
      authUser?.user_metadata?.name ||
      (email ? email.split('@')[0] : '') ||
      'Workspace member';

    return {
      profile,
      authUser,
      email,
      displayName,
    };
  }

  const memberOptions = memberList
    .map((member) => {
      const display = getMemberDisplay(member.user_id);
      return {
        ...member,
        ...display,
      };
    })
    .sort((a, b) => a.displayName.localeCompare(b.displayName));

  const teamMembersByTeamId = new Map<string, typeof teamMemberList>();
  for (const membership of teamMemberList) {
    const existing = teamMembersByTeamId.get(membership.team_id) || [];
    existing.push(membership);
    teamMembersByTeamId.set(membership.team_id, existing);
  }

  const roleLabel = access.role.charAt(0).toUpperCase() + access.role.slice(1);
  const selectedTeamId = searchParams?.team || teamList[0]?.id || null;
  const selectedTeam = selectedTeamId ? teamList.find((team) => team.id === selectedTeamId) || null : null;
  const selectedTeamManager = selectedTeam?.manager_id ? getMemberDisplay(selectedTeam.manager_id) : null;
  const selectedTeamMembers = selectedTeam
    ? (teamMembersByTeamId.get(selectedTeam.id) || []).filter((membership) =>
        memberList.some((member) => member.user_id === membership.user_id)
      )
    : [];
  const canManageSelectedTeam = selectedTeam
    ? access.role === 'owner' || access.role === 'admin' || access.managedTeamIds.includes(selectedTeam.id)
    : false;

  return (
    <div className="min-h-screen bg-bg p-8 text-slate-900">
      <div className="w-full max-w-none">
        <section className="rounded-[2rem] border border-slate-200 bg-white p-8 shadow-sm">
          <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.24em] text-slate-400">Workspace Teams</p>
              <h1 className="mt-3 text-3xl font-bold tracking-tight text-navy">Build the role-based operating layer</h1>
              <p className="mt-4 text-sm leading-7 text-slate-600">
                Create teams, assign managers, invite workspace members, and attach people to the right execution stream.
                This is the layer that drives manager dashboards, member views, and team-level task ownership.
              </p>
            </div>
            <div className="rounded-2xl bg-slate-50 px-5 py-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-slate-400">Current Access</p>
              <p className="mt-2 text-lg font-semibold text-navy">{roleLabel}</p>
              <p className="text-sm text-slate-500">{access.workspace?.name || 'Personal Workspace'}</p>
            </div>
          </div>
          {searchParams?.error && (
            <div className="mt-5 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
              {searchParams.error === 'invite-created-but-email-not-sent'
                ? 'The invite record was created, but no email was sent. Connect a working Google sending account before inviting members by email.'
                : searchParams.error === 'duplicate-team'
                  ? 'A team with this name already exists in this workspace. Use a different team name or update the existing team instead.'
                  : searchParams.error === 'duplicate-limit'
                    ? 'Very similar team or invite submissions are limited. Please change the details or wait before trying again.'
                    : searchParams.error === 'rate-limit'
                      ? 'Too many submissions in a short time. Please wait a little and try again.'
                  : searchParams.error === 'team-required-for-manager-invite'
                    ? 'Managers must choose one of their teams when sending an invite.'
                    : `Team action failed with code: ${searchParams.error}`}
            </div>
          )}
          {searchParams?.success === 'team-created' && (
            <div className="mt-5 rounded-2xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
              Team created successfully.
            </div>
          )}
          {searchParams?.success === 'invite-created' && (
            <div className="mt-5 rounded-2xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
              Invite created successfully. The invited user will join the workspace automatically on login.
            </div>
          )}
          {searchParams?.success === 'invite-deleted' && (
            <div className="mt-5 rounded-2xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
              Invite deleted successfully.
            </div>
          )}
        </section>

        <section className="mt-8 grid gap-6 md:grid-cols-3">
          <div className="rounded-[1.75rem] border border-slate-200 bg-white p-6 shadow-sm">
            <Building2 className="h-6 w-6 text-accent" />
            <h2 className="mt-4 text-lg font-bold text-navy">Teams</h2>
            <p className="mt-2 text-3xl font-bold text-navy">{teamList.length}</p>
            <p className="mt-2 text-sm leading-7 text-slate-600">Function-based groups that own delivery and coordination.</p>
          </div>
          <div className="rounded-[1.75rem] border border-slate-200 bg-white p-6 shadow-sm">
            <Users className="h-6 w-6 text-accent" />
            <h2 className="mt-4 text-lg font-bold text-navy">Active Members</h2>
            <p className="mt-2 text-3xl font-bold text-navy">{memberList.length}</p>
            <p className="mt-2 text-sm leading-7 text-slate-600">Authenticated users already inside this workspace.</p>
          </div>
          <div className="rounded-[1.75rem] border border-slate-200 bg-white p-6 shadow-sm">
            <MailPlus className="h-6 w-6 text-accent" />
            <h2 className="mt-4 text-lg font-bold text-navy">Pending Invites</h2>
            <p className="mt-2 text-3xl font-bold text-navy">{inviteList.filter((invite) => invite.status === 'pending').length}</p>
            <p className="mt-2 text-sm leading-7 text-slate-600">People invited to join the workspace or a team.</p>
          </div>
        </section>

        {(access.canManageTeams || access.canManageWorkspace) && (
          <section className="mt-8 grid items-stretch gap-6 lg:grid-cols-2">
            {access.canManageTeams && (
              <form action={createWorkspaceTeam} className="flex h-full flex-col rounded-[2rem] border border-slate-200 bg-white p-8 shadow-sm">
                <h2 className="text-xl font-bold text-navy">Create Team</h2>
                <p className="mt-2 text-sm leading-7 text-slate-600">Create a team and optionally assign its manager immediately.</p>
                <div className="mt-6 flex-1 space-y-4">
                  <div>
                    <label className="mb-2 block text-sm font-medium text-[#2a3439]">Team Name</label>
                    <input name="name" required className="w-full rounded-2xl bg-[#f0f4f7] px-4 py-3 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15" placeholder="Product Team" />
                  </div>
                  <div>
                    <label className="mb-2 block text-sm font-medium text-[#2a3439]">Description</label>
                    <textarea name="description" rows={3} className="w-full rounded-2xl bg-[#f0f4f7] px-4 py-3 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15" placeholder="Owns roadmap, requirements, and delivery alignment" />
                  </div>
                  <div>
                    <label className="mb-2 block text-sm font-medium text-[#2a3439]">Manager</label>
                    <select name="managerUserId" defaultValue="" className="w-full rounded-2xl bg-[#f0f4f7] px-4 py-3 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15">
                      <option value="">Assign later</option>
                      {memberOptions.map((member) => (
                        <option key={member.user_id} value={member.user_id}>
                          {member.displayName} - {member.role}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="mt-6 flex justify-end">
                  <SubmitButton
                    label="Create Team"
                    pendingLabel="Creating..."
                    className="inline-flex items-center gap-2 rounded-xl bg-[#455f87] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#39537a] disabled:cursor-not-allowed disabled:opacity-60"
                  />
                </div>
              </form>
            )}

            {(access.canManageWorkspace || access.canManageTeams) && (
              <form action={inviteWorkspaceMember} className="flex h-full flex-col rounded-[2rem] border border-slate-200 bg-white p-8 shadow-sm">
                <h2 className="text-xl font-bold text-navy">Invite Member</h2>
                <p className="mt-2 text-sm leading-7 text-slate-600">
                  Create a workspace invite that will be accepted automatically when that user logs in.
                  {access.canManageWorkspace
                    ? ' Owners and admins can invite people across the full workspace.'
                    : ' Managers can invite people directly into the teams they manage.'}
                </p>
                <div className="mt-6 flex-1 space-y-4">
                  <div>
                    <label className="mb-2 block text-sm font-medium text-[#2a3439]">Email</label>
                    <input name="email" type="email" required className="w-full rounded-2xl bg-[#f0f4f7] px-4 py-3 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15" placeholder="member@example.com" />
                  </div>
                  <div className="grid gap-4 md:grid-cols-2">
                    <div>
                      <label className="mb-2 block text-sm font-medium text-[#2a3439]">Workspace Role</label>
                      <select name="role" defaultValue="member" className="w-full rounded-2xl bg-[#f0f4f7] px-4 py-3 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15">
                        {access.canManageWorkspace ? (
                          <>
                            <option value="member">Member</option>
                            <option value="manager">Manager</option>
                            <option value="viewer">Viewer</option>
                            <option value="admin">Admin</option>
                          </>
                        ) : (
                          <>
                            <option value="member">Member</option>
                            <option value="viewer">Viewer</option>
                          </>
                        )}
                      </select>
                    </div>
                    <div>
                      <label className="mb-2 block text-sm font-medium text-[#2a3439]">Suggested Team</label>
                      <select name="teamId" defaultValue="" className="w-full rounded-2xl bg-[#f0f4f7] px-4 py-3 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15">
                        <option value="">No team yet</option>
                        {teamList.map((team) => (
                          <option key={team.id} value={team.id}>{team.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
                <div className="mt-6 flex justify-end">
                  <SubmitButton
                    label="Save Invite"
                    pendingLabel="Saving..."
                    className="inline-flex items-center gap-2 rounded-xl bg-[#455f87] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#39537a] disabled:cursor-not-allowed disabled:opacity-60"
                  />
                </div>
              </form>
            )}
          </section>
        )}

        <section className="mt-8 grid items-start gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(360px,0.8fr)]">
          <div className="min-w-0 space-y-6">
            <div className="flex h-[20rem] flex-col rounded-[2rem] border border-slate-200 bg-white p-8 shadow-sm">
              <h2 className="text-xl font-bold text-navy">Current Teams</h2>
              <div className="mt-6 flex-1 space-y-3 overflow-y-auto pr-1">
                {teamList.length === 0 ? (
                  <div className="rounded-2xl bg-slate-50 px-4 py-4 text-sm text-slate-500">No teams created yet.</div>
                ) : (
                  teamList.map((team) => {
                    const manager = team.manager_id ? getMemberDisplay(team.manager_id) : null;
                    const isSelected = selectedTeam?.id === team.id;

                    return (
                      <Link
                        key={team.id}
                        href={`/management/teams?team=${team.id}`}
                        className={`flex items-center justify-between rounded-2xl px-5 py-4 text-sm transition-colors ${
                          isSelected
                            ? 'bg-[#455f87] text-white shadow-sm'
                            : 'bg-slate-50 text-navy hover:bg-slate-100'
                        }`}
                      >
                        <div>
                          <p className="text-base font-semibold">{team.name}</p>
                          <p className={`mt-1 text-xs ${isSelected ? 'text-slate-100' : 'text-slate-500'}`}>
                            {manager?.displayName || 'No manager assigned'}
                          </p>
                        </div>
                        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${isSelected ? 'bg-white/15 text-white' : 'bg-white text-[#455f87]'}`}>
                          View
                        </span>
                      </Link>
                    );
                  })
                )}
              </div>
            </div>

            <div className="rounded-[2rem] border border-slate-200 bg-white p-8 shadow-sm">
              <h2 className="text-xl font-bold text-navy">Team Details</h2>
              {!selectedTeam ? (
                <div className="mt-6 rounded-2xl bg-slate-50 px-4 py-4 text-sm text-slate-500">
                  Select a team name to view members, manager details, and team settings.
                </div>
              ) : (
                <div className="mt-6">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className="text-lg font-semibold text-navy">{selectedTeam.name}</h3>
                      <p className="mt-1 text-sm text-slate-500">{selectedTeam.description || 'No description added yet.'}</p>
                    </div>
                    <span className="rounded-full bg-slate-50 px-3 py-1 text-xs font-semibold text-[#455f87]">
                      {selectedTeamManager?.displayName || 'No manager'}
                    </span>
                  </div>

                  <div className="mt-4 max-h-72 space-y-3 overflow-y-auto pr-1">
                    {selectedTeamMembers.length === 0 ? (
                      <div className="text-sm text-slate-500">No members assigned yet.</div>
                    ) : (
                      selectedTeamMembers.map((membership) => (
                        <div key={`${selectedTeam.id}-${membership.user_id}`} className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-4 py-3">
                          <div>
                            <p className="text-sm font-semibold text-navy">{getMemberDisplay(membership.user_id).displayName}</p>
                            <p className="mt-1 text-xs text-slate-400">
                              {getMemberDisplay(membership.user_id).email || 'Email not available'}
                            </p>
                            <p className="text-xs text-slate-500">Team role: {membership.role}</p>
                          </div>
                          {canManageSelectedTeam && (
                            <form action={removeTeamMember}>
                              <input type="hidden" name="teamId" value={selectedTeam.id} />
                              <input type="hidden" name="memberUserId" value={membership.user_id} />
                              <SubmitButton
                                label="Remove"
                                pendingLabel="Removing..."
                                className="rounded-lg border border-red-100 px-3 py-1.5 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                              />
                            </form>
                          )}
                        </div>
                      ))
                    )}
                  </div>

                  {canManageSelectedTeam && (
                    <form action={updateTeamDetails} className="mt-4 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                      <input type="hidden" name="teamId" value={selectedTeam.id} />
                      <div className="grid gap-3 md:grid-cols-2">
                        <input name="name" defaultValue={selectedTeam.name} className="rounded-xl bg-white px-4 py-2.5 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15" />
                        <select name="managerUserId" defaultValue={selectedTeam.manager_id || ''} className="rounded-xl bg-white px-4 py-2.5 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15">
                          <option value="">No manager</option>
                          {memberOptions.map((member) => (
                            <option key={member.user_id} value={member.user_id}>
                              {member.displayName}
                            </option>
                          ))}
                        </select>
                      </div>
                      <textarea name="description" rows={2} defaultValue={selectedTeam.description || ''} className="w-full rounded-xl bg-white px-4 py-2.5 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15" />
                      <div className="flex justify-end">
                        <SubmitButton
                          label="Update Team"
                          pendingLabel="Updating..."
                          className="inline-flex items-center gap-2 rounded-xl bg-[#455f87] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#39537a] disabled:cursor-not-allowed disabled:opacity-60"
                        />
                      </div>
                    </form>
                  )}
                </div>
              )}
            </div>

            {canViewWorkspaceData && (
              <div className="flex h-[36rem] flex-col rounded-[2rem] border border-slate-200 bg-white p-8 shadow-sm">
                <div className="flex items-center gap-3">
                  <Users className="h-5 w-5 text-accent" />
                  <h2 className="text-xl font-bold text-navy">Workspace Members</h2>
                </div>
                <div className="mt-6 flex-1 space-y-3 overflow-y-auto pr-1">
                  {memberOptions.map((member) => (
                    <div key={member.user_id} className="rounded-2xl bg-slate-50 px-4 py-4">
                      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
                        <div>
                          <p className="text-sm font-semibold text-navy">{member.displayName}</p>
                          <p className="mt-1 text-xs text-slate-400">{member.email || 'Email not available'}</p>
                          <p className="mt-1 text-xs text-slate-500">Current role: {member.role}</p>
                        </div>
                        {access.canManageWorkspace ? (
                          <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                            <form action={updateWorkspaceMemberRole} className="flex gap-2 sm:items-end">
                              <input type="hidden" name="memberUserId" value={member.user_id} />
                              <select name="role" defaultValue={member.role} className="min-h-11 rounded-xl bg-white px-3 py-2 text-sm text-[#2a3439] ring-1 ring-[rgba(169,180,185,0.12)] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15">
                                <option value="owner">Owner</option>
                                <option value="admin">Admin</option>
                                <option value="manager">Manager</option>
                                <option value="member">Member</option>
                                <option value="viewer">Viewer</option>
                              </select>
                              <SubmitButton
                                label="Save Role"
                                pendingLabel="Saving..."
                                className="min-h-11 rounded-xl bg-[#455f87] px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-[#39537a] disabled:cursor-not-allowed disabled:opacity-60"
                              />
                            </form>
                            {member.user_id !== user.id && (
                              <form action={removeWorkspaceMember}>
                                <input type="hidden" name="memberUserId" value={member.user_id} />
                                <SubmitButton
                                  label="Remove"
                                  pendingLabel="Removing..."
                                  className="min-h-11 rounded-xl border border-red-100 px-3 py-2 text-sm font-medium text-red-600 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                                />
                              </form>
                            )}
                          </div>
                        ) : (
                          <div className="rounded-xl bg-white px-3 py-2 text-xs font-medium text-slate-500 ring-1 ring-[rgba(169,180,185,0.12)]">
                            Visible to managers for team planning
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="min-w-0 space-y-6">
            {access.canManageTeams && (
              <form action={assignMemberToTeam} className="rounded-[2rem] border border-slate-200 bg-white p-8 shadow-sm">
                <h2 className="text-xl font-bold text-navy">Assign Member To Team</h2>
                <div className="mt-6 space-y-4">
                  <div>
                    <label className="mb-2 block text-sm font-medium text-[#2a3439]">Member</label>
                    <select name="memberUserId" required defaultValue="" className="w-full rounded-2xl bg-[#f0f4f7] px-4 py-3 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15">
                      <option value="" disabled>Select a workspace member</option>
                      {memberOptions.map((member) => (
                        <option key={member.user_id} value={member.user_id}>
                          {member.displayName} - {member.role}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-2 block text-sm font-medium text-[#2a3439]">Team</label>
                    <select name="teamId" required defaultValue="" className="w-full rounded-2xl bg-[#f0f4f7] px-4 py-3 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15">
                      <option value="" disabled>Select a team</option>
                      {teamList.map((team) => (
                        <option key={team.id} value={team.id}>{team.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-2 block text-sm font-medium text-[#2a3439]">Team Role</label>
                    <select name="role" defaultValue="member" className="w-full rounded-2xl bg-[#f0f4f7] px-4 py-3 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15">
                      <option value="member">Member</option>
                      <option value="manager">Manager</option>
                      <option value="viewer">Viewer</option>
                    </select>
                  </div>
                </div>
                <div className="mt-6 flex justify-end">
                  <SubmitButton
                    label="Assign Member"
                    pendingLabel="Assigning..."
                    className="inline-flex items-center gap-2 rounded-xl bg-[#455f87] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#39537a] disabled:cursor-not-allowed disabled:opacity-60"
                  />
                </div>
              </form>
            )}

            <div className="rounded-[2rem] border border-slate-200 bg-white p-8 shadow-sm">
              <div className="flex items-center gap-3">
                <Shield className="h-5 w-5 text-accent" />
                <h2 className="text-xl font-bold text-navy">Recent Invites</h2>
              </div>
              <div className="mt-6 space-y-3 lg:max-h-[28rem] lg:overflow-y-auto lg:pr-1">
                {inviteList.length === 0 ? (
                  <div className="rounded-2xl bg-slate-50 px-4 py-4 text-sm text-slate-500">No invites sent yet.</div>
                ) : (
                  inviteList.map((invite) => (
                    <div key={invite.id} className="rounded-2xl bg-slate-50 px-4 py-4">
                      <div className="flex min-h-[4.5rem] items-start justify-between gap-3">
                        <div>
                          <p className="text-sm font-semibold text-navy">{invite.email}</p>
                          <p className="mt-1 text-xs text-slate-500">{invite.role} - {invite.status}</p>
                        </div>
                        <form action={deleteWorkspaceInvite}>
                          <input type="hidden" name="inviteId" value={invite.id} />
                          {selectedTeam ? <input type="hidden" name="selectedTeamId" value={selectedTeam.id} /> : null}
                          <SubmitButton
                            label="Delete"
                            pendingLabel="Deleting..."
                            className="rounded-lg border border-red-100 px-3 py-1.5 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                          />
                        </form>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
