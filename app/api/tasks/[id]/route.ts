import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { normalizeTaskStatus } from '@/lib/tasks';

export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { status } = await request.json();
    const normalizedStatus = normalizeTaskStatus(status);

    if (!normalizedStatus) {
      return NextResponse.json({ success: false, error: 'Invalid task status.' }, { status: 400 });
    }

    const { data, error } = await supabase
      .from('tasks')
      .update({ status: normalizedStatus })
      .eq('user_id', user.id)
      .eq('id', params.id)
      .select('*')
      .maybeSingle();

    if (error) throw new Error(error.message);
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

    const { data, error } = await supabase
      .from('tasks')
      .delete()
      .eq('user_id', user.id)
      .eq('id', params.id)
      .select('id,title')
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!data) {
      return NextResponse.json({ success: false, error: 'Task not found.' }, { status: 404 });
    }

    return NextResponse.json({ success: true, task: data });
  } catch (error: any) {
    console.error('Task delete error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
