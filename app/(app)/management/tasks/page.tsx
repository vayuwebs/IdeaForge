import { Plus, Filter } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import Link from 'next/link';
import TasksBoardClient from '@/components/tasks/TasksBoardClient';

export default async function TasksPage() {
  const supabase = createClient();
  const { data: tasksList } = await supabase
    .from('tasks')
    .select('*')
    .order('created_at', { ascending: false });

  const tasks = tasksList || [];

  return (
    <div className="flex min-h-screen flex-col overflow-hidden">
      <header className="shell-card mb-6 flex shrink-0 flex-col justify-between gap-5 rounded-[32px] p-6 md:flex-row md:items-end md:p-8">
        <div className="max-w-2xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-400">Execution board</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-[-0.05em] text-slate-950 md:text-5xl">Project Tasks</h1>
          <p className="mt-3 text-sm font-medium leading-6 text-slate-500 md:text-base">Track progress across active modules with clearer status lanes, urgency, and movement controls.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-navy transition-colors hover:bg-slate-50">
            <Filter className="h-4 w-4" /> Filter
          </button>
          <Link href="/management/tasks/new" className="inline-flex items-center gap-2 rounded-full bg-slate-950 px-4 py-2.5 text-sm font-bold text-white transition-opacity hover:opacity-90">
            <Plus className="h-4 w-4" /> New Task
          </Link>
        </div>
      </header>
      <TasksBoardClient tasks={tasks} />
    </div>
  );
}
