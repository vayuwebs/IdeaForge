import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase-admin';
import { getGoogleTokensFromSupabaseSession } from '@/lib/google-session';
import { getGoogleTokens, getPrimaryGoogleAccount } from '@/lib/google-account';
import { createKeepNote } from '@/lib/google-keep';
import { getWorkspaceKeepTokensForUser } from '@/lib/google-workspace-keep';
import { chooseGoogleKeepTokens } from '@/lib/google-token-scopes';
import { encodeKeepCategory } from '@/lib/note-category';
import { invalidateCachePrefix } from '@/lib/cache';
import { startTimer } from '@/lib/perf';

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
  const timer = startTimer('api.notes.create');
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { title, content, category } = await request.json();

    if (!content?.trim()) {
      return NextResponse.json({ success: false, error: 'Note content is required.' }, { status: 400 });
    }

    const admin = createAdminClient();
    await admin.from('profiles').upsert(buildProfileRecord(user), { onConflict: 'id' });

    const titleValue = title?.trim() || 'Quick Note';
    const contentValue = content.trim();
    const categoryValue = category?.trim() || 'General';

    const { data, error } = await supabase
      .from('notes')
      .insert({
        user_id: user.id,
        title: titleValue,
        content: contentValue,
        category: categoryValue,
      })
      .select('*')
      .single();

    if (error) {
      throw new Error(error.message);
    }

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
        const keepNote = await createKeepNote(activeTokens, {
          title: titleValue,
          text: contentValue,
        });

        const { data: syncedNote, error: syncUpdateError } = await supabase
          .from('notes')
          .update({ category: encodeKeepCategory(categoryValue, keepNote.name) })
          .eq('user_id', user.id)
          .eq('id', data.id)
          .select('*')
          .single();

        if (syncUpdateError) {
          throw syncUpdateError;
        }

        if (syncedNote) {
          Object.assign(data, syncedNote);
        }
      }
    } catch (syncError) {
      console.error('Google Keep note create sync failed:', syncError);
    }

    invalidateCachePrefix(`notes:${user.id}`);
    timer.end();
    return NextResponse.json({ success: true, note: data });
  } catch (error: any) {
    console.error('Note create error:', error);
    timer.end({ error: true });
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const timer = startTimer('api.notes.delete');
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { title } = await request.json();

    if (!title?.trim()) {
      return NextResponse.json({ success: false, error: 'Note title is required to delete a note.' }, { status: 400 });
    }

    const { data: matches, error: lookupError } = await supabase
      .from('notes')
      .select('id,title')
      .eq('user_id', user.id)
      .ilike('title', `%${title.trim()}%`)
      .order('created_at', { ascending: false })
      .limit(2);

    if (lookupError) {
      throw new Error(lookupError.message);
    }

    if (!matches || matches.length === 0) {
      return NextResponse.json({ success: false, error: 'Note not found.' }, { status: 404 });
    }

    if (matches.length > 1) {
      return NextResponse.json({ success: false, error: 'Multiple notes matched. Please be more specific.' }, { status: 400 });
    }

    const note = matches[0];
    const { error } = await supabase
      .from('notes')
      .delete()
      .eq('user_id', user.id)
      .eq('id', note.id);

    if (error) {
      throw new Error(error.message);
    }

    invalidateCachePrefix(`notes:${user.id}`);
    timer.end();
    return NextResponse.json({ success: true, note });
  } catch (error: any) {
    console.error('Note delete error:', error);
    timer.end({ error: true });
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
