import { Building2, MailPlus, Shield, Users } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase-admin';
import { getAccessContext } from '@/lib/access';
import { syncUserWorkspaceAccess } from '@/lib/invitations';
import { getActiveWorkspaceId } from '@/lib/workspaces';
import { assignMemberToTeam, createWorkspaceTeam, inviteWorkspaceMember } from './actions';

export default async function TeamsPage({
  searchParams,
}: {
  searchParams?: { error?: string }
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

  const [{ data: teams }, { data: workspaceMembers }, { data: invites }, { data: profiles }] = await Promise.all([
    workspaceId
      ? supabase
          .from('teams')
          .select('id,name,slug,description,manager_id,created_at')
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
    workspaceId
      ? supabase
          .from('workspace_invites')
          .select('id,email,role,status,team_id,created_at')
          .eq('workspace_id', workspaceId)
          .order('created_at', { ascending: false })
          .limit(10)
      : Promise.resolve({ data: [] as any[] }),
    supabase
      .from('profiles')
      .select('id,full_name,role')
      .order('full_name', { ascending: true }),
  ]);

  const teamList = teams || [];
  const memberList = workspaceMembers || [];
  const inviteList = invites || [];
  const profileList = profiles || [];

  const profileMap = new Map(profileList.map((profile) => [profile.id, profile]));
  const memberOptions = memberList
    .map((member) => ({
      ...member,
      profile: profileMap.get(member.user_id),
    }))
    .filter((member) => member.profile);

  const roleLabel = access.role.charAt(0).toUpperCase() + access.role.slice(1);

  return (
    <div className="min-h-screen bg-bg p-8 text-slate-900">
      <div className="mx-auto max-w-6xl">
        <section className="rounded-[2rem] border border-slate-200 bg-white p-8 shadow-sm">
          <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.24em] text-slate-400">Workspace Teams</p>
              <h1 className="mt-3 text-3xl font-bold tracking-tight text-navy">Build the role-based operating layer</h1>
              <p className="mt-4 text-sm leading-7 text-slate-600">
                Create teams, assign managers, invite workspace members, and attach people to the right execution stream.
                This is the layer that will drive manager dashboards, member views, and team-level task ownership.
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
              Team action failed with code: {searchParams.error}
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

        <section className="mt-8 grid gap-6 lg:grid-cols-2">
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
                  {memberOptions.map((member) => (
                    <option key={member.user_id} value={member.user_id}>
                      {member.profile?.full_name || member.user_id} - {member.role}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="mt-6 flex justify-end">
              <button type="submit" className="rounded-xl bg-[#455f87] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#39537a]">
                Create Team
              </button>
            </div>
          </form>

          <form action={inviteWorkspaceMember} className="rounded-[2rem] border border-slate-200 bg-white p-8 shadow-sm">
            <h2 className="text-xl font-bold text-navy">Invite Member</h2>
            <p className="mt-2 text-sm leading-7 text-slate-600">Create a workspace invite that can later be accepted through login.</p>
            <div className="mt-6 space-y-4">
              <div>
                <label className="mb-2 block text-sm font-medium text-[#2a3439]">Email</label>
                <input name="email" type="email" required className="w-full rounded-2xl bg-[#f0f4f7] px-4 py-3 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15" placeholder="member@example.com" />
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium text-[#2a3439]">Workspace Role</label>
                  <select name="role" defaultValue="member" className="w-full rounded-2xl bg-[#f0f4f7] px-4 py-3 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15">
                    <option value="member">Member</option>
                    <option value="manager">Manager</option>
                    <option value="viewer">Viewer</option>
                    <option value="admin">Admin</option>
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
              <button type="submit" className="rounded-xl bg-[#455f87] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#39537a]">
                Save Invite
              </button>
            </div>
          </form>
        </section>

        <section className="mt-8 grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="rounded-[2rem] border border-slate-200 bg-white p-8 shadow-sm">
            <h2 className="text-xl font-bold text-navy">Current Teams</h2>
            <div className="mt-6 space-y-4">
              {teamList.length === 0 ? (
                <div className="rounded-2xl bg-slate-50 px-4 py-4 text-sm text-slate-500">No teams created yet.</div>
              ) : (
                teamList.map((team) => {
                  const manager = team.manager_id ? profileMap.get(team.manager_id) : null;
                  return (
                    <div key={team.id} className="rounded-2xl bg-slate-50 px-5 py-4">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <h3 className="text-lg font-semibold text-navy">{team.name}</h3>
                          <p className="mt-1 text-sm text-slate-500">{team.description || 'No description added yet.'}</p>
                        </div>
                        <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#455f87]">{manager?.full_name || 'No manager'}</span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="space-y-6">
            <form action={assignMemberToTeam} className="rounded-[2rem] border border-slate-200 bg-white p-8 shadow-sm">
              <h2 className="text-xl font-bold text-navy">Assign Member To Team</h2>
              <div className="mt-6 space-y-4">
                <div>
                  <label className="mb-2 block text-sm font-medium text-[#2a3439]">Member</label>
                  <select name="memberUserId" required defaultValue="" className="w-full rounded-2xl bg-[#f0f4f7] px-4 py-3 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15">
                    <option value="" disabled>Select a workspace member</option>
                    {memberOptions.map((member) => (
                      <option key={member.user_id} value={member.user_id}>
                        {member.profile?.full_name || member.user_id} - {member.role}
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
                <button type="submit" className="rounded-xl bg-[#455f87] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#39537a]">
                  Assign Member
                </button>
              </div>
            </form>

            <div className="rounded-[2rem] border border-slate-200 bg-white p-8 shadow-sm">
              <div className="flex items-center gap-3">
                <Shield className="h-5 w-5 text-accent" />
                <h2 className="text-xl font-bold text-navy">Recent Invites</h2>
              </div>
              <div className="mt-6 space-y-3">
                {inviteList.length === 0 ? (
                  <div className="rounded-2xl bg-slate-50 px-4 py-4 text-sm text-slate-500">No invites sent yet.</div>
                ) : (
                  inviteList.map((invite) => (
                    <div key={invite.id} className="rounded-2xl bg-slate-50 px-4 py-4">
                      <p className="text-sm font-semibold text-navy">{invite.email}</p>
                      <p className="mt-1 text-xs text-slate-500">{invite.role} - {invite.status}</p>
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
