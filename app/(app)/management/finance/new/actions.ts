'use server'

import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase-admin'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { getAccessContext } from '@/lib/access'
import { getActiveWorkspaceId } from '@/lib/workspaces'

export async function addTransaction(formData: FormData) {
  const supabase = createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    redirect('/login?message=Must be logged in')
  }

  const access = await getAccessContext(supabase, user)
  if (!access.canAccessFinance) {
    redirect('/dashboard')
  }

  const workspaceId = await getActiveWorkspaceId(supabase, user.id)
  if (!workspaceId) {
    redirect('/management/finance/new?error=no-workspace')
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

  // Multiply by -1 if type is 'expense' to adhere to our positive/negative data handling
  let rawAmount = parseFloat(formData.get('amount') as string)
  const isExpense = formData.get('type') === 'expense'
  if (isExpense) {
    rawAmount = -Math.abs(rawAmount)
  } else {
    rawAmount = Math.abs(rawAmount)
  }

  const transaction = {
    user_id: user.id,
    workspace_id: workspaceId,
    description: (formData.get('description') as string).trim(),
    category: ((formData.get('category') as string) || 'General').trim() || 'General',
    amount: rawAmount,
    currency: formData.get('currency') as string || 'USD',
    expense_date: formData.get('date') ? new Date(formData.get('date') as string).toISOString() : new Date().toISOString(),
    status: 'completed'
  }

  const { error } = await supabase.from('expenses').insert([transaction])

  if (error) {
    console.error("Insert error", error)
    redirect('/management/finance/new?error=Fail')
  }

  revalidatePath('/management/finance')
  redirect('/management/finance')
}
