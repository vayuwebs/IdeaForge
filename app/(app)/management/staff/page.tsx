import Link from 'next/link';
import { Crown, ShieldCheck, UserPlus, Users } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase-admin';
import { syncUserWorkspaceAccess } from '@/lib/invitations';
import { getActiveWorkspaceId } from '@/lib/workspaces';
import { getAccessContext } from '@/lib/access';

const ROLE_ORDER: Record<string, number> = {
  owner: 0,
  admin: 1,
  manager: 2,
  member: 3,
  viewer: 4,
};

function getRoleLabel(role: string) {
  if (role === 'owner') return 'Founder / Owner';
  if (role === 'admin') return 'Admin';
  if (role === 'manager') return 'Manager';
  if (role === 'viewer') return 'Viewer';
  return 'Member';
}

export default async function StaffPage() {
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
  const canViewWorkspacePeople = access.canManageTeams || access.canManageWorkspace || access.role === 'owner' || access.role === 'admin';

  const [{ data: memberships }, { data: profiles }, { data: teams }, { data: teamMemberships }] = await Promise.all([
    workspaceId && canViewWorkspacePeople
      ? admin
          .from('workspace_members')
          .select('user_id,role,status')
          .eq('workspace_id', workspaceId)
          .eq('status', 'active')
      : Promise.resolve({ data: [] as any[] }),
    canViewWorkspacePeople
      ? admin.from('profiles').select('id,full_name')
      : Promise.resolve({ data: [] as any[] }),
    workspaceId && canViewWorkspacePeople
      ? admin.from('teams').select('id,name,manager_id').eq('workspace_id', workspaceId)
      : Promise.resolve({ data: [] as any[] }),
    workspaceId && canViewWorkspacePeople
      ? admin.from('team_members').select('team_id,user_id,role')
      : Promise.resolve({ data: [] as any[] }),
  ]);

  const memberList = memberships || [];
  const profileMap = new Map((profiles || []).map((profile) => [profile.id, profile]));
  const teamList = teams || [];
  const allTeamMemberships = teamMemberships || [];
  const authUsers = canViewWorkspacePeople
    ? await Promise.all(
        memberList.map(async (member) => {
          const result = await admin.auth.admin.getUserById(member.user_id);
          return result.data.user || null;
        })
      )
    : [];
  const authUserMap = new Map(authUsers.filter(Boolean).map((authUser) => [authUser!.id, authUser!]));

  const members = memberList
    .map((membership) => {
      const profile = profileMap.get(membership.user_id);
      const authUser = authUserMap.get(membership.user_id);
      const email = authUser?.email || '';
      const displayName =
        profile?.full_name ||
        authUser?.user_metadata?.full_name ||
        authUser?.user_metadata?.name ||
        (email ? email.split('@')[0] : '') ||
        'Workspace member';
      const assignedTeams = allTeamMemberships
        .filter((teamMembership) => teamMembership.user_id === membership.user_id)
        .map((teamMembership) => teamList.find((team) => team.id === teamMembership.team_id)?.name)
        .filter(Boolean) as string[];
      const manages = teamList.filter((team) => team.manager_id === membership.user_id).map((team) => team.name);

      return {
        ...membership,
        displayName,
        email,
        assignedTeams,
        manages,
      };
    })
    .sort((a, b) => {
      const roleDelta = (ROLE_ORDER[a.role] ?? 99) - (ROLE_ORDER[b.role] ?? 99);
      if (roleDelta !== 0) return roleDelta;
      return a.displayName.localeCompare(b.displayName);
    });

  return (
    <div className="mx-auto min-h-screen max-w-6xl bg-background p-8">
      <header className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-4xl font-semibold tracking-tight text-[#2a3439]">Team People</h1>
          <p className="mt-2 max-w-2xl text-base font-medium text-[#566166]">
            This directory shows everyone connected to the company workspace, from founder and admins to managers and members.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/management/teams" className="flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-medium text-[#455f87] shadow-sm ring-1 ring-[rgba(169,180,185,0.16)] transition-colors hover:bg-[#f0f4f7]">
            <UserPlus className="h-4 w-4" /> Manage Teams
          </Link>
        </div>
      </header>

      <section className="mb-8 grid gap-4 md:grid-cols-3">
        <div className="rounded-[1.75rem] border border-slate-200 bg-white p-6 shadow-sm">
          <Users className="h-6 w-6 text-accent" />
          <h2 className="mt-4 text-lg font-bold text-navy">People In Workspace</h2>
          <p className="mt-2 text-3xl font-bold text-navy">{members.length}</p>
          <p className="mt-2 text-sm leading-7 text-slate-600">Everyone currently connected to this company workspace.</p>
        </div>
        <div className="rounded-[1.75rem] border border-slate-200 bg-white p-6 shadow-sm">
          <Crown className="h-6 w-6 text-accent" />
          <h2 className="mt-4 text-lg font-bold text-navy">Leadership</h2>
          <p className="mt-2 text-3xl font-bold text-navy">
            {members.filter((member) => ['owner', 'admin', 'manager'].includes(member.role)).length}
          </p>
          <p className="mt-2 text-sm leading-7 text-slate-600">Founder, admins, and managers currently available in the workspace.</p>
        </div>
        <div className="rounded-[1.75rem] border border-slate-200 bg-white p-6 shadow-sm">
          <ShieldCheck className="h-6 w-6 text-accent" />
          <h2 className="mt-4 text-lg font-bold text-navy">Assigned Teams</h2>
          <p className="mt-2 text-3xl font-bold text-navy">
            {members.filter((member) => member.assignedTeams.length > 0 || member.manages.length > 0).length}
          </p>
          <p className="mt-2 text-sm leading-7 text-slate-600">People already attached to a team or managing one.</p>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {members.length === 0 ? (
          <div className="rounded-2xl bg-white p-12 text-center shadow-sm ring-1 ring-[rgba(169,180,185,0.12)]">
            <UserPlus className="mx-auto mb-4 h-12 w-12 text-slate-300" />
            <h2 className="text-lg font-bold text-navy">No workspace members yet</h2>
            <p className="mb-6 text-sm text-slate-500">Invite people from the teams page to start building your member directory.</p>
            <Link href="/management/teams" className="inline-flex rounded-lg bg-accent px-6 py-2 text-sm font-bold text-white transition-opacity hover:opacity-90">
              Open Team Setup
            </Link>
          </div>
        ) : (
          members.map((member) => (
            <div key={member.user_id} className="rounded-[1.75rem] bg-white p-6 shadow-sm ring-1 ring-[rgba(169,180,185,0.12)]">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-lg font-semibold text-[#2a3439]">{member.displayName}</h2>
                  <p className="mt-1 text-sm text-slate-400">{member.email || 'Email not available'}</p>
                  <p className="mt-2 text-sm text-slate-500">Workspace role: {getRoleLabel(member.role)}</p>
                </div>
                <span className="rounded-full bg-[#edf2f7] px-3 py-1 text-xs font-semibold text-[#455f87]">{member.status}</span>
              </div>
              <div className="mt-4 space-y-2 text-sm text-slate-600">
                <p>
                  {member.manages.length > 0
                    ? `Manages: ${member.manages.join(', ')}`
                    : 'No team manager assignment yet.'}
                </p>
                <p>
                  {member.assignedTeams.length > 0
                    ? `Teams: ${member.assignedTeams.join(', ')}`
                    : 'Not assigned to a team yet.'}
                </p>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
