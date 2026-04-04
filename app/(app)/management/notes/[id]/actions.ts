'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

export async function updateNote(noteId: string, formData: FormData) {
  const supabase = createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    redirect('/login?message=Must be logged in')
  }

  const { error } = await supabase
    .from('notes')
    .update({
      title: (formData.get('title') as string) || 'Untitled Note',
      content: (formData.get('content') as string) || '',
      category: (formData.get('category') as string) || 'General',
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
