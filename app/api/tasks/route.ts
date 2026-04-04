import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase-admin';
import { findTaskForUser, normalizeTaskStatus } from '@/lib/tasks';
import { invalidateCachePrefix } from '@/lib/cache';
import { startTimer } from '@/lib/perf';
import { buildTaskAssignmentFields } from '@/lib/task-assignment';

function buildProfileRecord(user: any) {
  return {
    id: user.id,
    full_name:
      user.user_metadata?.full_name ||
      user.user_metadata?.name ||
      user.email?.split('@')[0] ||
      'IdeaForge User',
  };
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
    await admin.from('profiles').upsert(buildProfileRecord(user), { onConflict: 'id' });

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

    const { data, error } = await supabase
      .from('tasks')
      .insert({
        user_id: user.id,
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
      })
      .select('*')
      .single();

    if (error) {
      throw new Error(error.message);
    }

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
    const normalizedStatus = normalizeTaskStatus(status);

    const task = await findTaskForUser(supabase, user, { id, title });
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

    if (typeof status === 'string') {
      if (!normalizedStatus) {
        return NextResponse.json({ success: false, error: 'Invalid task status.' }, { status: 400 });
      }
      updates.status = normalizedStatus;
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
      Object.assign(
        updates,
        buildTaskAssignmentFields({
          assignmentType,
          assignedStaffId,
          assignedTeamId,
        })
      );
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ success: false, error: 'No task updates were provided.' }, { status: 400 });
    }

    const { data, error } = await supabase
      .from('tasks')
      .update(updates)
      .eq('user_id', user.id)
      .eq('id', task.id)
      .select('*')
      .single();

    if (error) throw new Error(error.message);
    invalidateCachePrefix(`tasks:${user.id}`);
    timer.end();
    return NextResponse.json({ success: true, task: data });
  } catch (error: any) {
    console.error('Task status update error:', error);
    timer.end({ error: true });
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const timer = startTimer('api.tasks.delete');
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { id, title } = await request.json();
    const task = await findTaskForUser(supabase, user, { id, title });

    if (!task) {
      return NextResponse.json({ success: false, error: 'Task not found.' }, { status: 404 });
    }

    const { error } = await supabase
      .from('tasks')
      .delete()
      .eq('user_id', user.id)
      .eq('id', task.id);

    if (error) throw new Error(error.message);
    invalidateCachePrefix(`tasks:${user.id}`);
    timer.end();
    return NextResponse.json({ success: true, task: { id: task.id, title: task.title } });
  } catch (error: any) {
    console.error('Task delete error:', error);
    timer.end({ error: true });
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
