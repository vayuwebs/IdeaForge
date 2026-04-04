'use server'

import { createClient } from '@/lib/supabase/server'
import { resolveNoteFolder } from '@/lib/note-folders'
import { getReturnToPath } from '@/lib/return-to'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

export async function updateNote(noteId: string, formData: FormData) {
  const supabase = createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    redirect('/login?message=Must be logged in')
  }

  const returnTo = formData.get('returnTo') as string | null
  const folder = resolveNoteFolder({
    category: formData.get('category') as string | null,
    existingFolder: formData.get('existingFolder') as string | null,
    newFolder: formData.get('newFolder') as string | null,
  })

  const { error } = await supabase
    .from('notes')
    .update({
      title: (formData.get('title') as string) || 'Untitled Note',
      content: (formData.get('content') as string) || '',
      category: folder,
    })
    .eq('user_id', user.id)
    .eq('id', noteId)

  if (error) {
    console.error('Update note error', error)
    const returnToQuery = getReturnToPath(returnTo, '')
    const suffix = returnToQuery ? `&returnTo=${encodeURIComponent(returnToQuery)}` : ''
    redirect(`/management/notes/${noteId}?error=save${suffix}`)
  }

  revalidatePath('/management/notes')
  redirect(getReturnToPath(returnTo, `/management/notes?folder=${encodeURIComponent(folder)}`))
}

export async function deleteNote(noteId: string, formData: FormData) {
  const supabase = createClient()

  const returnTo = formData.get('returnTo') as string | null

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    redirect('/login?message=Must be logged in')
  }

  const { error } = await supabase
    .from('notes')
    .delete()
    .eq('user_id', user.id)
    .eq('id', noteId)

  if (error) {
    console.error('Delete note error', error)
    const returnToQuery = getReturnToPath(returnTo, '')
    const suffix = returnToQuery ? `&returnTo=${encodeURIComponent(returnToQuery)}` : ''
    redirect(`/management/notes/${noteId}?error=delete${suffix}`)
  }

  revalidatePath('/management/notes')
  redirect(getReturnToPath(returnTo, '/management/notes'))
}
