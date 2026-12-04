import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase-admin';
import { getAccessContext } from '@/lib/access';
import { syncUserWorkspaceAccess } from '@/lib/invitations';
import { getActiveWorkspaceId } from '@/lib/workspaces';
import { canUpdateTask, getVisibleTasks } from '@/lib/task-access';
import { buildTaskAssignmentFields, normalizeTaskAssignmentType } from '@/lib/task-assignment';
import { getVisibleWorkspaceMembers, getVisibleWorkspaceTeams } from '@/lib/workspace-team-access';
import { startTimer } from '@/lib/perf';
import { invalidateCachePrefix } from '@/lib/cache';
import { insertTaskWithSchemaFallback, updateTaskWithSchemaFallback } from '@/lib/supabase-schema';
import { guardSubmission } from '@/lib/submission-guard';

type WorkspaceMemberRecord = {
  user_id: string;
  role?: string | null;
  status?: string | null;
};

type TeamRecord = {
  id: string;
  name?: string | null;
  workspace_id?: string | null;
};

type TeamMembershipRecord = {
  team_id: string;
  user_id: string;
  role?: string | null;
};

async function loadScopedTask(params: {
  admin: any;
  workspaceId: string;
  access: any;
  userId: string;
  id?: string | null;
  title?: string | null;
}) {
  const { admin, workspaceId, access, userId, id, title } = params;

  if (id) {
    const { data, error } = await admin
      .from('tasks')
      .select('*')
      .eq('workspace_id', workspaceId)
      .eq('id', id)
      .maybeSingle();

    if (error) throw new Error(`Failed to load task: ${error.message}`);
    if (!data) return null;
    return canUpdateTask(data, access, userId) ? data : null;
  }

  const trimmedTitle = title?.trim();
  if (!trimmedTitle) return null;

  const { data, error } = await admin
    .from('tasks')
    .select('*')
    .eq('workspace_id', workspaceId)
    .ilike('title', `%${trimmedTitle}%`)
    .order('created_at', { ascending: false });

  if (error) throw new Error(`Failed to search task: ${error.message}`);
  const visible = getVisibleTasks(data || [], access, userId).filter((task) =>
    canUpdateTask(task, access, userId)
  );

  if (visible.length === 0) return null;
  if (visible.length > 1) {
    throw new Error(`Multiple tasks matched "${trimmedTitle}". Please be more specific.`);
  }

  return visible[0];
}

async function validateAssignment(params: {
  admin: any;
  workspaceId: string;
  access: any;
  userId: string;
  assignmentType?: string | null;
  assignedStaffId?: string | null;
  assignedTeamId?: string | null;
}) {
  const { admin, workspaceId, access, userId, assignmentType, assignedStaffId, assignedTeamId } = params;
  const normalizedType = normalizeTaskAssignmentType(assignmentType);
  const cleanStaffId = (assignedStaffId || '').trim();
  const cleanTeamId = (assignedTeamId || '').trim();

  if (
    normalizedType === 'unassigned' &&
    !cleanStaffId &&
    !cleanTeamId
  ) {
    return { ok: true as const };
  }

  const [{ data: workspaceMembers }, { data: teams }, { data: teamMemberships }] = await Promise.all([
    admin
      .from('workspace_members')
      .select('user_id,role,status')
      .eq('workspace_id', workspaceId)
      .eq('status', 'active'),
    admin
      .from('teams')
      .select('id,name,workspace_id')
      .eq('workspace_id', workspaceId),
    admin
      .from('team_members')
      .select('team_id,user_id,role'),
  ]);

  const visibleMembers = getVisibleWorkspaceMembers({
    members: (workspaceMembers || []) as WorkspaceMemberRecord[],
    teamMemberships: (teamMemberships || []) as TeamMembershipRecord[],
    access,
    userId,
  });
  const visibleTeams = getVisibleWorkspaceTeams((teams || []) as TeamRecord[], access);

  if (
    (normalizedType === 'individual' || normalizedType === 'team_member') &&
    cleanStaffId &&
    !visibleMembers.some((member) => member.user_id === cleanStaffId)
  ) {
    return { ok: false as const, error: 'You cannot assign tasks to that member.' };
  }

  if (
    (normalizedType === 'team' || normalizedType === 'team_member') &&
    cleanTeamId &&
    !visibleTeams.some((team) => team.id === cleanTeamId)
  ) {
    return { ok: false as const, error: 'You cannot assign tasks to that team.' };
  }

  if (normalizedType === 'team_member' && cleanStaffId && cleanTeamId) {
    const isInTeam = ((teamMemberships || []) as TeamMembershipRecord[]).some(
      (membership) => membership.team_id === cleanTeamId && membership.user_id === cleanStaffId
    );
    if (!isInTeam) {
      return { ok: false as const, error: 'Selected member is not part of that team.' };
    }
  }

  return { ok: true as const };
}

