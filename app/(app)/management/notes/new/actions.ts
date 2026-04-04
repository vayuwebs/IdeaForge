'use server'

import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase-admin'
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
  const folder = (formData.get('folder') as string) || 'General'

  const newNote = {
    user_id: user.id,
    title,
    content,
    category: folder,
  }

  const { error } = await supabase
    .from('notes')
    .insert([newNote])
    .select('id')
    .single()

  if (error) {
    console.error("Insert error", error)
    redirect('/management/notes/new?error=Fail')
  }

  revalidatePath('/management/notes')
  redirect('/management/notes')
}
