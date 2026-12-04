import { Download, Plus } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import Link from 'next/link';
import FinanceDashboardClient from '@/components/finance/FinanceDashboardClient';
import { getAccessContext } from '@/lib/access';
import { redirect } from 'next/navigation';

export default async function FinancePage() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');
  
  const access = await getAccessContext(supabase, user);
  if (!access.canAccessFinance) redirect('/dashboard');

  const { data: transactions, error } = await supabase
    .from('expenses')
    .select('*')
    .order('expense_date', { ascending: false });

  if (error) {
    console.error("Failed to load transactions", error);
  }

  const txs = transactions || [];
  const currency = txs[0]?.currency || 'USD';
  
  return (
    <div className="mx-auto max-w-6xl bg-background p-8">
      <header className="mb-8 flex items-end justify-between">
        <div>
          <h1 className="text-4xl font-semibold tracking-tight text-[#2a3439]">Finance Dashboard</h1>
          <p className="mt-2 max-w-2xl text-base font-medium text-[#566166]">
            A clearer operating view of cash movement, spending patterns, and monthly signals across your recorded transactions.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button className="flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-medium text-[#455f87] shadow-sm ring-1 ring-[rgba(169,180,185,0.15)] transition-colors hover:bg-[#f0f4f7]">
            <Download className="w-4 h-4" /> Report
          </button>
          <Link href="/management/finance/new" className="flex items-center gap-2 rounded-xl bg-[#455f87] px-4 py-2.5 text-sm font-medium text-white shadow-[0_18px_36px_rgba(69,95,135,0.16)] transition-opacity hover:bg-[#39537a]">
            <Plus className="w-4 h-4" /> New Transaction
          </Link>
        </div>
      </header>

      <FinanceDashboardClient transactions={txs} currency={currency} />
    </div>
  );
}
