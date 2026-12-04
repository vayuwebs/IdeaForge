import Link from 'next/link';
import { Building2, MailPlus, Shield, Users } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase-admin';
import { getAccessContext } from '@/lib/access';
import { syncUserWorkspaceAccess } from '@/lib/invitations';
import { getActiveWorkspaceId } from '@/lib/workspaces';
import { isMissingRelationError } from '@/lib/supabase-schema';
import { TeamChatPanel } from '@/components/teams/TeamChatPanel';
import { TeamFormSubmitButton } from '@/components/teams/TeamFormSubmitButton';
import SubmitButton from '@/components/ui/submit-button';
import {
  assignMemberToTeam,
  createWorkspaceTeam,
  deleteWorkspaceInvite,
  generateTeamInviteCode,
  joinTeamWithCode,
  inviteWorkspaceMember,
  removeTeamMember,
  removeWorkspaceMember,
  updateTeamDetails,
  updateWorkspaceMemberRole,
} from './actions';

function getTeamsErrorMessage(error?: string) {
  if (!error) return null;

  switch (error) {
    case 'invite-created-but-email-not-sent':
      return 'The invite record was created, but no email was sent. Connect a working Google sending account before inviting members by email.';
    case 'duplicate-team':
      return 'A team with this name already exists in this workspace. Use a different team name or update the existing team instead.';
    case 'duplicate-limit':
      return 'Very similar team or invite submissions are limited. Please change the details or wait before trying again.';
    case 'rate-limit':
      return 'Too many submissions in a short time. Please wait a little and try again.';
    case 'team-required-for-manager-invite':
      return 'Managers must choose one of their teams when sending an invite.';
    case 'missing-team-message-fields':
      return 'Add a message before sending it to the team chat.';
    case 'team-chat-readonly':
      return 'This team chat is read-only for your current role. Ask a manager or admin if you need posting access.';
    case 'team-chat-not-configured':
      return 'Team chat is ready in the app, but the database table is not configured yet. Run the latest Supabase setup SQL and refresh this page.';
    case 'team-message-send-failed':
      return 'The message could not be sent right now. Please try again.';
    default:
      return `Team action failed with code: ${error}`;
  }
}

function getTeamsSuccessMessage(success?: string) {
  if (success === 'team-created') return 'Team created successfully.';
  if (success === 'invite-created') {
    return 'Invite created successfully. The invited user will join the workspace automatically on login.';
  }
  if (success === 'invite-deleted') return 'Invite deleted successfully.';
  return null;
}

