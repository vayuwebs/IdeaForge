'use server'

import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase-admin'
import { resolveNoteFolder } from '@/lib/note-folders'
import { getReturnToPath } from '@/lib/return-to'
import { guardSubmission } from '@/lib/submission-guard'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

export async function addNote(formData: FormData) {
  const supabase = createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    redirect('/login?message=Must be logged in')
  }

  const admin = createAdminClient()
  await admin.from('profiles').upsert({
    id: user.id,
    full_name:
      user.user_metadata?.full_name ||
      user.user_metadata?.name ||
      user.email?.split('@')[0] ||
      'IdeaForge User',
  }, { onConflict: 'id' })

  const title = formData.get('title') as string
  const content = formData.get('content') as string
  const returnTo = formData.get('returnTo') as string | null
  const folder = resolveNoteFolder({
    folder: formData.get('folder') as string | null,
    existingFolder: formData.get('existingFolder') as string | null,
    newFolder: formData.get('newFolder') as string | null,
  })

  const newNote = {
    user_id: user.id,
    title,
    content,
    category: folder,
  }

  const guard = guardSubmission({
    actorId: user.id,
    scope: 'note-create',
    fingerprint: `${title}|${content}|${folder}`,
    rateLimit: { windowMs: 10 * 60 * 1000, max: 12 },
    duplicateLimit: { windowMs: 24 * 60 * 60 * 1000, max: 2 },
  })

  if (!guard.ok) {
    const errorTarget = getReturnToPath(returnTo, '')
    const returnToQuery = errorTarget ? `&returnTo=${encodeURIComponent(errorTarget)}` : ''
    redirect(`/management/notes/new?error=${guard.code}${returnToQuery}`)
  }

  const { error } = await supabase
    .from('notes')
    .insert([newNote])
    .select('id')
    .single()

  if (error) {
    console.error("Insert error", error)
    const errorTarget = getReturnToPath(returnTo, '')
    const returnToQuery = errorTarget ? `&returnTo=${encodeURIComponent(errorTarget)}` : ''
    redirect(`/management/notes/new?error=Fail${returnToQuery}`)
  }

  revalidatePath('/management/notes')
  redirect(getReturnToPath(returnTo, `/management/notes?folder=${encodeURIComponent(folder)}`))
}