export async function POST(request: Request) {
  const timer = startTimer('api.tasks.create');

  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const admin = createAdminClient();
    await syncUserWorkspaceAccess(admin as any, user);
    const access = await getAccessContext(supabase, user);

    if (!access.canAssignTasks) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    }

    const workspaceId = await getActiveWorkspaceId(supabase, user.id);
    if (!workspaceId) {
      return NextResponse.json({ success: false, error: 'No active workspace.' }, { status: 400 });
    }

    const {
      title,
      description,
      priority,
      status,
      dueDate,
      assignmentType,
      assignedStaffId,
      assignedTeamId,
    } = await request.json();

    if (!title) {
      return NextResponse.json({ success: false, error: 'Task title is required.' }, { status: 400 });
    }

    const assignmentCheck = await validateAssignment({
      admin,
      workspaceId,
      access,
      userId: user.id,
      assignmentType,
      assignedStaffId,
      assignedTeamId,
    });

    if (!assignmentCheck.ok) {
      return NextResponse.json({ success: false, error: assignmentCheck.error }, { status: 403 });
    }

    const guard = guardSubmission({
      actorId: user.id,
      scope: 'task-create',
      fingerprint: `${title}|${description || ''}|${dueDate || ''}`,
      rateLimit: { windowMs: 10 * 60 * 1000, max: 12 },
      duplicateLimit: { windowMs: 24 * 60 * 60 * 1000, max: 2 },
    });

    if (!guard.ok) {
      return NextResponse.json({ success: false, error: guard.error }, { status: 429 });
    }

    const { data, error } = await insertTaskWithSchemaFallback(admin, {
      user_id: user.id,
      workspace_id: workspaceId,
      team_id: assignedTeamId || null,
      title,
      description: description || null,
      priority: (priority || 'medium').toLowerCase(),
      status: status || 'todo',
      due_date: dueDate ? new Date(dueDate).toISOString() : null,
      ...buildTaskAssignmentFields({
        assignmentType,
        assignedStaffId,
        assignedTeamId,
      }),
    });

    if (error) throw new Error(error.message || 'Failed to create task.');

    invalidateCachePrefix(`tasks:${user.id}`);
    timer.end();
    return NextResponse.json({ success: true, task: data });
  } catch (error: any) {
    console.error('Task create error:', error);
    timer.end({ error: true });
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const timer = startTimer('api.tasks.update');

  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const admin = createAdminClient();
    await syncUserWorkspaceAccess(admin as any, user);
    const access = await getAccessContext(supabase, user);
    const workspaceId = await getActiveWorkspaceId(supabase, user.id);

    if (!workspaceId) {
      return NextResponse.json({ success: false, error: 'No active workspace.' }, { status: 400 });
    }

    const {
      id,
      title,
      status,
      priority,
      dueDate,
      description,
      assignmentType,
      assignedStaffId,
      assignedTeamId,
    } = await request.json();

    const task = await loadScopedTask({
      admin,
      workspaceId,
      access,
      userId: user.id,
      id,
      title,
    });

    if (!task) {
      return NextResponse.json({ success: false, error: 'Task not found.' }, { status: 404 });
    }

    const updates: Record<string, any> = {};

    if (typeof title === 'string' && title.trim()) {
      updates.title = title.trim();
    }

    if (typeof description === 'string') {
      updates.description = description.trim() || null;
    }

    if (typeof priority === 'string' && priority.trim()) {
      updates.priority = priority.trim().toLowerCase();
    }

    if (typeof status === 'string' && status.trim()) {
      updates.status = status.trim();
    }

    if (dueDate === null || dueDate === '') {
      updates.due_date = null;
    } else if (typeof dueDate === 'string') {
      const parsedDueDate = new Date(dueDate);
      if (Number.isNaN(parsedDueDate.getTime())) {
        return NextResponse.json({ success: false, error: 'Invalid due date.' }, { status: 400 });
      }
      updates.due_date = parsedDueDate.toISOString();
    }

    if (
      assignmentType !== undefined ||
      assignedStaffId !== undefined ||
      assignedTeamId !== undefined
    ) {
      const assignmentCheck = await validateAssignment({
        admin,
        workspaceId,
        access,
        userId: user.id,
        assignmentType,
        assignedStaffId,
        assignedTeamId,
      });

      if (!assignmentCheck.ok) {
        return NextResponse.json({ success: false, error: assignmentCheck.error }, { status: 403 });
      }

      Object.assign(
        updates,
        buildTaskAssignmentFields({
          assignmentType,
          assignedStaffId,
          assignedTeamId,
        })
      );
      updates.team_id = (assignedTeamId || '').trim() || null;
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ success: false, error: 'No task updates were provided.' }, { status: 400 });
    }

    const { data, error } = await updateTaskWithSchemaFallback(admin, task.id, workspaceId, updates);

    if (error) throw new Error(error.message || 'Failed to update task.');
    invalidateCachePrefix(`tasks:${user.id}`);
    timer.end();
    return NextResponse.json({ success: true, task: data });
  } catch (error: any) {
    console.error('Task update error:', error);
    timer.end({ error: true });
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
