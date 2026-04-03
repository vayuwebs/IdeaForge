import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { ensureProfile } from '@/lib/profiles';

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
