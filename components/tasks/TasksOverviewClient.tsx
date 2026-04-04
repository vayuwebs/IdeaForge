"use client";

import { AlertTriangle, CheckCircle2, Clock3, Filter, Search, Sparkles, Target } from 'lucide-react';
import { useMemo, useState } from 'react';
import TasksBoardClient from '@/components/tasks/TasksBoardClient';
import { getTaskAssignmentLabel, getTaskAssignmentScopeLabel } from '@/lib/task-assignment';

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

type StaffRecord = {
  id: string;
  full_name: string | null;
};

type TeamRecord = {
  id: string;
  name: string | null;
};

function formatDate(value?: string | null) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

export default function TasksOverviewClient({
  tasks,
  staff,
  teams,
  canCreateTasks,
  updatableTaskIds,
  deletableTaskIds,
}: {
  tasks: TaskRecord[];
  staff: StaffRecord[];
  teams: TeamRecord[];
  canCreateTasks: boolean;
  updatableTaskIds: string[];
  deletableTaskIds: string[];
}) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All Statuses');
  const [priorityFilter, setPriorityFilter] = useState('All Priorities');
  const [assignmentFilter, setAssignmentFilter] = useState('All Assignments');

  const staffNamesById = useMemo(
    () => Object.fromEntries(staff.map((member) => [member.id, member.full_name || 'Unnamed member'])),
    [staff]
  );

  const teamNamesById = useMemo(
    () => Object.fromEntries(teams.map((team) => [team.id, team.name || 'Untitled team'])),
    [teams]
  );

  const filteredTasks = useMemo(() => {
    const lowerQuery = query.trim().toLowerCase();

    return tasks.filter((task) => {
      const assignmentLabel = getTaskAssignmentLabel(task, { staffNamesById, teamNamesById });
      const assignmentScope = getTaskAssignmentScopeLabel(task);
      const matchesQuery =
        !lowerQuery ||
        [task.title, task.description, task.status, task.priority, assignmentLabel]
          .some((value) => (value || '').toLowerCase().includes(lowerQuery));

      const matchesStatus =
        statusFilter === 'All Statuses' || (task.status || 'todo') === statusFilter;

      const normalizedPriority = (task.priority || 'medium').toLowerCase();
      const matchesPriority =
        priorityFilter === 'All Priorities' || normalizedPriority === priorityFilter.toLowerCase();

      const matchesAssignment =
        assignmentFilter === 'All Assignments' || assignmentScope === assignmentFilter;

      return matchesQuery && matchesStatus && matchesPriority && matchesAssignment;
    });
  }, [assignmentFilter, priorityFilter, query, staffNamesById, statusFilter, tasks, teamNamesById]);

  const summary = useMemo(() => {
    const now = Date.now();
    const openTasks = tasks.filter((task) => task.status !== 'done');
    const overdue = openTasks.filter((task) => task.due_date && new Date(task.due_date).getTime() < now);
    const dueSoon = openTasks.filter((task) => {
      if (!task.due_date) return false;
      const dueTime = new Date(task.due_date).getTime();
      const horizon = now + 3 * 24 * 60 * 60 * 1000;
      return dueTime >= now && dueTime <= horizon;
    });
    const atRisk = openTasks.filter((task) => task.ai_risk_flag);
    const highPriority = openTasks.filter((task) => (task.priority || '').toLowerCase() === 'high');
    const completed = tasks.filter((task) => task.status === 'done');
    const teamOwned = openTasks.filter((task) => getTaskAssignmentScopeLabel(task) === 'Team');
    const memberOwned = openTasks.filter((task) => getTaskAssignmentScopeLabel(task) === 'Team Member');
    const individualOwned = openTasks.filter((task) => getTaskAssignmentScopeLabel(task) === 'Individual');

    const insights = [
      overdue.length > 0
        ? `${overdue.length} task${overdue.length === 1 ? '' : 's'} are overdue and need immediate attention.`
        : 'No tasks are overdue right now.',
      atRisk.length > 0
        ? `${atRisk.length} task${atRisk.length === 1 ? '' : 's'} are flagged at risk and may need a blocker review.`
        : 'No tasks are currently flagged at risk.',
      dueSoon.length > 0
        ? `${dueSoon.length} task${dueSoon.length === 1 ? '' : 's'} are due in the next three days.`
        : 'Nothing new is due in the next three days.',
      highPriority.length > 0
        ? `Current high-priority focus: ${highPriority.slice(0, 3).map((task) => task.title).join(', ')}.`
        : 'No tasks are marked high priority right now.',
      teamOwned.length > 0
        ? `${teamOwned.length} active task${teamOwned.length === 1 ? '' : 's'} are assigned to whole teams.`
        : 'No active tasks are currently assigned to whole teams.',
    ];

    return {
      openTasks,
      overdue,
      dueSoon,
      atRisk,
      highPriority,
      completed,
      teamOwned,
      memberOwned,
      individualOwned,
      insights,
    };
  }, [tasks]);

  const statusOptions = ['All Statuses', 'todo', 'in_progress', 'review', 'done'];
  const priorityOptions = ['All Priorities', 'high', 'medium', 'low'];
  const assignmentOptions = ['All Assignments', 'Team', 'Team Member', 'Individual', 'Unassigned'];

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-8 overflow-x-hidden">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5">
        <div className="rounded-[1.5rem] bg-white p-5 shadow-sm ring-1 ring-[rgba(169,180,185,0.12)]">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">Open Tasks</p>
              <p className="mt-2 text-3xl font-semibold tracking-[-0.05em] text-[#2a3439]">{summary.openTasks.length}</p>
            </div>
            <div className="rounded-2xl bg-[#edf2f7] p-3 text-[#455f87]">
              <Target className="h-5 w-5" />
            </div>
          </div>
        </div>

        <div className="rounded-[1.5rem] bg-white p-5 shadow-sm ring-1 ring-[rgba(169,180,185,0.12)]">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">Overdue</p>
              <p className="mt-2 text-3xl font-semibold tracking-[-0.05em] text-[#2a3439]">{summary.overdue.length}</p>
            </div>
            <div className="rounded-2xl bg-rose-50 p-3 text-rose-600">
              <AlertTriangle className="h-5 w-5" />
            </div>
          </div>
        </div>

        <div className="rounded-[1.5rem] bg-white p-5 shadow-sm ring-1 ring-[rgba(169,180,185,0.12)]">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">Due Soon</p>
              <p className="mt-2 text-3xl font-semibold tracking-[-0.05em] text-[#2a3439]">{summary.dueSoon.length}</p>
            </div>
            <div className="rounded-2xl bg-amber-50 p-3 text-amber-600">
              <Clock3 className="h-5 w-5" />
            </div>
          </div>
        </div>

        <div className="rounded-[1.5rem] bg-white p-5 shadow-sm ring-1 ring-[rgba(169,180,185,0.12)]">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">At Risk</p>
              <p className="mt-2 text-3xl font-semibold tracking-[-0.05em] text-[#2a3439]">{summary.atRisk.length}</p>
            </div>
            <div className="rounded-2xl bg-[#edf2f7] p-3 text-[#455f87]">
              <Sparkles className="h-5 w-5" />
            </div>
          </div>
        </div>

        <div className="rounded-[1.5rem] bg-white p-5 shadow-sm ring-1 ring-[rgba(169,180,185,0.12)]">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">Completed</p>
              <p className="mt-2 text-3xl font-semibold tracking-[-0.05em] text-[#2a3439]">{summary.completed.length}</p>
            </div>
            <div className="rounded-2xl bg-emerald-50 p-3 text-emerald-600">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </div>
        </div>
      </div>

      <div className="grid min-w-0 grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(280px,0.65fr)]">
        <div className="min-h-0 min-w-0 overflow-hidden rounded-[1.75rem] bg-white p-4 shadow-sm ring-1 ring-[rgba(169,180,185,0.12)] md:p-5">
          <div className="grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_auto] xl:items-center">
            <div className="relative min-w-0">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search tasks by title, description, status, priority, or assignee..."
                className="w-full min-w-0 rounded-full bg-[#f0f4f7] py-2.5 pl-10 pr-4 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15"
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              <div className="relative">
                <Filter className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <select
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                  className="w-full min-w-0 rounded-xl bg-[#f0f4f7] py-2.5 pl-10 pr-8 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15"
                >
                  {statusOptions.map((option) => (
                    <option key={option} value={option}>
                      {option === 'All Statuses' ? option : option.replace('_', ' ')}
                    </option>
                  ))}
                </select>
              </div>
              <select
                value={priorityFilter}
                onChange={(event) => setPriorityFilter(event.target.value)}
                className="w-full min-w-0 rounded-xl bg-[#f0f4f7] px-4 py-2.5 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15"
              >
                {priorityOptions.map((option) => (
                  <option key={option} value={option}>
                    {option === 'All Priorities' ? option : `${option[0].toUpperCase()}${option.slice(1)}`}
                  </option>
                ))}
              </select>
              <select
                value={assignmentFilter}
                onChange={(event) => setAssignmentFilter(event.target.value)}
                className="w-full min-w-0 rounded-xl bg-[#f0f4f7] px-4 py-2.5 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15"
              >
                {assignmentOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-6 min-h-0 min-w-0">
            <TasksBoardClient
              tasks={filteredTasks}
              staffNamesById={staffNamesById}
              teamNamesById={teamNamesById}
              canCreateTasks={canCreateTasks}
              updatableTaskIds={updatableTaskIds}
              deletableTaskIds={deletableTaskIds}
            />
          </div>
        </div>

        <div className="min-w-0 space-y-6">
          <div className="rounded-[1.75rem] bg-white p-5 shadow-sm ring-1 ring-[rgba(169,180,185,0.12)]">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">Execution Insights</p>
            <div className="mt-5 space-y-4">
              {summary.insights.map((insight, index) => (
                <div key={index} className="rounded-2xl bg-[#fbfaf7] p-4 text-sm leading-7 text-[#566166] ring-1 ring-[rgba(169,180,185,0.1)]">
                  {insight}
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-[1.75rem] bg-white p-5 shadow-sm ring-1 ring-[rgba(169,180,185,0.12)]">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">Assignment Mix</p>
            <div className="mt-5 space-y-3">
              <div className="rounded-2xl bg-[#edf2f7] p-4">
                <p className="text-sm font-semibold text-[#2a3439]">Team-owned tasks</p>
                <p className="mt-1 text-xs text-[#566166]">{summary.teamOwned.length} active task{summary.teamOwned.length === 1 ? '' : 's'}</p>
              </div>
              <div className="rounded-2xl bg-[#edf2f7] p-4">
                <p className="text-sm font-semibold text-[#2a3439]">Team member assignments</p>
                <p className="mt-1 text-xs text-[#566166]">{summary.memberOwned.length} active task{summary.memberOwned.length === 1 ? '' : 's'}</p>
              </div>
              <div className="rounded-2xl bg-[#edf2f7] p-4">
                <p className="text-sm font-semibold text-[#2a3439]">Independent staff assignments</p>
                <p className="mt-1 text-xs text-[#566166]">{summary.individualOwned.length} active task{summary.individualOwned.length === 1 ? '' : 's'}</p>
              </div>
            </div>
          </div>

          <div className="rounded-[1.75rem] bg-white p-5 shadow-sm ring-1 ring-[rgba(169,180,185,0.12)]">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">Immediate Focus</p>
            <div className="mt-5 space-y-3">
              {summary.overdue.slice(0, 3).map((task) => (
                <div key={task.id} className="rounded-2xl bg-[#edf2f7] p-4">
                  <p className="text-sm font-semibold text-[#2a3439]">{task.title}</p>
                  <p className="mt-1 text-xs text-[#566166]">
                    {(task.priority || 'medium').toUpperCase()} priority
                    {task.due_date ? ` • Due ${formatDate(task.due_date)}` : ''}
                  </p>
                </div>
              ))}

              {summary.overdue.length === 0 && summary.dueSoon.slice(0, 3).map((task) => (
                <div key={task.id} className="rounded-2xl bg-[#edf2f7] p-4">
                  <p className="text-sm font-semibold text-[#2a3439]">{task.title}</p>
                  <p className="mt-1 text-xs text-[#566166]">
                    Upcoming deadline{task.due_date ? ` • Due ${formatDate(task.due_date)}` : ''}
                  </p>
                </div>
              ))}

              {summary.overdue.length === 0 && summary.dueSoon.length === 0 && (
                <div className="rounded-2xl bg-[#edf2f7] p-4 text-sm leading-7 text-[#566166]">
                  No urgent task deadlines are visible right now. This is a good moment to refine priorities or plan the next sprint.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
