import { Plus } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import Link from 'next/link';
import TasksOverviewClient from '@/components/tasks/TasksOverviewClient';

export default async function TasksPage() {
  const supabase = createClient();
  const [{ data: tasksList }, { data: staffList }, { data: teamsList }] = await Promise.all([
    supabase
      .from('tasks')
      .select('*')
      .order('created_at', { ascending: false }),
    supabase
      .from('staff')
      .select('id,full_name')
      .order('full_name', { ascending: true }),
    supabase
      .from('teams')
      .select('id,name')
      .order('name', { ascending: true }),
  ]);

  const tasks = tasksList || [];
  const staff = staffList || [];
  const teams = teamsList || [];

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-background p-8">
      <header className="mb-8 flex shrink-0 items-end justify-between">
        <div>
          <h1 className="text-4xl font-semibold tracking-tight text-[#2a3439]">Project Tasks</h1>
          <p className="mt-2 max-w-2xl text-base font-medium text-[#566166]">
            Track execution across active initiatives with clearer urgency signals, workload visibility, and a calmer planning view.
          </p>
        </div>
        <Link href="/management/tasks/new" className="flex items-center gap-2 rounded-xl bg-[#455f87] px-4 py-2.5 text-sm font-medium text-white shadow-[0_18px_36px_rgba(69,95,135,0.16)] transition-opacity hover:bg-[#39537a]">
          <Plus className="w-4 h-4" /> New Task
        </Link>
      </header>
      <TasksOverviewClient tasks={tasks} staff={staff} teams={teams} />
    </div>
  );
}
