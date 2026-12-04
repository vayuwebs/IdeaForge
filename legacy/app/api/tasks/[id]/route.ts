import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase-admin';
import { getAccessContext } from '@/lib/access';
import { syncUserWorkspaceAccess } from '@/lib/invitations';
import { getActiveWorkspaceId } from '@/lib/workspaces';
import { canDeleteTask, canUpdateTask } from '@/lib/task-access';
import { buildTaskAssignmentFields } from '@/lib/task-assignment';
import { updateTaskWithSchemaFallback } from '@/lib/supabase-schema';

async function loadTask(admin: any, workspaceId: string, id: string) {
  const { data, error } = await admin
    .from('tasks')
    .select('*')
    .eq('workspace_id', workspaceId)
    .eq('id', id)
    .maybeSingle();

  if (error) throw new Error(error.message || 'Failed to load task.');
  return data;
}

export async function PATCH(request: Request, { params }: { params: { id: string } }) {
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

    const task = await loadTask(admin, workspaceId, params.id);
    if (!task || !canUpdateTask(task, access, user.id)) {
      return NextResponse.json({ success: false, error: 'Task not found.' }, { status: 404 });
    }

    const { status, assignmentType, assignedStaffId, assignedTeamId } = await request.json();
    const updates: Record<string, any> = {};

    if (typeof status === 'string') {
      updates.status = status.trim();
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
      updates.team_id = (assignedTeamId || '').trim() || null;
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ success: false, error: 'No task updates were provided.' }, { status: 400 });
    }

    const { data, error } = await updateTaskWithSchemaFallback(admin, params.id, workspaceId, updates);

    if (error) throw new Error(error.message || 'Failed to update task.');
    if (!data) {
      return NextResponse.json({ success: false, error: 'Task not found.' }, { status: 404 });
    }

    return NextResponse.json({ success: true, task: data });
  } catch (error: any) {
    console.error('Task update error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: { params: { id: string } }) {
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

    const task = await loadTask(admin, workspaceId, params.id);
    if (!task || !canDeleteTask(task, access, user.id)) {
      return NextResponse.json({ success: false, error: 'Task not found.' }, { status: 404 });
    }

    const { data, error } = await admin
      .from('tasks')
      .delete()
      .eq('workspace_id', workspaceId)
      .eq('id', params.id)
      .select('id,title')
      .maybeSingle();

    if (error) throw new Error(error.message || 'Failed to delete task.');
    if (!data) {
      return NextResponse.json({ success: false, error: 'Task not found.' }, { status: 404 });
    }

    return NextResponse.json({ success: true, task: data });
  } catch (error: any) {
    console.error('Task delete error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
