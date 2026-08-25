'use server'

import { revalidatePath } from 'next/cache'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import {
  SELECTED_BILLING_COOKIE,
  SELECTED_PLAN_COOKIE,
  readBillingSelectionFromCookies,
} from '@/lib/billing/selection'
import { upsertWorkspaceSubscription } from '@/lib/billing/workspace-billing'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase-admin'
import { getAccessContext, getDefaultRouteForRole } from '@/lib/access'
import { ensureProfile } from '@/lib/profiles'
import { syncUserWorkspaceAccess } from '@/lib/invitations'

function getSafeNextPath(next: string | null) {
  if (!next || !next.startsWith('/') || next.startsWith('//')) {
    return null
  }

  return next
}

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
    const workspaceState = await syncUserWorkspaceAccess(admin as any, authData.user)
    const cookieStore = cookies()
    const selection = readBillingSelectionFromCookies(cookieStore)

    if (selection && workspaceState.workspaceId) {
      await upsertWorkspaceSubscription(admin as any, {
        workspaceId: workspaceState.workspaceId,
        userId: authData.user.id,
        planId: selection.planId,
        billingCycle: selection.billingCycle,
        status: 'pending',
      })

      cookieStore.set(SELECTED_PLAN_COOKIE, '', { path: '/', maxAge: 0, sameSite: 'lax' })
      cookieStore.set(SELECTED_BILLING_COOKIE, '', { path: '/', maxAge: 0, sameSite: 'lax' })
    }

    const access = await getAccessContext(supabase, authData.user)
    const next = getSafeNextPath(formData.get('next') as string | null)
    revalidatePath('/', 'layout')
    redirect(next || getDefaultRouteForRole(access.role))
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

  const inviteCode = formData.get('inviteCode') as string | null

  const { error } = await supabase.auth.signUp({
    ...data,
    options: {
      data: inviteCode ? { invite_code: inviteCode.trim() } : undefined
    }
  })

  if (error) {
    redirect('/login?message=' + encodeURIComponent(error.message))
  }

  revalidatePath('/', 'layout')
  redirect('/login?message=Check your email to confirm your account')
}