export default async function TeamsPage({
  searchParams,
}: {
  searchParams?: { error?: string; success?: string; team?: string };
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
      ? admin.from('teams').select('id,name,slug,description,manager_id,invite_code,created_at').eq('workspace_id', workspaceId).order('created_at', { ascending: false })
      : Promise.resolve({ data: [] as any[] }),
    workspaceId && canViewWorkspaceData
      ? admin.from('workspace_members').select('user_id,role,status').eq('workspace_id', workspaceId).eq('status', 'active')
      : Promise.resolve({ data: [] as any[] }),
    workspaceId && access.canManageWorkspace
      ? admin.from('workspace_invites').select('id,email,role,status,team_id,created_at').eq('workspace_id', workspaceId).order('created_at', { ascending: false }).limit(10)
      : Promise.resolve({ data: [] as any[] }),
    canViewWorkspaceData
      ? admin.from('profiles').select('id,full_name,role').order('full_name', { ascending: true })
      : Promise.resolve({ data: [] as any[] }),
    workspaceId && canViewWorkspaceData
      ? admin.from('team_members').select('team_id,user_id,role')
      : Promise.resolve({ data: [] as any[] }),
  ]);

  const allTeams = teams || [];
  const memberList = workspaceMembers || [];
  const inviteList = invites || [];
  const profileList = profiles || [];
  const teamMemberList = teamMembers || [];
  const authUsers = canViewWorkspaceData
    ? await Promise.all(memberList.map(async (member) => (await admin.auth.admin.getUserById(member.user_id)).data.user || null))
    : [];

  const teamList = canViewWorkspaceData ? allTeams : allTeams.filter((team) => access.teams.some((memberTeam) => memberTeam.id === team.id));
  const profileMap = new Map(profileList.map((profile) => [profile.id, profile]));
  const authUserMap = new Map(authUsers.filter(Boolean).map((authUser) => [authUser!.id, authUser!]));

  function getMemberDisplay(memberUserId: string) {
    const profile = profileMap.get(memberUserId);
    const authUser = authUserMap.get(memberUserId);
    const email = authUser?.email || '';
    const displayName = profile?.full_name || authUser?.user_metadata?.full_name || authUser?.user_metadata?.name || (email ? email.split('@')[0] : '') || 'Workspace member';
    return { profile, authUser, email, displayName };
  }

  const memberOptions = memberList.map((member) => ({ ...member, ...getMemberDisplay(member.user_id) })).sort((a, b) => a.displayName.localeCompare(b.displayName));
  const teamMembersByTeamId = new Map<string, typeof teamMemberList>();
  for (const membership of teamMemberList) {
    const existing = teamMembersByTeamId.get(membership.team_id) || [];
    existing.push(membership);
    teamMembersByTeamId.set(membership.team_id, existing);
  }

  const roleLabel = access.role.charAt(0).toUpperCase() + access.role.slice(1);
  const selectedTeamId = searchParams?.team || teamList[0]?.id || null;
  const selectedTeam = selectedTeamId ? teamList.find((team) => team.id === selectedTeamId) || null : null;
  const selectedTeamAccess = selectedTeam ? access.teams.find((team) => team.id === selectedTeam.id) || null : null;
  const selectedTeamManager = selectedTeam?.manager_id ? getMemberDisplay(selectedTeam.manager_id) : null;
  const selectedTeamMembers = selectedTeam ? (teamMembersByTeamId.get(selectedTeam.id) || []).filter((membership) => memberList.some((member) => member.user_id === membership.user_id)) : [];
  const canManageSelectedTeam = selectedTeam ? access.role === 'owner' || access.role === 'admin' || access.managedTeamIds.includes(selectedTeam.id) : false;
  const canViewSelectedTeamChat = Boolean(selectedTeam && (access.role === 'owner' || access.role === 'admin' || access.managedTeamIds.includes(selectedTeam.id) || selectedTeamAccess));
  const canSendSelectedTeamChat = Boolean(selectedTeam && (access.role === 'owner' || access.role === 'admin' || access.managedTeamIds.includes(selectedTeam.id) || (selectedTeamAccess && selectedTeamAccess.role !== 'viewer')));

  let selectedTeamMessages: Array<{ id: string; user_id: string; body: string; created_at: string | null; authorName: string }> = [];
  let isTeamChatConfigured = true;
  let teamChatLoadError: string | null = null;

  if (workspaceId && selectedTeam && canViewSelectedTeamChat) {
    const { data, error } = await admin.from('team_messages').select('id,user_id,body,created_at').eq('workspace_id', workspaceId).eq('team_id', selectedTeam.id).order('created_at', { ascending: true }).limit(50);
    if (error) {
      if (isMissingRelationError(error, 'team_messages')) {
        isTeamChatConfigured = false;
      } else {
        console.error('Load team chat error', error);
        teamChatLoadError = 'Team chat could not be loaded right now.';
      }
    } else {
      selectedTeamMessages = (data || []).map((message) => ({ ...message, authorName: getMemberDisplay(message.user_id).displayName }));
    }
  }

  const pendingInviteCount = inviteList.filter((invite) => invite.status === 'pending').length;
  const errorMessage = getTeamsErrorMessage(searchParams?.error);
  const successMessage = getTeamsSuccessMessage(searchParams?.success);

  return (
    <div className="min-h-screen bg-bg p-8 text-slate-900">
      <div className="mx-auto max-w-6xl">
        <section className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="max-w-3xl">
            <p className="text-xs font-bold uppercase tracking-[0.24em] text-slate-400">Team Management</p>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-navy">Teams</h1>
            <p className="mt-4 text-sm leading-7 text-slate-600">Create teams, assign managers, invite workspace members, and keep delivery conversations inside each team thread.</p>
          </div>
          <div className="rounded-[1.75rem] border border-slate-200 bg-white px-5 py-4 shadow-sm">
            <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-slate-400">Current Access</p>
            <p className="mt-2 text-lg font-semibold text-navy">{roleLabel}</p>
            <p className="text-sm text-slate-500">{access.workspace?.name || 'Personal Workspace'}</p>
          </div>
        </section>

        {errorMessage && <div className="mt-6 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{errorMessage}</div>}
        {successMessage && <div className="mt-6 rounded-2xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">{successMessage}</div>}

        <section className="mt-8 grid gap-6 md:grid-cols-3">
          <div className="rounded-[1.75rem] border border-slate-200 bg-white p-6 shadow-sm"><Building2 className="h-6 w-6 text-accent" /><h2 className="mt-4 text-lg font-bold text-navy">Teams</h2><p className="mt-2 text-3xl font-bold text-navy">{teamList.length}</p><p className="mt-2 text-sm leading-7 text-slate-600">Function-based groups that own delivery and coordination.</p></div>
          <div className="rounded-[1.75rem] border border-slate-200 bg-white p-6 shadow-sm"><Users className="h-6 w-6 text-accent" /><h2 className="mt-4 text-lg font-bold text-navy">Active Members</h2><p className="mt-2 text-3xl font-bold text-navy">{memberList.length}</p><p className="mt-2 text-sm leading-7 text-slate-600">Authenticated users already inside this workspace.</p></div>
          <div className="rounded-[1.75rem] border border-slate-200 bg-white p-6 shadow-sm"><MailPlus className="h-6 w-6 text-accent" /><h2 className="mt-4 text-lg font-bold text-navy">Pending Invites</h2><p className="mt-2 text-3xl font-bold text-navy">{pendingInviteCount}</p><p className="mt-2 text-sm leading-7 text-slate-600">People invited to join the workspace or a team.</p></div>
        </section>

        <section className="mt-8">
          <form action={joinTeamWithCode} className="rounded-[2rem] border border-slate-200 bg-white p-8 shadow-sm lg:w-1/2">
            <h2 className="text-xl font-bold text-navy">Join Team with Invite Code</h2>
            <p className="mt-2 text-sm leading-7 text-slate-600">Have an invitation code? Enter it here to join the team instantly.</p>
            <div className="mt-6 flex flex-col md:flex-row items-center gap-4">
              <input name="inviteCode" required className="w-full rounded-2xl bg-[#f0f4f7] px-4 py-3 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15" placeholder="Enter Invite Code" />
              <TeamFormSubmitButton label="Join Team" pendingLabel="Joining..." />
            </div>
          </form>
        </section>

        {(access.canManageTeams || access.canManageWorkspace) && (
          <section className="mt-8 grid gap-6 lg:grid-cols-2">
            {access.canManageTeams && (
              <form action={createWorkspaceTeam} className="rounded-[2rem] border border-slate-200 bg-white p-8 shadow-sm">
                <h2 className="text-xl font-bold text-navy">Create Team</h2>
                <p className="mt-2 text-sm leading-7 text-slate-600">Create a team and optionally assign its manager immediately.</p>
                <div className="mt-6 space-y-4">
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
                      {memberOptions.map((member) => <option key={member.user_id} value={member.user_id}>{member.displayName} - {member.role}</option>)}
                    </select>
                  </div>
                </div>
                <div className="mt-6 flex justify-end">
                  <TeamFormSubmitButton label="Create Team" pendingLabel="Creating..." />
                </div>
              </form>
            )}

            {(access.canManageWorkspace || access.canManageTeams) && (
              <form action={inviteWorkspaceMember} className="rounded-[2rem] border border-slate-200 bg-white p-8 shadow-sm">
                <h2 className="text-xl font-bold text-navy">Invite Member</h2>
                <p className="mt-2 text-sm leading-7 text-slate-600">Create a workspace invite that will be accepted automatically when that user logs in.{access.canManageWorkspace ? ' Owners and admins can invite people across the full workspace.' : ' Managers can invite people directly into the teams they manage.'}</p>
                <div className="mt-6 space-y-4">
                  <div>
                    <label className="mb-2 block text-sm font-medium text-[#2a3439]">Email</label>
                    <input name="email" type="email" required className="w-full rounded-2xl bg-[#f0f4f7] px-4 py-3 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15" placeholder="member@example.com" />
                  </div>
                  <div className="grid gap-4 md:grid-cols-2">
                    <div>
                      <label className="mb-2 block text-sm font-medium text-[#2a3439]">Workspace Role</label>
                      <select name="role" defaultValue="member" className="w-full rounded-2xl bg-[#f0f4f7] px-4 py-3 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15">
                        {access.canManageWorkspace ? <><option value="member">Member</option><option value="manager">Manager</option><option value="viewer">Viewer</option><option value="admin">Admin</option></> : <><option value="member">Member</option><option value="viewer">Viewer</option></>}
                      </select>
                    </div>
                    <div>
                      <label className="mb-2 block text-sm font-medium text-[#2a3439]">Suggested Team</label>
                      <select name="teamId" defaultValue="" className="w-full rounded-2xl bg-[#f0f4f7] px-4 py-3 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15">
                        <option value="">No team yet</option>
                        {teamList.map((team) => <option key={team.id} value={team.id}>{team.name}</option>)}
                      </select>
                    </div>
                  </div>
                </div>
                <div className="mt-6 flex justify-end">
                  <TeamFormSubmitButton label="Save Invite" pendingLabel="Saving..." />
                </div>
              </form>
            )}
          </section>
        )}

        <section className="mt-8 grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="space-y-6">
            <div className="rounded-[2rem] border border-slate-200 bg-white p-8 shadow-sm">
              <h2 className="text-xl font-bold text-navy">Current Teams</h2>
              <div className="mt-6 space-y-3">
                {teamList.length === 0 ? <div className="rounded-2xl bg-slate-50 px-4 py-4 text-sm text-slate-500">No teams created yet.</div> : teamList.map((team) => {
                  const manager = team.manager_id ? getMemberDisplay(team.manager_id) : null;
                  const isSelected = selectedTeam?.id === team.id;
                  return (
                    <Link key={team.id} href={`/management/teams?team=${team.id}`} className={`flex items-center justify-between rounded-2xl px-5 py-4 text-sm transition-colors ${isSelected ? 'bg-[#455f87] text-white shadow-sm' : 'bg-slate-50 text-navy hover:bg-slate-100'}`}>
                      <div>
                        <p className="text-base font-semibold">{team.name}</p>
                        <p className={`mt-1 text-xs ${isSelected ? 'text-slate-100' : 'text-slate-500'}`}>{manager?.displayName || 'No manager assigned'}</p>
                      </div>
                      <span className={`rounded-full px-3 py-1 text-xs font-semibold ${isSelected ? 'bg-white/15 text-white' : 'bg-white text-[#455f87]'}`}>View</span>
                    </Link>
                  );
                })}
              </div>
            </div>

            <div className="rounded-[2rem] border border-slate-200 bg-white p-8 shadow-sm">
              <h2 className="text-xl font-bold text-navy">Team Details</h2>
              {!selectedTeam ? <div className="mt-6 rounded-2xl bg-slate-50 px-4 py-4 text-sm text-slate-500">Select a team name to view members, manager details, and team settings.</div> : (
                <div className="mt-6">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <h3 className="text-lg font-semibold text-navy">{selectedTeam.name}</h3>
                      <p className="mt-1 text-sm text-slate-500">{selectedTeam.description || 'No description added yet.'}</p>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-slate-50 px-3 py-1 text-xs font-semibold text-[#455f87]">{selectedTeamMembers.length} members</span>
                        <span className="rounded-full bg-slate-50 px-3 py-1 text-xs font-semibold text-[#455f87]">{selectedTeamMessages.length} chat messages</span>
                        <span className="rounded-full bg-slate-50 px-3 py-1 text-xs font-semibold text-[#455f87]">{selectedTeamManager?.displayName || 'No manager'}</span>
                      </div>
                      {canManageSelectedTeam && (
                        <div className="flex items-center gap-2 mt-2">
                          <span className="text-xs font-semibold text-slate-500">Invite Code:</span>
                          {selectedTeam.invite_code ? (
                            <div className="flex items-center gap-2 bg-slate-100 px-2 py-1 rounded-md border border-slate-200">
                              <code className="text-xs font-mono font-bold text-navy">{selectedTeam.invite_code}</code>
                              <form action={generateTeamInviteCode}>
                                <input type="hidden" name="teamId" value={selectedTeam.id} />
                                <SubmitButton label="Regenerate" pendingLabel="Regenerating..." className="text-[10px] text-accent hover:underline bg-transparent border-0 p-0 shadow-none cursor-pointer" />
                              </form>
                            </div>
                          ) : (
                            <form action={generateTeamInviteCode}>
                              <input type="hidden" name="teamId" value={selectedTeam.id} />
                              <SubmitButton label="Generate Code" pendingLabel="Generating..." className="text-xs text-white bg-[#455f87] px-3 py-1 rounded-full hover:bg-navy transition cursor-pointer" />
                            </form>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 space-y-3">
                    {selectedTeamMembers.length === 0 ? <div className="text-sm text-slate-500">No members assigned yet.</div> : selectedTeamMembers.map((membership) => (
                      <div key={`${selectedTeam.id}-${membership.user_id}`} className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-4 py-3">
                        <div>
                          <p className="text-sm font-semibold text-navy">{getMemberDisplay(membership.user_id).displayName}</p>
                          <p className="mt-1 text-xs text-slate-400">{getMemberDisplay(membership.user_id).email || 'Email not available'}</p>
                          <p className="text-xs text-slate-500">Team role: {membership.role}</p>
                        </div>
                        {canManageSelectedTeam && <form action={removeTeamMember}><input type="hidden" name="teamId" value={selectedTeam.id} /><input type="hidden" name="memberUserId" value={membership.user_id} /><TeamFormSubmitButton label="Remove" pendingLabel="Removing..." variant="danger" fullWidthMobile={false} className="rounded-lg px-3 py-1.5 text-xs font-semibold" /></form>}
                      </div>
                    ))}
                  </div>

                  {canManageSelectedTeam && (
                    <form action={updateTeamDetails} className="mt-4 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                      <input type="hidden" name="teamId" value={selectedTeam.id} />
                      <div className="grid gap-3 md:grid-cols-2">
                        <input name="name" defaultValue={selectedTeam.name} className="rounded-xl bg-white px-4 py-2.5 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15" />
                        <select name="managerUserId" defaultValue={selectedTeam.manager_id || ''} className="rounded-xl bg-white px-4 py-2.5 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15">
                          <option value="">No manager</option>
                          {memberOptions.map((member) => <option key={member.user_id} value={member.user_id}>{member.displayName}</option>)}
                        </select>
                      </div>
                      <textarea name="description" rows={2} defaultValue={selectedTeam.description || ''} className="w-full rounded-xl bg-white px-4 py-2.5 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15" />
                      <div className="flex justify-end">
                        <TeamFormSubmitButton label="Update Team" pendingLabel="Updating..." />
                      </div>
                    </form>
                  )}
                </div>
              )}
            </div>

            {canViewWorkspaceData && (
              <div className="rounded-[2rem] border border-slate-200 bg-white p-8 shadow-sm">
                <div className="flex items-center gap-3"><Users className="h-5 w-5 text-accent" /><h2 className="text-xl font-bold text-navy">Workspace Members</h2></div>
                <div className="mt-6 space-y-3">
                  {memberOptions.map((member) => (
                    <div key={member.user_id} className="rounded-2xl bg-slate-50 px-4 py-4">
                      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                        <div>
                          <p className="text-sm font-semibold text-navy">{member.displayName}</p>
                          <p className="mt-1 text-xs text-slate-400">{member.email || 'Email not available'}</p>
                          <p className="mt-1 text-xs text-slate-500">Current role: {member.role}</p>
                        </div>
                        {access.canManageWorkspace ? (
                          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-end">
                            <form action={updateWorkspaceMemberRole} className="flex flex-col gap-2 sm:flex-row">
                              <input type="hidden" name="memberUserId" value={member.user_id} />
                              <select name="role" defaultValue={member.role} className="w-full rounded-xl bg-white px-3 py-2 text-sm text-[#2a3439] ring-1 ring-[rgba(169,180,185,0.12)] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15 sm:w-auto">
                                <option value="owner">Owner</option>
                                <option value="admin">Admin</option>
                                <option value="manager">Manager</option>
                                <option value="member">Member</option>
                                <option value="viewer">Viewer</option>
                              </select>
                              <TeamFormSubmitButton label="Save Role" pendingLabel="Saving..." className="px-3 py-2" />
                            </form>
                            {member.user_id !== user.id && (
                              <form action={removeWorkspaceMember} className="w-full sm:w-auto">
                                <input type="hidden" name="memberUserId" value={member.user_id} />
                                <TeamFormSubmitButton label="Remove" pendingLabel="Removing..." variant="danger" className="px-3 py-2" />
                              </form>
                            )}
                          </div>
                        ) : (
                          <div className="rounded-xl bg-white px-3 py-2 text-xs font-medium text-slate-500 ring-1 ring-[rgba(169,180,185,0.12)]">Visible to managers for team planning</div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="space-y-6">
            <TeamChatPanel
              selectedTeam={selectedTeam ? { id: selectedTeam.id, name: selectedTeam.name } : null}
              messages={selectedTeamMessages}
              currentUserId={user.id}
              canView={canViewSelectedTeamChat}
              canSend={canSendSelectedTeamChat}
              isConfigured={isTeamChatConfigured}
              loadError={teamChatLoadError}
            />

            {access.canManageTeams && (
              <form action={assignMemberToTeam} className="rounded-[2rem] border border-slate-200 bg-white p-8 shadow-sm">
                <h2 className="text-xl font-bold text-navy">Assign Member To Team</h2>
                <div className="mt-6 space-y-4">
                  <div>
                    <label className="mb-2 block text-sm font-medium text-[#2a3439]">Member</label>
                    <select name="memberUserId" required defaultValue="" className="w-full rounded-2xl bg-[#f0f4f7] px-4 py-3 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15">
                      <option value="" disabled>Select a workspace member</option>
                      {memberOptions.map((member) => <option key={member.user_id} value={member.user_id}>{member.displayName} - {member.role}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="mb-2 block text-sm font-medium text-[#2a3439]">Team</label>
                    <select name="teamId" required defaultValue="" className="w-full rounded-2xl bg-[#f0f4f7] px-4 py-3 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15">
                      <option value="" disabled>Select a team</option>
                      {teamList.map((team) => <option key={team.id} value={team.id}>{team.name}</option>)}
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
                  <TeamFormSubmitButton label="Assign Member" pendingLabel="Assigning..." />
                </div>
              </form>
            )}

            <div className="rounded-[2rem] border border-slate-200 bg-white p-8 shadow-sm">
              <div className="flex items-center gap-3"><Shield className="h-5 w-5 text-accent" /><h2 className="text-xl font-bold text-navy">Recent Invites</h2></div>
              <div className="mt-6 space-y-3 lg:max-h-[28rem] lg:overflow-y-auto lg:pr-1">
                {inviteList.length === 0 ? <div className="rounded-2xl bg-slate-50 px-4 py-4 text-sm text-slate-500">No invites sent yet.</div> : inviteList.map((invite) => (
                  <div key={invite.id} className="rounded-2xl bg-slate-50 px-4 py-4">
                    <div className="flex min-h-[4.5rem] items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-navy">{invite.email}</p>
                        <p className="mt-1 text-xs text-slate-500">{invite.role} - {invite.status}</p>
                      </div>
                      <form action={deleteWorkspaceInvite}>
                        <input type="hidden" name="inviteId" value={invite.id} />
                        {selectedTeam ? <input type="hidden" name="selectedTeamId" value={selectedTeam.id} /> : null}
                        <TeamFormSubmitButton label="Delete" pendingLabel="Deleting..." variant="danger" fullWidthMobile={false} className="rounded-lg px-3 py-1.5 text-xs font-semibold" />
                      </form>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
