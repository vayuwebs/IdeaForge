import { UserPlus } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import Link from 'next/link';
import StaffDirectoryClient from '@/components/staff/StaffDirectoryClient';

export default async function StaffPage() {
  const supabase = createClient();
  const [{ data: staffList }, { data: teamsList }, { data: teamMembershipsList }] = await Promise.all([
    supabase
    .from('staff')
    .select('*')
      .order('created_at', { ascending: false }),
    supabase
      .from('teams')
      .select('*')
      .order('created_at', { ascending: false }),
    supabase
      .from('team_members')
      .select('*')
      .order('created_at', { ascending: false }),
  ]);

  const staff = staffList || [];
  const teams = teamsList || [];
  const teamMemberships = teamMembershipsList || [];

  return (
    <div className="mx-auto min-h-screen max-w-6xl bg-background p-8">
      <header className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-4xl font-semibold tracking-tight text-[#2a3439]">Staff Directory</h1>
          <p className="mt-2 max-w-2xl text-base font-medium text-[#566166]">
            Manage team members with stronger visibility into roles, departments, and contact coverage, while keeping the same calm workspace language.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/management/staff/teams/new" className="flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-medium text-[#455f87] shadow-sm ring-1 ring-[rgba(169,180,185,0.16)] transition-colors hover:bg-[#f0f4f7]">
            <UserPlus className="w-4 h-4" /> New Team
          </Link>
          <Link href="/management/staff/new" className="flex items-center gap-2 rounded-xl bg-[#455f87] px-4 py-2.5 text-sm font-medium text-white shadow-[0_18px_36px_rgba(69,95,135,0.16)] transition-opacity hover:bg-[#39537a]">
            <UserPlus className="w-4 h-4" /> Add Member
          </Link>
        </div>
      </header>

      {staff.length === 0 ? (
        <div className="rounded-2xl bg-white p-12 text-center shadow-sm ring-1 ring-[rgba(169,180,185,0.12)]">
          <UserPlus className="w-12 h-12 text-slate-300 mx-auto mb-4" />
          <h2 className="text-lg font-bold text-navy">No staff members yet</h2>
          <p className="text-slate-500 mb-6 text-sm">Get started by adding your first team member.</p>
          <Link href="/management/staff/new" className="inline-flex bg-accent text-white px-6 py-2 rounded-lg text-sm font-bold hover:opacity-90 transition-opacity">
            Add First Member
          </Link>
        </div>
      ) : (
        <StaffDirectoryClient staff={staff} teams={teams} teamMemberships={teamMemberships} />
      )}
    </div>
  );
}
