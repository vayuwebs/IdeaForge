import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: Request) {
  const url = new URL(request.url)
  const code = url.searchParams.get('code')
  const origin = process.env.NEXT_PUBLIC_APP_URL || url.origin
  if (code) {
    const db = await createClient()
    const { error } = await db.auth.exchangeCodeForSession(code)
    if (!error) {
      const path = url.searchParams.get('flow') === 'recovery'
        ? '/auth/update-password'
        : '/workspace'
      return NextResponse.redirect(new URL(path, origin))
    }
  }
  return NextResponse.redirect(new URL('/login?error=auth', origin))
}
