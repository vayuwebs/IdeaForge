import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { createTeam } from '../../actions'
import { safeSelectList } from '@/lib/supabase-schema'
import SubmitButton from '@/components/ui/submit-button'

export default async function NewTeamPage() {
  const supabase = createClient()
  const staff = await safeSelectList(
    supabase
      .from('staff')
      .select('id,full_name,role,department')
      .order('full_name', { ascending: true })
  )

  return (
    <div className="mx-auto min-h-screen max-w-3xl bg-background p-8">
      <header className="mb-8">
        <h1 className="text-4xl font-semibold tracking-tight text-[#2a3439]">Create Team</h1>
        <p className="mt-2 max-w-2xl text-base font-medium text-[#566166]">
          Build a structured team with a clear manager, a department anchor, and a visible member list for task assignment.
        </p>
      </header>

      <form action={createTeam} className="space-y-5 rounded-[1.5rem] bg-white p-8 shadow-sm ring-1 ring-[rgba(169,180,185,0.12)]">
        <div className="rounded-2xl bg-[#f7f4ee] p-4 text-sm leading-7 text-[#566166] ring-1 ring-[rgba(169,180,185,0.1)]">
          Every team needs a manager. The selected manager will automatically be added as a team member even if you do not tick them again below.
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm font-medium text-[#2a3439]" htmlFor="name">Team Name</label>
            <input required name="name" type="text" placeholder="Growth Team" className="w-full rounded-2xl bg-[#f0f4f7] px-4 py-3 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15" />
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium text-[#2a3439]" htmlFor="department">Department</label>
            <input name="department" type="text" placeholder="Marketing" className="w-full rounded-2xl bg-[#f0f4f7] px-4 py-3 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15" />
          </div>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-[#2a3439]" htmlFor="managerStaffId">Manager</label>
          <select required name="managerStaffId" defaultValue="" className="w-full rounded-2xl bg-[#f0f4f7] px-4 py-3 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15">
            <option value="" disabled>Select a manager</option>
            {staff.map((member) => (
              <option key={member.id} value={member.id}>
                {member.full_name}{member.role ? ` · ${member.role}` : ''}{member.department ? ` · ${member.department}` : ''}
              </option>
            ))}
          </select>
        </div>

        <div>
          <p className="mb-3 block text-sm font-medium text-[#2a3439]">Team Members</p>
          <div className="grid max-h-80 grid-cols-1 gap-3 overflow-y-auto rounded-2xl bg-[#f0f4f7] p-4 ring-1 ring-[rgba(169,180,185,0.08)]">
            {staff.length === 0 ? (
              <div className="rounded-xl bg-white px-4 py-3 text-sm text-slate-500">
                Add staff members first before creating a team.
              </div>
            ) : (
              staff.map((member) => (
                <label key={member.id} className="flex items-start gap-3 rounded-xl bg-white px-4 py-3 text-sm text-[#2a3439] ring-1 ring-[rgba(169,180,185,0.08)]">
                  <input name="memberIds" type="checkbox" value={member.id} className="mt-1 h-4 w-4 rounded border-slate-300 text-[#455f87] focus:ring-[#455f87]" />
                  <span>
                    <span className="block font-medium">{member.full_name}</span>
                    <span className="mt-1 block text-xs text-slate-500">
                      {member.role || 'Team Member'}{member.department ? ` · ${member.department}` : ''}
                    </span>
                  </span>
                </label>
              ))
            )}
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-4">
          <Link href="/management/staff" className="rounded-xl px-4 py-2.5 text-sm font-medium text-[#566166] transition-colors hover:bg-[#f0f4f7]">
            Cancel
          </Link>
          <SubmitButton
            label="Save Team"
            pendingLabel="Saving..."
            disabled={staff.length === 0}
            className="rounded-xl bg-[#455f87] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#39537a] disabled:cursor-not-allowed disabled:opacity-50"
          />
        </div>
      </form>
    </div>
  )
}
