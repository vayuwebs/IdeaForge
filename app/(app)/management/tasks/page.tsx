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
    <div className="p-8 h-screen flex flex-col bg-bg overflow-hidden">
      <header className="flex justify-between items-center mb-8 shrink-0">
        <div>
          <h1 className="text-3xl font-extrabold text-navy tracking-tight">Project Tasks</h1>
          <p className="text-slate-500 mt-2 font-medium">Track progress across all active modules.</p>
        </div>
        <div className="flex gap-3">
          <button className="bg-white border border-slate-200 text-navy px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 hover:bg-slate-50 transition-colors">
            <Filter className="w-4 h-4" /> Filter
          </button>
          <Link href="/management/tasks/new" className="bg-accent text-white px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 hover:opacity-90 transition-opacity">
            <Plus className="w-4 h-4" /> New Task
          </Link>
        </div>
      </header>
      <TasksBoardClient tasks={tasks} />
    </div>
  );
}
