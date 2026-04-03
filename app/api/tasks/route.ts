import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { ensureProfile } from '@/lib/profiles';
import { findTaskForUser, normalizeTaskStatus } from '@/lib/tasks';

export async function POST(request: Request) {
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    await ensureProfile(supabase, user);

    const { title, description, priority, status, dueDate } = await request.json();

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
      })
      .select('*')
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return NextResponse.json({ success: true, task: data });
  } catch (error: any) {
    console.error('Task create error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { id, title, status } = await request.json();
    const normalizedStatus = normalizeTaskStatus(status);

    if (!normalizedStatus) {
      return NextResponse.json({ success: false, error: 'Invalid task status.' }, { status: 400 });
    }

    const task = await findTaskForUser(supabase, user, { id, title });
    if (!task) {
      return NextResponse.json({ success: false, error: 'Task not found.' }, { status: 404 });
    }

    const { data, error } = await supabase
      .from('tasks')
      .update({ status: normalizedStatus })
      .eq('user_id', user.id)
      .eq('id', task.id)
      .select('*')
      .single();

    if (error) throw new Error(error.message);
    return NextResponse.json({ success: true, task: data });
  } catch (error: any) {
    console.error('Task status update error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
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
    return NextResponse.json({ success: true, task: { id: task.id, title: task.title } });
  } catch (error: any) {
    console.error('Task delete error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
