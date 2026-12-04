'use server'

import { createClient } from '@/lib/supabase/server'

export async function signOut() {
  const db = await createClient()
  const {error} = await db.auth.signOut({scope:'local'})
  if (error) throw new Error('Could not sign out. Try again.')
}
