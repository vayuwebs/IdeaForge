'use server'

import { createClient } from '@/lib/supabase/server'
import { ensureProfile } from '@/lib/profiles'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

export async function addStaff(formData: FormData) {
  const supabase = createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    redirect('/login?message=Must be logged in')
  }

  await ensureProfile(supabase, user)

  const newStaff = {
    user_id: user.id,
    full_name: formData.get('fullName') as string,
    email: formData.get('email') as string,
    role: formData.get('role') as string,
    department: formData.get('department') as string,
    avatar_color: 'bg-emerald-100 text-emerald-700', // Mock random color or static
  }

  const { error } = await supabase.from('staff').insert([newStaff])

  if (error) {
    console.error("Insert error", error)
    redirect('/management/staff/new?error=Fail')
  }

  revalidatePath('/management/staff')
  redirect('/management/staff')
}
