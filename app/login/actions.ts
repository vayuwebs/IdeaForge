'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase-admin'
import { getAccessContext, getDefaultRouteForRole } from '@/lib/access'
import { ensureProfile } from '@/lib/profiles'
import { syncUserWorkspaceAccess } from '@/lib/invitations'

export async function login(formData: FormData) {
  const supabase = createClient()

  const data = {
    email: formData.get('email') as string,
    password: formData.get('password') as string,
  }

  const { data: authData, error } = await supabase.auth.signInWithPassword(data)

  if (error) {
    redirect('/login?message=' + encodeURIComponent(error.message))
  }

  if (authData.user) {
    const admin = createAdminClient()
    await ensureProfile(admin as any, authData.user)
    await syncUserWorkspaceAccess(admin as any, authData.user)
    const access = await getAccessContext(supabase, authData.user)
    revalidatePath('/', 'layout')
    redirect(getDefaultRouteForRole(access.role))
  }

  revalidatePath('/', 'layout')
  redirect('/dashboard')
}

export async function signup(formData: FormData) {
  const supabase = createClient()

  const data = {
    email: formData.get('email') as string,
    password: formData.get('password') as string,
  }

  const { error } = await supabase.auth.signUp(data)

  if (error) {
    redirect('/login?message=' + encodeURIComponent(error.message))
  }

  revalidatePath('/', 'layout')
  redirect('/login?message=Check your email to confirm your account')
}
