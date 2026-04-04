'use server'

import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase-admin'
import { buildTaskAssignmentFields } from '@/lib/task-assignment'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

export async function addTask(formData: FormData) {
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

  const newTask = {
    user_id: user.id,
    title: (formData.get('title') as string).trim(),
    description: ((formData.get('description') as string) || '').trim(),
    status: formData.get('status') as string || 'todo',
    priority: formData.get('priority') as string || 'medium',
    due_date: formData.get('dueDate') ? new Date(formData.get('dueDate') as string).toISOString() : null,
    ...buildTaskAssignmentFields({
      assignmentType: formData.get('assignmentType') as string,
      assignedStaffId: formData.get('assignedStaffId') as string,
      assignedTeamId: formData.get('assignedTeamId') as string,
    }),
  }

  const { error } = await supabase.from('tasks').insert([newTask])

  if (error) {
    console.error("Insert error", error)
    redirect('/management/tasks/new?error=Fail')
  }

  revalidatePath('/management/tasks')
  redirect('/management/tasks')
}
