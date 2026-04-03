import { CheckCircle2, Circle, Clock, Plus, Filter, MoreHorizontal } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import Link from 'next/link';

export default async function TasksPage() {
  const supabase = createClient();
  const { data: tasksList } = await supabase
    .from('tasks')
    .select('*')
    .order('created_at', { ascending: false });

  const tasks = tasksList || [];

  const columns = [
    { title: 'To Do', id: 'todo' },
    { title: 'In Progress', id: 'in_progress' },
    { title: 'In Review', id: 'review' },
    { title: 'Done', id: 'done' },
  ];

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

      <div className="flex-1 overflow-x-auto flex gap-6 pb-8 snap-x snap-mandatory">
        {columns.map(col => {
          const colTasks = tasks.filter(t => t.status === col.id) || [];
          
          return (
            <div key={col.id} className="w-80 shrink-0 flex flex-col snap-center">
              <div className="flex items-center justify-between mb-4 px-1">
                <h3 className="font-bold text-navy flex items-center gap-2">
                  {col.title} <span className="bg-slate-200 text-slate-600 text-xs px-2 py-0.5 rounded-full">{colTasks.length}</span>
                </h3>
                <button className="text-slate-400 hover:text-navy"><MoreHorizontal className="w-4 h-4" /></button>
              </div>
              
              <div className="flex-1 bg-slate-50 rounded-2xl border border-slate-100 p-3 space-y-3">
                {colTasks.map((t) => (
                  <div key={t.id} className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 hover:border-accent/40 hover:shadow-md cursor-grab transition-all">
                    <div className="flex justify-between items-start mb-2">
                      <span className={`text-[10px] font-bold uppercase tracking-widest px-2 py-1 rounded-md ${t.ai_risk_flag ? 'text-red-500 bg-red-50' : 'text-accent bg-blue-50'}`}>
                        {t.ai_risk_flag ? 'At Risk' : t.priority || 'Normal'}
                      </span>
                      {col.id === 'done' ? <CheckCircle2 className="w-4 h-4 text-green-500" /> : <Circle className="w-4 h-4 text-slate-300" />}
                    </div>
                    <h4 className="font-bold text-navy text-sm mb-2 leading-snug">{t.title}</h4>
                    {t.description && <p className="text-xs text-slate-500 line-clamp-2">{t.description}</p>}
                    <div className="flex items-center justify-between mt-4 border-t border-slate-50 pt-3">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-orange-500">
                        <Clock className="w-3.5 h-3.5" /> Due {t.due_date ? new Date(t.due_date).toLocaleDateString() : 'N/A'}
                      </div>
                      <div className="w-6 h-6 rounded-full bg-slate-200 border-2 border-white flex items-center justify-center text-[8px] font-bold">
                        {/* Mock Avatar */}
                      </div>
                    </div>
                  </div>
                ))}
                
                <Link href="/management/tasks/new" className="w-full py-3 text-slate-400 hover:bg-white hover:text-navy hover:shadow-sm text-sm font-bold rounded-xl flex items-center gap-2 justify-center transition-all">
                  <Plus className="w-4 h-4" /> Add Card
                </Link>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  );
}
