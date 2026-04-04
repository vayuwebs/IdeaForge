'use server'

import { createClient } from '@/lib/supabase/server'
import { getGoogleTokensFromSupabaseSession } from '@/lib/google-session'
import { getGoogleTokens, getPrimaryGoogleAccount } from '@/lib/google-account'
import { deleteKeepNote } from '@/lib/google-keep'
import { getWorkspaceKeepTokensForUser } from '@/lib/google-workspace-keep'
import { chooseGoogleKeepTokens } from '@/lib/google-token-scopes'
import { preserveKeepCategory, parseNoteCategory } from '@/lib/note-category'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

export async function updateNote(noteId: string, formData: FormData) {
  const supabase = createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    redirect('/login?message=Must be logged in')
  }

  const { data: existingNote } = await supabase
    .from('notes')
    .select('category')
    .eq('user_id', user.id)
    .eq('id', noteId)
    .maybeSingle()

  const { error } = await supabase
    .from('notes')
    .update({
      title: (formData.get('title') as string) || 'Untitled Note',
      content: (formData.get('content') as string) || '',
      category: preserveKeepCategory(existingNote?.category, (formData.get('category') as string) || 'General'),
    })
    .eq('user_id', user.id)
    .eq('id', noteId)

  if (error) {
    console.error('Update note error', error)
    redirect(`/management/notes/${noteId}?error=save`)
  }

  revalidatePath('/management/notes')
  revalidatePath(`/management/notes/${noteId}`)
  redirect(`/management/notes/${noteId}?saved=1`)
}

export async function deleteNote(noteId: string) {
  const supabase = createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    redirect('/login?message=Must be logged in')
  }

  const { data: existingNote } = await supabase
    .from('notes')
    .select('category')
    .eq('user_id', user.id)
    .eq('id', noteId)
    .maybeSingle()

  const parsedCategory = parseNoteCategory(existingNote?.category)

  if (parsedCategory.keepNoteName) {
    try {
      const primaryAccount = await getPrimaryGoogleAccount(supabase, user)
      const sessionTokens = await getGoogleTokensFromSupabaseSession(supabase)
      const workspaceTokens = await getWorkspaceKeepTokensForUser(user.email)
      const { activeTokens } = await chooseGoogleKeepTokens([
        { tokens: workspaceTokens, source: 'workspace_service_account' },
        { tokens: getGoogleTokens(primaryAccount), source: 'stored_account' },
        { tokens: sessionTokens, source: 'session' },
      ])

      if (activeTokens) {
        await deleteKeepNote(activeTokens, parsedCategory.keepNoteName)
      }
    } catch (syncError) {
      console.error('Google Keep note delete sync failed:', syncError)
    }
  }

  const { error } = await supabase
    .from('notes')
    .delete()
    .eq('user_id', user.id)
    .eq('id', noteId)

  if (error) {
    console.error('Delete note error', error)
    redirect(`/management/notes/${noteId}?error=delete`)
  }

  revalidatePath('/management/notes')
  redirect('/management/notes')
}
