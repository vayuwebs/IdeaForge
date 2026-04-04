import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { invalidateCachePrefix } from '@/lib/cache';

export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { title, content, category } = await request.json();

    const { data, error } = await supabase
      .from('notes')
      .update({
        title: title?.trim() || 'Untitled Note',
        content: content?.trim() || '',
        category: category?.trim() || 'General',
      })
      .eq('user_id', user.id)
      .eq('id', params.id)
      .select('*')
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!data) {
      return NextResponse.json({ success: false, error: 'Note not found.' }, { status: 404 });
    }

    invalidateCachePrefix(`notes:${user.id}`);
    return NextResponse.json({ success: true, note: data });
  } catch (error: any) {
    console.error('Note update error:', error);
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
      .from('notes')
      .delete()
      .eq('user_id', user.id)
      .eq('id', params.id)
      .select('id,title')
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!data) {
      return NextResponse.json({ success: false, error: 'Note not found.' }, { status: 404 });
    }

    invalidateCachePrefix(`notes:${user.id}`);
    return NextResponse.json({ success: true, note: data });
  } catch (error: any) {
    console.error('Note delete error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
