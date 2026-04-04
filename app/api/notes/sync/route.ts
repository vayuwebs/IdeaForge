import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getGoogleTokensFromSupabaseSession } from '@/lib/google-session';
import { getGoogleTokens, getPrimaryGoogleAccount } from '@/lib/google-account';
import { listKeepNotes } from '@/lib/google-keep';
import { getWorkspaceKeepTokensForUser } from '@/lib/google-workspace-keep';
import { chooseGoogleKeepTokens } from '@/lib/google-token-scopes';
import { encodeKeepCategory, parseNoteCategory } from '@/lib/note-category';
import { invalidateCachePrefix } from '@/lib/cache';

export async function POST() {
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const primaryAccount = await getPrimaryGoogleAccount(supabase, user);
    const sessionTokens = await getGoogleTokensFromSupabaseSession(supabase);
    const workspaceTokens = await getWorkspaceKeepTokensForUser(user.email);
    const { activeTokens, inspections, selectedSource } = await chooseGoogleKeepTokens([
      { tokens: workspaceTokens, source: 'workspace_service_account' },
      { tokens: getGoogleTokens(primaryAccount), source: 'stored_account' },
      { tokens: sessionTokens, source: 'session' },
    ]);

    if (!activeTokens) {
      return NextResponse.json({
        success: true,
        synced: false,
        imported: 0,
        updated: 0,
        message: 'Connect Google with Keep access to sync notes.',
      });
    }

    const keepNotes = await listKeepNotes(activeTokens);

    const { data: existingNotes, error: existingNotesError } = await supabase
      .from('notes')
      .select('id, title, content, category')
      .eq('user_id', user.id);

    if (existingNotesError) {
      throw new Error(existingNotesError.message);
    }

    const localByKeepName = new Map(
      (existingNotes || [])
        .map((note) => ({ note, parsed: parseNoteCategory(note.category) }))
        .filter((entry) => entry.parsed.keepNoteName)
        .map((entry) => [entry.parsed.keepNoteName as string, entry.note])
    );

    let imported = 0;
    let updated = 0;

    for (const keepNote of keepNotes) {
      const existing = localByKeepName.get(keepNote.name);
      const payload = {
        title: keepNote.title,
        content: keepNote.text || '',
        category: encodeKeepCategory(existing ? parseNoteCategory(existing.category).displayCategory : 'Google Keep', keepNote.name),
      };

      if (!existing) {
        const { error } = await supabase.from('notes').insert({
          user_id: user.id,
          ...payload,
        });

        if (error) {
          throw new Error(error.message);
        }

        imported += 1;
        continue;
      }

      if (
        existing.title !== payload.title ||
        (existing.content || '') !== payload.content ||
        existing.category !== payload.category
      ) {
        const { error } = await supabase
          .from('notes')
          .update(payload)
          .eq('user_id', user.id)
          .eq('id', existing.id);

        if (error) {
          throw new Error(error.message);
        }

        updated += 1;
      }
    }

    invalidateCachePrefix(`notes:${user.id}`);

    return NextResponse.json({
      success: true,
      synced: true,
      imported,
      updated,
      totalKeepNotes: keepNotes.length,
      debug: {
        selectedSource,
        inspections,
      },
    });
  } catch (error: any) {
    console.error('Google Keep sync error:', error);
    const rawMessage = error?.message || 'Failed to sync Google Keep notes.';
    const friendlyMessage = /insufficient authentication scopes/i.test(rawMessage)
      ? 'Google Keep needs to be reconnected with the required permissions. Click "Reconnect Keep" and approve access, then try syncing again.'
      : rawMessage;
    return NextResponse.json({ success: false, error: friendlyMessage }, { status: 500 });
  }
}
