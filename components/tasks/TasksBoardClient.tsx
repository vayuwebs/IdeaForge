"use client";

import { CheckCircle2, Circle, Clock, Plus, MoreHorizontal, ChevronLeft, ChevronRight, Trash2, Loader2, PencilLine } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { getTaskAssignmentLabel } from '@/lib/task-assignment';
import { withReturnTo } from '@/lib/return-to';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

type TaskRecord = {
  id: string;
  title: string;
  description?: string | null;
  status?: string | null;
  priority?: string | null;
  due_date?: string | null;
  ai_risk_flag?: boolean | null;
  assignment_type?: string | null;
  assigned_to?: string | null;
  assigned_team_id?: string | null;
};

type TaskFormState = {
  title: string;
  description: string;
  status: string;
  priority: string;
  dueDate: string;
};

const columns = [
  { title: 'To Do', id: 'todo' },
  { title: 'In Progress', id: 'in_progress' },
  { title: 'In Review', id: 'review' },
  { title: 'Done', id: 'done' },
] as const;

function formatDueDate(value: string | null | undefined) {
  if (!value) return 'N/A';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'N/A';
  return date.toISOString().slice(0, 10);
}

function buildTaskFormState(task: TaskRecord): TaskFormState {
  return {
    title: task.title || '',
    description: task.description || '',
    status: task.status || 'todo',
    priority: task.priority || 'medium',
    dueDate: task.due_date ? formatDueDate(task.due_date) : '',
  };
}

