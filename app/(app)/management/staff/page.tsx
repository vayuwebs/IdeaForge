import Link from 'next/link';
import { UserPlus } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase-admin';
import { syncUserWorkspaceAccess } from '@/lib/invitations';
import { getActiveWorkspaceId } from '@/lib/workspaces';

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
  const workspaceId = await getActiveWorkspaceId(supabase, user.id);

  const [{ data: memberships }, { data: profiles }, { data: teams }] = await Promise.all([
    workspaceId
      ? supabase
          .from('workspace_members')
          .select('user_id,role,status')
          .eq('workspace_id', workspaceId)
          .eq('status', 'active')
      : Promise.resolve({ data: [] as any[] }),
    supabase.from('profiles').select('id,full_name'),
    workspaceId
      ? supabase.from('teams').select('id,name,manager_id').eq('workspace_id', workspaceId)
      : Promise.resolve({ data: [] as any[] }),
  ]);

  const profileMap = new Map((profiles || []).map((profile) => [profile.id, profile]));
  const members = (memberships || []).map((membership) => ({
    ...membership,
    profile: profileMap.get(membership.user_id),
    manages: (teams || []).filter((team) => team.manager_id === membership.user_id).map((team) => team.name),
  }));

  return (
    <div className="mx-auto min-h-screen max-w-6xl bg-background p-8">
      <header className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-4xl font-semibold tracking-tight text-[#2a3439]">Workspace Members</h1>
          <p className="mt-2 max-w-2xl text-base font-medium text-[#566166]">
            This directory now reflects authenticated workspace members and their current workspace roles.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/management/teams" className="flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-medium text-[#455f87] shadow-sm ring-1 ring-[rgba(169,180,185,0.16)] transition-colors hover:bg-[#f0f4f7]">
            <UserPlus className="w-4 h-4" /> Manage Teams
          </Link>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {members.length === 0 ? (
          <div className="rounded-2xl bg-white p-12 text-center shadow-sm ring-1 ring-[rgba(169,180,185,0.12)]">
            <UserPlus className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <h2 className="text-lg font-bold text-navy">No workspace members yet</h2>
            <p className="text-slate-500 mb-6 text-sm">Invite people from the teams page to start building your member directory.</p>
            <Link href="/management/teams" className="inline-flex bg-accent text-white px-6 py-2 rounded-lg text-sm font-bold hover:opacity-90 transition-opacity">
              Open Team Setup
            </Link>
          </div>
        ) : (
          members.map((member) => (
            <div key={member.user_id} className="rounded-[1.75rem] bg-white p-6 shadow-sm ring-1 ring-[rgba(169,180,185,0.12)]">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-lg font-semibold text-[#2a3439]">{member.profile?.full_name || member.user_id}</h2>
                  <p className="mt-1 text-sm text-slate-500">Workspace role: {member.role}</p>
                </div>
                <span className="rounded-full bg-[#edf2f7] px-3 py-1 text-xs font-semibold text-[#455f87]">{member.status}</span>
              </div>
              <div className="mt-4 text-sm text-slate-600">
                {member.manages.length > 0 ? `Manages: ${member.manages.join(', ')}` : 'No manager assignment yet.'}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
