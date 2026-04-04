'use server'

import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase-admin'
import { isMissingRelationError } from '@/lib/supabase-schema'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

function pickAvatarColor(name: string) {
  const palette = [
    'bg-emerald-100 text-emerald-700',
    'bg-blue-100 text-blue-700',
    'bg-amber-100 text-amber-700',
    'bg-rose-100 text-rose-700',
    'bg-violet-100 text-violet-700',
    'bg-cyan-100 text-cyan-700',
  ]

  const seed = name.split('').reduce((sum, char) => sum + char.charCodeAt(0), 0)
  return palette[seed % palette.length]
}

export async function addStaff(formData: FormData) {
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

  const fullName = formData.get('fullName') as string
  const teamId = ((formData.get('teamId') as string) || '').trim()

  const newStaff = {
    user_id: user.id,
    full_name: fullName,
    email: formData.get('email') as string,
    role: formData.get('role') as string,
    department: formData.get('department') as string,
    avatar_color: pickAvatarColor(fullName),
  }

  const { data: createdStaff, error } = await supabase
    .from('staff')
    .insert([newStaff])
    .select('id')
    .single()

  if (error) {
    console.error("Insert error", error)
    redirect('/management/staff/new?error=Fail')
  }

  if (teamId && createdStaff) {
    const { data: teamRecord } = await supabase
      .from('teams')
      .select('manager_staff_id')
      .eq('user_id', user.id)
      .eq('id', teamId)
      .maybeSingle()

    const { error: membershipError } = await supabase.from('team_members').insert({
      user_id: user.id,
      team_id: teamId,
      staff_id: createdStaff.id,
      is_manager: teamRecord?.manager_staff_id === createdStaff.id,
    })

    if (membershipError && !isMissingRelationError(membershipError, 'team_members')) {
      console.error("Membership insert error", membershipError)
      redirect('/management/staff/new?error=MembershipFail')
    }
  }

  revalidatePath('/management/staff')
  revalidatePath('/management/tasks')
  redirect('/management/staff')
}
