'use server'

import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase-admin'
import { getGoogleTokensFromSupabaseSession } from '@/lib/google-session'
import { getGoogleTokens, getPrimaryGoogleAccount } from '@/lib/google-account'
import { createKeepNote } from '@/lib/google-keep'
import { getWorkspaceKeepTokensForUser } from '@/lib/google-workspace-keep'
import { chooseGoogleKeepTokens } from '@/lib/google-token-scopes'
import { encodeKeepCategory } from '@/lib/note-category'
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

  const { data, error } = await supabase
    .from('notes')
    .insert([newNote])
    .select('id')
    .single()

  if (error) {
    console.error("Insert error", error)
    redirect('/management/notes/new?error=Fail')
  }

  try {
    const primaryAccount = await getPrimaryGoogleAccount(supabase, user)
    const sessionTokens = await getGoogleTokensFromSupabaseSession(supabase)
    const workspaceTokens = await getWorkspaceKeepTokensForUser(user.email)
    const { activeTokens } = await chooseGoogleKeepTokens([
      { tokens: workspaceTokens, source: 'workspace_service_account' },
      { tokens: getGoogleTokens(primaryAccount), source: 'stored_account' },
      { tokens: sessionTokens, source: 'session' },
    ])

    if (activeTokens && data?.id) {
      const keepNote = await createKeepNote(activeTokens, { title, text: content })

      await supabase
        .from('notes')
        .update({ category: encodeKeepCategory(folder, keepNote.name) })
        .eq('user_id', user.id)
        .eq('id', data.id)
    }
  } catch (syncError) {
    console.error('Google Keep note create sync failed:', syncError)
  }

  revalidatePath('/management/notes')
  redirect('/management/notes')
}
