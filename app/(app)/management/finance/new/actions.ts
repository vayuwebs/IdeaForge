'use server'

import { createClient } from '@/lib/supabase/server'
import { ensureProfile } from '@/lib/profiles'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

export async function addTransaction(formData: FormData) {
  const supabase = createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    redirect('/login?message=Must be logged in')
  }

  await ensureProfile(supabase, user)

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
    description: formData.get('description') as string,
    category: formData.get('category') as string || 'General',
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