export default function TasksBoardClient({
  tasks,
  staffNamesById = {},
  teamNamesById = {},
  canCreateTasks,
  updatableTaskIds,
  deletableTaskIds,
}: {
  tasks: TaskRecord[];
  staffNamesById?: Record<string, string>;
  teamNamesById?: Record<string, string>;
  canCreateTasks: boolean;
  updatableTaskIds: string[];
  deletableTaskIds: string[];
}) {
  const router = useRouter();
  const [localTasks, setLocalTasks] = useState(tasks);
  const [busyTaskId, setBusyTaskId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [selectedTask, setSelectedTask] = useState<TaskRecord | null>(null);
  const [editForm, setEditForm] = useState<TaskFormState | null>(null);
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  // Drag and drop state
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dragOverTaskId, setDragOverTaskId] = useState<string | null>(null);
  const [dragOverColumnId, setDragOverColumnId] = useState<string | null>(null);

  useEffect(() => {
    setLocalTasks(tasks);
  }, [tasks]);

  const updatableTaskIdSet = useMemo(() => new Set(updatableTaskIds), [updatableTaskIds]);
  const deletableTaskIdSet = useMemo(() => new Set(deletableTaskIds), [deletableTaskIds]);

  const selectedAssignmentLabel = useMemo(() => {
    if (!selectedTask) return '';
    return getTaskAssignmentLabel(selectedTask, { staffNamesById, teamNamesById });
  }, [selectedTask, staffNamesById, teamNamesById]);

  const openEditDialog = (task: TaskRecord) => {
    if (!updatableTaskIdSet.has(task.id)) {
      return;
    }

    setSelectedTask(task);
    setEditForm(buildTaskFormState(task));
    setErrorMessage(null);
  };

  const closeEditDialog = () => {
    if (isSavingEdit) return;
    setSelectedTask(null);
    setEditForm(null);
  };

  const moveTask = async (taskId: string, status: string) => {
    if (!updatableTaskIdSet.has(taskId)) {
      setErrorMessage('You do not have permission to move this task.');
      return;
    }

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

  const saveTaskEdits = async () => {
    if (!selectedTask || !editForm) return;

    const trimmedTitle = editForm.title.trim();
    if (!trimmedTitle) {
      setErrorMessage('Task title is required.');
      return;
    }

    setIsSavingEdit(true);
    setBusyTaskId(selectedTask.id);
    setErrorMessage(null);

    const previousTasks = localTasks;
    const optimisticTask = {
      ...selectedTask,
      title: trimmedTitle,
      description: editForm.description.trim() || null,
      status: editForm.status,
      priority: editForm.priority,
      due_date: editForm.dueDate || null,
    };

    setLocalTasks((current) =>
      current.map((task) => (task.id === selectedTask.id ? optimisticTask : task))
    );

    try {
      const res = await fetch('/api/tasks', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: selectedTask.id,
          title: trimmedTitle,
          description: editForm.description,
          status: editForm.status,
          priority: editForm.priority,
          dueDate: editForm.dueDate || null,
        }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error || 'Failed to update task.');
      setSelectedTask(data.task);
      setEditForm(buildTaskFormState(data.task));
      router.refresh();
      closeEditDialog();
    } catch (error: any) {
      setLocalTasks(previousTasks);
      setErrorMessage(error.message || 'Failed to update task.');
    } finally {
      setIsSavingEdit(false);
      setBusyTaskId(null);
    }
  };

  const deleteTask = async (taskId: string) => {
    if (!deletableTaskIdSet.has(taskId)) {
      setErrorMessage('You do not have permission to delete this task.');
      return;
    }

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
      if (selectedTask?.id === taskId) {
        closeEditDialog();
      }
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

      <div className="flex min-w-0 max-w-full gap-4 overflow-x-auto pb-6 sm:gap-6">
        {columns.map((col, columnIndex) => {
          const colTasks = localTasks.filter((task) => (task.status || 'todo') === col.id);

          return (
            <div key={col.id} className="flex flex-1 shrink-0 flex-col min-w-[250px] max-w-[320px]">
              <div className="mb-4 flex items-center justify-between px-1">
                <h3 className="flex items-center gap-2 font-bold text-navy">
                  {col.title}
                  <span className="rounded-full bg-[#e8eff3] px-2 py-0.5 text-xs text-[#566166]">
                    {colTasks.length}
                  </span>
                </h3>
                <button className="text-slate-400 hover:text-navy">
                  <MoreHorizontal className="h-4 w-4" />
                </button>
              </div>

              <div 
                className={`flex-1 space-y-3 rounded-2xl border ${dragOverColumnId === col.id && !dragOverTaskId ? 'border-[#455f87] bg-[#455f87]/5' : 'border-slate-100 bg-slate-50'} p-3 transition-colors`}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (draggedTaskId) {
                    setDragOverColumnId(col.id);
                  }
                }}
                onDragLeave={() => {
                  setDragOverColumnId(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOverColumnId(null);
                  if (!draggedTaskId) return;

                  const draggedTask = localTasks.find(t => t.id === draggedTaskId);
                  if (!draggedTask) return;

                  // Move to end of column
                  if (draggedTask.status !== col.id) {
                    setLocalTasks(current => {
                      const newTasks = [...current];
                      const draggedIndex = newTasks.findIndex(t => t.id === draggedTaskId);
                      const [removed] = newTasks.splice(draggedIndex, 1);
                      removed.status = col.id;
                      newTasks.push(removed);
                      return newTasks;
                    });
                    moveTask(draggedTaskId, col.id);
                  } else {
                    // Reorder to end of same column
                    setLocalTasks(current => {
                      const newTasks = [...current];
                      const draggedIndex = newTasks.findIndex(t => t.id === draggedTaskId);
                      const [removed] = newTasks.splice(draggedIndex, 1);
                      newTasks.push(removed);
                      return newTasks;
                    });
                  }
                  setDraggedTaskId(null);
                }}
              >
                {colTasks.map((task) => {
                  const isBusy = busyTaskId === task.id;
                  const assignmentLabel = getTaskAssignmentLabel(task, { staffNamesById, teamNamesById });
                  const canUpdateTask = updatableTaskIdSet.has(task.id);
                  const canDeleteCurrentTask = deletableTaskIdSet.has(task.id);
                  const isDragOver = dragOverTaskId === task.id;

                  return (
                    <div
                      key={task.id}
                      role={canUpdateTask ? 'button' : undefined}
                      tabIndex={canUpdateTask ? 0 : -1}
                      onClick={() => openEditDialog(task)}
                      onKeyDown={(event) => {
                        if (!canUpdateTask) return;
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          openEditDialog(task);
                        }
                      }}
                      draggable={canUpdateTask}
                      onDragStart={(e) => {
                        if (!canUpdateTask) return;
                        setDraggedTaskId(task.id);
                        e.dataTransfer.effectAllowed = 'move';
                      }}
                      onDragEnd={() => {
                        setDraggedTaskId(null);
                        setDragOverTaskId(null);
                        setDragOverColumnId(null);
                      }}
                      onDragOver={(e) => {
                        e.preventDefault();
                        e.stopPropagation(); // Don't trigger column drop
                        if (draggedTaskId && draggedTaskId !== task.id) {
                          setDragOverTaskId(task.id);
                        }
                      }}
                      onDragLeave={() => {
                        if (dragOverTaskId === task.id) {
                          setDragOverTaskId(null);
                        }
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        
                        if (!draggedTaskId || draggedTaskId === task.id) {
                          setDragOverTaskId(null);
                          setDraggedTaskId(null);
                          return;
                        }
                        
                        const draggedTask = localTasks.find(t => t.id === draggedTaskId);
                        if (!draggedTask) {
                          setDragOverTaskId(null);
                          setDraggedTaskId(null);
                          return;
                        }

                        setLocalTasks(current => {
                           const newTasks = [...current];
                           const draggedIndex = newTasks.findIndex(t => t.id === draggedTaskId);
                           const dropIndex = newTasks.findIndex(t => t.id === task.id);
                           
                           const [removed] = newTasks.splice(draggedIndex, 1);
                           removed.status = task.status;
                           
                           newTasks.splice(dropIndex, 0, removed);
                           return newTasks;
                        });

                        if (draggedTask.status !== task.status) {
                           moveTask(draggedTaskId, task.status || 'todo');
                        }
                        
                        setDragOverTaskId(null);
                        setDraggedTaskId(null);
                      }}
                      className={`w-full rounded-xl border bg-white p-4 text-left shadow-sm transition-all ${
                        isDragOver ? 'border-[#455f87] border-t-[3px]' : 'border-slate-100'
                      } ${
                        canUpdateTask
                          ? 'cursor-grab active:cursor-grabbing hover:border-accent/40 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-[#455f87]/20'
                          : 'cursor-default'
                      } ${draggedTaskId === task.id ? 'opacity-50' : 'opacity-100'}`}
                    >
                      <div className="mb-2 flex items-start justify-between gap-3">
                        <h4 className="text-sm font-semibold leading-snug text-[#2a3439]">{task.title}</h4>
                        {isBusy && <Loader2 className="h-4 w-4 animate-spin text-accent shrink-0" />}
                      </div>

                      <div className="mb-3 rounded-lg bg-slate-50 px-3 py-2 text-[11px] font-medium text-slate-600">
                        {assignmentLabel}
                      </div>

                      <div className="mt-4 flex items-center justify-between border-t border-slate-50 pt-3">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-orange-500">
                          <Clock className="h-3.5 w-3.5" />
                          Due {formatDueDate(task.due_date)}
                        </div>
                      </div>

                      <div className="mt-4 flex items-center justify-between gap-2">
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              moveTask(task.id, columns[columnIndex - 1].id);
                            }}
                            disabled={isBusy || columnIndex === 0 || !canUpdateTask}
                            className="rounded-lg border border-slate-200 px-2 py-1 text-xs font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                          >
                            <ChevronLeft className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              moveTask(task.id, columns[columnIndex + 1].id);
                            }}
                            disabled={isBusy || columnIndex === columns.length - 1 || !canUpdateTask}
                            className="rounded-lg border border-slate-200 px-2 py-1 text-xs font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                          >
                            <ChevronRight className="h-3 w-3" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            deleteTask(task.id);
                          }}
                          disabled={isBusy || !canDeleteCurrentTask}
                          className="rounded-lg border border-red-100 px-2 py-1 text-xs font-bold text-red-600 hover:bg-red-50 disabled:opacity-40"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}

                {canCreateTasks && (
                  <Link
                    href={withReturnTo('/management/tasks/new', '/management/tasks')}
                    className="flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold text-slate-400 transition-all hover:bg-white hover:text-navy hover:shadow-sm"
                  >
                    <Plus className="h-4 w-4" /> Add Card
                  </Link>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <Dialog open={Boolean(selectedTask)} onOpenChange={(open) => (!open ? closeEditDialog() : undefined)}>
        <DialogContent className="max-h-[85vh] max-w-[calc(100%-2rem)] overflow-y-auto rounded-[1.5rem] border border-[rgba(169,180,185,0.18)] bg-white p-6 shadow-[0_30px_90px_rgba(42,52,57,0.18)] sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit Task</DialogTitle>
            <DialogDescription>
              Update task details directly from the board. Assignment is currently {selectedAssignmentLabel || 'unassigned'}.
            </DialogDescription>
          </DialogHeader>

          {editForm && (
            <div className="space-y-5">
              <div>
                <label className="mb-2 block text-sm font-medium text-[#2a3439]" htmlFor="edit-title">
                  Title
                </label>
                <input
                  id="edit-title"
                  value={editForm.title}
                  onChange={(event) => setEditForm((current) => current ? { ...current, title: event.target.value } : current)}
                  className="w-full rounded-2xl bg-[#f0f4f7] px-4 py-3 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15"
                  placeholder="Task title"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-[#2a3439]" htmlFor="edit-description">
                  Description
                </label>
                <textarea
                  id="edit-description"
                  rows={4}
                  value={editForm.description}
                  onChange={(event) => setEditForm((current) => current ? { ...current, description: event.target.value } : current)}
                  className="w-full rounded-2xl bg-[#f0f4f7] px-4 py-3 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15"
                  placeholder="Task details"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div>
                  <label className="mb-2 block text-sm font-medium text-[#2a3439]" htmlFor="edit-status">
                    Status
                  </label>
                  <select
                    id="edit-status"
                    value={editForm.status}
                    onChange={(event) => setEditForm((current) => current ? { ...current, status: event.target.value } : current)}
                    className="w-full rounded-2xl bg-[#f0f4f7] px-4 py-3 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15"
                  >
                    <option value="todo">To Do</option>
                    <option value="in_progress">In Progress</option>
                    <option value="review">In Review</option>
                    <option value="done">Done</option>
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-[#2a3439]" htmlFor="edit-priority">
                    Priority
                  </label>
                  <select
                    id="edit-priority"
                    value={editForm.priority}
                    onChange={(event) => setEditForm((current) => current ? { ...current, priority: event.target.value } : current)}
                    className="w-full rounded-2xl bg-[#f0f4f7] px-4 py-3 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-[#2a3439]" htmlFor="edit-due-date">
                    Due Date
                  </label>
                  <input
                    id="edit-due-date"
                    type="date"
                    value={editForm.dueDate}
                    onChange={(event) => setEditForm((current) => current ? { ...current, dueDate: event.target.value } : current)}
                    className="w-full rounded-2xl bg-[#f0f4f7] px-4 py-3 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15"
                  />
                </div>
              </div>
            </div>
          )}

          <DialogFooter className="-mx-6 -mb-6 mt-2 rounded-b-[1.5rem] bg-[#f7f4ee] px-6 py-4">
            <Button variant="outline" onClick={closeEditDialog} disabled={isSavingEdit}>
              Cancel
            </Button>
            <Button onClick={saveTaskEdits} loading={isSavingEdit}>
              {isSavingEdit ? 'Saving...' : 'Save Changes'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

