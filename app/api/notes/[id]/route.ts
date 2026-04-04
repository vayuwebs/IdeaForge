import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getGoogleTokensFromSupabaseSession } from '@/lib/google-session';
import { getGoogleTokens, getPrimaryGoogleAccount } from '@/lib/google-account';
import { deleteKeepNote } from '@/lib/google-keep';
import { getWorkspaceKeepTokensForUser } from '@/lib/google-workspace-keep';
import { chooseGoogleKeepTokens } from '@/lib/google-token-scopes';
import { parseNoteCategory, preserveKeepCategory } from '@/lib/note-category';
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

    const { data: existingNote, error: existingNoteError } = await supabase
      .from('notes')
      .select('category')
      .eq('user_id', user.id)
      .eq('id', params.id)
      .maybeSingle();

    if (existingNoteError) throw new Error(existingNoteError.message);

    const { data, error } = await supabase
      .from('notes')
      .update({
        title: title?.trim() || 'Untitled Note',
        content: content?.trim() || '',
        category: preserveKeepCategory(existingNote?.category, category?.trim() || 'General'),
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

    const { data: existingNote, error: existingNoteError } = await supabase
      .from('notes')
      .select('category')
      .eq('user_id', user.id)
      .eq('id', params.id)
      .maybeSingle();

    if (existingNoteError) throw new Error(existingNoteError.message);

    const parsedCategory = parseNoteCategory(existingNote?.category);

    if (parsedCategory.keepNoteName) {
      try {
        const primaryAccount = await getPrimaryGoogleAccount(supabase, user);
        const sessionTokens = await getGoogleTokensFromSupabaseSession(supabase);
        const workspaceTokens = await getWorkspaceKeepTokensForUser(user.email);
        const { activeTokens } = await chooseGoogleKeepTokens([
          { tokens: workspaceTokens, source: 'workspace_service_account' },
          { tokens: getGoogleTokens(primaryAccount), source: 'stored_account' },
          { tokens: sessionTokens, source: 'session' },
        ]);

        if (activeTokens) {
          await deleteKeepNote(activeTokens, parsedCategory.keepNoteName);
        }
      } catch (syncError) {
        console.error('Google Keep note delete sync failed:', syncError);
      }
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
