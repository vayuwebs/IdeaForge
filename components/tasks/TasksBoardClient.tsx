"use client";

import { CheckCircle2, Circle, Clock, Plus, MoreHorizontal, ChevronLeft, ChevronRight, Trash2, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

type TaskRecord = {
  id: string;
  title: string;
  description?: string | null;
  status?: string | null;
  priority?: string | null;
  due_date?: string | null;
  ai_risk_flag?: boolean | null;
};

const columns = [
  { title: 'To Do', id: 'todo' },
  { title: 'In Progress', id: 'in_progress' },
  { title: 'In Review', id: 'review' },
  { title: 'Done', id: 'done' },
] as const;

function formatDueDate(value: string | null | undefined) {
  if (!value) {
    return 'N/A';
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return 'N/A';
  }

  return date.toISOString().slice(0, 10);
}

export default function TasksBoardClient({ tasks }: { tasks: TaskRecord[] }) {
  const router = useRouter();
  const [localTasks, setLocalTasks] = useState(tasks);
  const [busyTaskId, setBusyTaskId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    setLocalTasks(tasks);
  }, [tasks]);

  const moveTask = async (taskId: string, status: string) => {
    setBusyTaskId(taskId);
    setErrorMessage(null);
    const previousTasks = localTasks;
    setLocalTasks((current) =>
      current.map((task) => (task.id === taskId ? { ...task, status } : task))
    );
    try {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error || 'Failed to update task.');
      router.refresh();
    } catch (error: any) {
      setLocalTasks(previousTasks);
      setErrorMessage(error.message || 'Failed to update task.');
    } finally {
      setBusyTaskId(null);
    }
  };

  const deleteTask = async (taskId: string) => {
    setBusyTaskId(taskId);
    setErrorMessage(null);
    const previousTasks = localTasks;
    setLocalTasks((current) => current.filter((task) => task.id !== taskId));
    try {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error || 'Failed to delete task.');
      router.refresh();
    } catch (error: any) {
      setLocalTasks(previousTasks);
      setErrorMessage(error.message || 'Failed to delete task.');
    } finally {
      setBusyTaskId(null);
    }
  };

  return (
    <>
      {errorMessage && (
        <div className="mb-4 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {errorMessage}
        </div>
      )}

      <div className="flex-1 overflow-x-auto flex gap-6 pb-8 snap-x snap-mandatory">
        {columns.map((col, columnIndex) => {
          const colTasks = localTasks.filter((task) => task.status === col.id) || [];

          return (
            <div key={col.id} className="w-80 shrink-0 flex flex-col snap-center">
              <div className="flex items-center justify-between mb-4 px-1">
                <h3 className="font-bold text-navy flex items-center gap-2">
                  {col.title}{' '}
                  <span className="bg-slate-200 text-slate-600 text-xs px-2 py-0.5 rounded-full">{colTasks.length}</span>
                </h3>
                <button className="text-slate-400 hover:text-navy">
                  <MoreHorizontal className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 bg-slate-50 rounded-2xl border border-slate-100 p-3 space-y-3">
                {colTasks.map((task) => {
                  const isBusy = busyTaskId === task.id;

                  return (
                    <div key={task.id} className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 hover:border-accent/40 hover:shadow-md transition-all">
                      <div className="flex justify-between items-start mb-2">
                        <span className={`text-[10px] font-bold uppercase tracking-widest px-2 py-1 rounded-md ${task.ai_risk_flag ? 'text-red-500 bg-red-50' : 'text-accent bg-blue-50'}`}>
                          {task.ai_risk_flag ? 'At Risk' : task.priority || 'Normal'}
                        </span>
                        {col.id === 'done' ? <CheckCircle2 className="w-4 h-4 text-green-500" /> : <Circle className="w-4 h-4 text-slate-300" />}
                      </div>

                      <h4 className="font-bold text-navy text-sm mb-2 leading-snug">{task.title}</h4>
                      {task.description && <p className="text-xs text-slate-500 line-clamp-2">{task.description}</p>}

                      <div className="flex items-center justify-between mt-4 border-t border-slate-50 pt-3">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-orange-500">
                          <Clock className="w-3.5 h-3.5" /> Due {formatDueDate(task.due_date)}
                      </div>
                        {isBusy && <Loader2 className="w-4 h-4 animate-spin text-accent" />}
                      </div>

                      <div className="mt-4 flex items-center justify-between gap-2">
                        <div className="flex gap-2">
                          <button
                            onClick={() => moveTask(task.id, columns[columnIndex - 1].id)}
                            disabled={isBusy || columnIndex === 0}
                            className="rounded-lg border border-slate-200 px-2 py-1 text-xs font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                          >
                            <ChevronLeft className="w-3 h-3" />
                          </button>
                          <button
                            onClick={() => moveTask(task.id, columns[columnIndex + 1].id)}
                            disabled={isBusy || columnIndex === columns.length - 1}
                            className="rounded-lg border border-slate-200 px-2 py-1 text-xs font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                          >
                            <ChevronRight className="w-3 h-3" />
                          </button>
                        </div>

                        <button
                          onClick={() => deleteTask(task.id)}
                          disabled={isBusy}
                          className="rounded-lg border border-red-100 px-2 py-1 text-xs font-bold text-red-600 hover:bg-red-50 disabled:opacity-40"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}

                <Link href="/management/tasks/new" className="w-full py-3 text-slate-400 hover:bg-white hover:text-navy hover:shadow-sm text-sm font-bold rounded-xl flex items-center gap-2 justify-center transition-all">
                  <Plus className="w-4 h-4" /> Add Card
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
