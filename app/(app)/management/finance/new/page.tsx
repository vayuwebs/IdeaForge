import { addTransaction } from './actions'
import Link from 'next/link'
import SubmitButton from '@/components/ui/submit-button'
import { createClient } from '@/lib/supabase/server'
import { getAccessContext } from '@/lib/access'
import { redirect } from 'next/navigation'

export default async function NewTransactionPage() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');
  
  const access = await getAccessContext(supabase, user);
  if (!access.canAccessFinance) redirect('/dashboard');

  return (
    <div className="mx-auto max-w-2xl bg-background p-8">
      <header className="mb-8">
        <h1 className="text-4xl font-semibold tracking-tight text-[#2a3439]">Add Transaction</h1>
        <p className="mt-2 max-w-xl text-base font-medium text-[#566166]">
          Record income and expenses with consistent categories so monthly trends, burn signals, and finance insights stay accurate.
        </p>
      </header>

      <form action={addTransaction} className="space-y-5 rounded-[1.5rem] bg-white p-8 shadow-sm ring-1 ring-[rgba(169,180,185,0.12)]">
        <div className="rounded-2xl bg-[#f7f4ee] p-4 text-sm leading-7 text-[#566166] ring-1 ring-[rgba(169,180,185,0.1)]">
          Use clear descriptions and stable categories like Payroll, Software, Sales, Travel, or Operations. That keeps the finance dashboard much more useful over time.
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-[#2a3439]" htmlFor="description">Description</label>
          <input required name="description" type="text" className="w-full rounded-2xl bg-[#f0f4f7] px-4 py-3 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15" placeholder="e.g. Server Hosting, Client Payment" />
        </div>
        
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="mb-2 block text-sm font-medium text-[#2a3439]" htmlFor="amount">Amount</label>
            <input required name="amount" type="number" step="0.01" min="0" className="w-full rounded-2xl bg-[#f0f4f7] px-4 py-3 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15" placeholder="0.00" />
          </div>
          <div>
             <label className="mb-2 block text-sm font-medium text-[#2a3439]" htmlFor="currency">Currency</label>
             <select name="currency" className="w-full rounded-2xl bg-[#f0f4f7] px-4 py-3 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15">
              <option value="USD">USD ($)</option>
              <option value="EUR">EUR (€)</option>
              <option value="GBP">GBP (£)</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="mb-2 block text-sm font-medium text-[#2a3439]" htmlFor="type">Transaction Type</label>
            <select name="type" className="w-full rounded-2xl bg-[#f0f4f7] px-4 py-3 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15">
              <option value="expense">Expense (-)</option>
              <option value="income">Income (+)</option>
            </select>
            <p className="mt-2 text-xs text-slate-500">Expenses are stored as negative amounts, income as positive.</p>
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium text-[#2a3439]" htmlFor="date">Date</label>
            <input required name="date" type="date" className="w-full rounded-2xl bg-[#f0f4f7] px-4 py-3 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15" />
          </div>
        </div>
        
        <div>
          <label className="mb-2 block text-sm font-medium text-[#2a3439]" htmlFor="category">Category</label>
          <input name="category" type="text" className="w-full rounded-2xl bg-[#f0f4f7] px-4 py-3 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15" placeholder="e.g. Software, Payroll, Sales" />
        </div>

        <div className="flex justify-end gap-3 pt-4">
          <Link href="/management/finance" className="rounded-xl px-4 py-2.5 text-sm font-medium text-[#566166] transition-colors hover:bg-[#f0f4f7]">
            Cancel
          </Link>
          <SubmitButton
            label="Save Transaction"
            pendingLabel="Saving..."
            className="rounded-xl bg-[#455f87] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#39537a] disabled:cursor-not-allowed disabled:opacity-60"
          />
        </div>
      </form>
    </div>
  )
}
