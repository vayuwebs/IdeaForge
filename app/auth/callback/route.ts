import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
// The client you created from the Server-Side Auth instructions
import {
  SELECTED_BILLING_COOKIE,
  SELECTED_PLAN_COOKIE,
  readBillingSelectionFromCookies,
} from '@/lib/billing/selection'
import { upsertWorkspaceSubscription } from '@/lib/billing/workspace-billing'
import { createClient } from '@/lib/supabase/server'
import { ensureProfile } from '@/lib/profiles'
import { getGoogleTokensFromSupabaseSession } from '@/lib/google-session'
import { createAdminClient } from '@/lib/supabase-admin'
import { getAccessContext, getDefaultRouteForRole } from '@/lib/access'
import { syncUserWorkspaceAccess } from '@/lib/invitations'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  // if "next" is in param, use it as the redirect URL
  const requestedNext = searchParams.get('next')

  if (code) {
    const supabase = createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (user) {
        try {
          const admin = createAdminClient()
          const cookieStore = cookies()

          await ensureProfile(admin as any, user)
          const workspaceState = await syncUserWorkspaceAccess(admin as any, user)
          const selection = readBillingSelectionFromCookies(cookieStore)

          if (selection && workspaceState.workspaceId) {
            await upsertWorkspaceSubscription(admin as any, {
              workspaceId: workspaceState.workspaceId,
              userId: user.id,
              planId: selection.planId,
              billingCycle: selection.billingCycle,
              status: 'pending',
            })

            cookieStore.set(SELECTED_PLAN_COOKIE, '', { path: '/', maxAge: 0, sameSite: 'lax' })
            cookieStore.set(SELECTED_BILLING_COOKIE, '', { path: '/', maxAge: 0, sameSite: 'lax' })
          }

          const provider = user.app_metadata?.provider
          const googleTokens = await getGoogleTokensFromSupabaseSession(supabase)

          if (provider === 'google' && googleTokens?.access_token && user.email) {
            const { data: existing, error: existingError } = await admin
              .from('email_accounts')
              .select('id')
              .eq('user_id', user.id)
              .eq('email_address', user.email)
              .maybeSingle()

            if (existingError) {
              console.error('Failed to lookup synced email account:', existingError)
            }

            const payload = {
              user_id: user.id,
              email_address: user.email,
              display_name:
                user.user_metadata?.full_name ||
                user.user_metadata?.name ||
                user.email.split('@')[0],
              provider: 'google',
              access_token: googleTokens.access_token,
              refresh_token: googleTokens.refresh_token || '',
              is_primary: true,
            }

            if (existing?.id) {
              const { error: updateError } = await admin
                .from('email_accounts')
                .update({
                  display_name: payload.display_name,
                  is_primary: true,
                })
                .eq('id', existing.id)

              if (updateError) {
                console.error('Failed to update synced email account:', updateError)
              }

              await admin
                .from('email_accounts')
                .update({ is_primary: false })
                .eq('user_id', user.id)
                .neq('id', existing.id)
            } else {
              const { error: insertError } = await admin
                .from('email_accounts')
                .insert(payload)

              if (insertError) {
                console.error('Failed to insert synced email account:', insertError)
              }

              await admin
                .from('email_accounts')
                .update({ is_primary: false })
                .eq('user_id', user.id)
                .eq('provider', 'google')
                .neq('email_address', user.email)
            }
          }
        } catch (syncError) {
          console.error('Post-login Google sync bootstrap failed:', syncError)
        }
      }

      const access = await getAccessContext(supabase, user)
      const next = requestedNext ?? getDefaultRouteForRole(access.role)

      return NextResponse.redirect(`${origin}${next}`)
    }
  }

  // return the user to an error page with instructions
  return NextResponse.redirect(`${origin}/login?message=Could not authenticate user`)
}
