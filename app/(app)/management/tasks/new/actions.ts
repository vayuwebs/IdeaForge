'use server'

import { createClient } from '@/lib/supabase/server'
import { ensureProfile } from '@/lib/profiles'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

export async function addTask(formData: FormData) {
  const supabase = createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    redirect('/login?message=Must be logged in')
  }

  await ensureProfile(supabase, user)

  const newTask = {
    user_id: user.id,
    title: formData.get('title') as string,
    description: formData.get('description') as string,
    status: formData.get('status') as string || 'todo',
    priority: formData.get('priority') as string || 'medium',
    due_date: formData.get('dueDate') ? new Date(formData.get('dueDate') as string).toISOString() : null,
  }

  const { error } = await supabase.from('tasks').insert([newTask])

  if (error) {
    console.error("Insert error", error)
    redirect('/management/tasks/new?error=Fail')
  }

  revalidatePath('/management/tasks')
  redirect('/management/tasks')
}
