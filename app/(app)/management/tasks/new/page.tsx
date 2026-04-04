import { addTask } from './actions'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import TaskAssignmentFields from '@/components/tasks/TaskAssignmentFields'

export default async function NewTaskPage() {
  const supabase = createClient()
  const [{ data: staffList }, { data: teamsList }, { data: teamMembershipsList }] = await Promise.all([
    supabase
      .from('staff')
      .select('id,full_name,role')
      .order('full_name', { ascending: true }),
    supabase
      .from('teams')
      .select('id,name,department')
      .order('name', { ascending: true }),
    supabase
      .from('team_members')
      .select('team_id,staff_id'),
  ])

  const staff = staffList || []
  const teams = teamsList || []
  const teamMemberships = teamMembershipsList || []

  return (
    <div className="mx-auto min-h-screen max-w-2xl bg-background p-8">
      <header className="mb-8">
        <h1 className="text-4xl font-semibold tracking-tight text-[#2a3439]">Add New Task</h1>
        <p className="mt-2 max-w-xl text-base font-medium text-[#566166]">
          Create a structured task with clear priority and timing so the board, urgency signals, and planning summaries stay useful.
        </p>
      </header>

      <form action={addTask} className="space-y-5 rounded-[1.5rem] bg-white p-8 shadow-sm ring-1 ring-[rgba(169,180,185,0.12)]">
        <div className="rounded-2xl bg-[#f7f4ee] p-4 text-sm leading-7 text-[#566166] ring-1 ring-[rgba(169,180,185,0.1)]">
          Use concise titles, short descriptions, and realistic due dates. That makes the task board much easier to prioritize at a glance.
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-[#2a3439]" htmlFor="title">Title</label>
          <input required name="title" type="text" className="w-full rounded-2xl bg-[#f0f4f7] px-4 py-3 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15" placeholder="Implement new feature" />
        </div>
        
        <div>
          <label className="mb-2 block text-sm font-medium text-[#2a3439]" htmlFor="description">Description</label>
          <textarea name="description" rows={3} className="w-full rounded-2xl bg-[#f0f4f7] px-4 py-3 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15" placeholder="Task details here..." />
        </div>
        
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="mb-2 block text-sm font-medium text-[#2a3439]" htmlFor="status">Status</label>
            <select name="status" className="w-full rounded-2xl bg-[#f0f4f7] px-4 py-3 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15">
              <option value="todo">To Do</option>
              <option value="in_progress">In Progress</option>
              <option value="review">In Review</option>
              <option value="done">Done</option>
            </select>
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium text-[#2a3439]" htmlFor="priority">Priority</label>
            <select name="priority" className="w-full rounded-2xl bg-[#f0f4f7] px-4 py-3 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15">
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
            <p className="mt-2 text-xs text-slate-500">Reserve high priority for work that genuinely needs immediate focus.</p>
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium text-[#2a3439]" htmlFor="dueDate">Due Date</label>
            <input name="dueDate" type="date" className="w-full rounded-2xl bg-[#f0f4f7] px-4 py-3 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15" />
          </div>
        </div>

        <TaskAssignmentFields
          staff={staff}
          teams={teams}
          teamMemberships={teamMemberships}
        />

        <div className="flex justify-end gap-3 pt-4">
          <Link href="/management/tasks" className="rounded-xl px-4 py-2.5 text-sm font-medium text-[#566166] transition-colors hover:bg-[#f0f4f7]">
            Cancel
          </Link>
          <button type="submit" className="rounded-xl bg-[#455f87] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#39537a]">
            Save Task
          </button>
        </div>
      </form>
    </div>
  )
}
