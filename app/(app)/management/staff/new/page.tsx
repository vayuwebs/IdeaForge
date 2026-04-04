import { addStaff } from './actions'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { safeSelectList } from '@/lib/supabase-schema'
import SubmitButton from '@/components/ui/submit-button'

export default async function NewStaffPage() {
  const supabase = createClient()
  const teams = await safeSelectList(
    supabase
      .from('teams')
      .select('id,name,department')
      .order('name', { ascending: true })
  )

  return (
    <div className="mx-auto min-h-screen max-w-2xl bg-background p-8">
      <header className="mb-8">
        <h1 className="text-4xl font-semibold tracking-tight text-[#2a3439]">Add New Member</h1>
        <p className="mt-2 max-w-xl text-base font-medium text-[#566166]">
          Create a new staff profile with clearer role and department details so the directory stays useful as the team grows.
        </p>
      </header>

      <form action={addStaff} className="space-y-5 rounded-[1.5rem] bg-white p-8 shadow-sm ring-1 ring-[rgba(169,180,185,0.12)]">
        <div className="rounded-2xl bg-[#f7f4ee] p-4 text-sm leading-7 text-[#566166] ring-1 ring-[rgba(169,180,185,0.1)]">
          Add the member’s core identity, role, and department so they appear correctly in the team insights and directory filters.
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-[#2a3439]" htmlFor="fullName">Full Name</label>
          <input required name="fullName" type="text" className="w-full rounded-2xl bg-[#f0f4f7] px-4 py-3 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15" placeholder="Jane Doe" />
        </div>
        
        <div>
          <label className="mb-2 block text-sm font-medium text-[#2a3439]" htmlFor="email">Email</label>
          <input required name="email" type="email" className="w-full rounded-2xl bg-[#f0f4f7] px-4 py-3 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15" placeholder="jane@example.com" />
        </div>
        
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="mb-2 block text-sm font-medium text-[#2a3439]" htmlFor="role">Role</label>
            <input required name="role" type="text" className="w-full rounded-2xl bg-[#f0f4f7] px-4 py-3 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15" placeholder="Lead Developer" />
            <p className="mt-2 text-xs text-slate-500">Examples: Founder, Product Designer, Operations Manager, Sales Lead</p>
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium text-[#2a3439]" htmlFor="department">Department / Format</label>
            <input required name="department" type="text" className="w-full rounded-2xl bg-[#f0f4f7] px-4 py-3 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15" placeholder="Engineering" />
            <p className="mt-2 text-xs text-slate-500">Use stable labels like Engineering, Product, Finance, Operations, or Marketing</p>
          </div>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-[#2a3439]" htmlFor="teamId">Team Assignment</label>
          <select name="teamId" defaultValue="" className="w-full rounded-2xl bg-[#f0f4f7] px-4 py-3 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15">
            <option value="">Works independently</option>
            {teams.map((team) => (
              <option key={team.id} value={team.id}>
                {team.name}{team.department ? ` · ${team.department}` : ''}
              </option>
            ))}
          </select>
          <p className="mt-2 text-xs text-slate-500">Leave this as independent if the person should not be attached to a team right now.</p>
        </div>

        <div className="flex justify-end gap-3 pt-4">
          <Link href="/management/staff" className="rounded-xl px-4 py-2.5 text-sm font-medium text-[#566166] transition-colors hover:bg-[#f0f4f7]">
            Cancel
          </Link>
          <SubmitButton
            label="Save Member"
            pendingLabel="Saving..."
            className="rounded-xl bg-[#455f87] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#39537a] disabled:cursor-not-allowed disabled:opacity-60"
          />
        </div>
      </form>
    </div>
  )
}
