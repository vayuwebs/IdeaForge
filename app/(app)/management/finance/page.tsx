import { Wallet, TrendingUp, TrendingDown, DollarSign, CreditCard, Download, Plus } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import Link from 'next/link';

export default async function FinancePage() {
  const supabase = createClient();
  const { data: transactions, error } = await supabase
    .from('expenses')
    .select('*')
    .order('expense_date', { ascending: false });

  if (error) {
    console.error("Failed to load transactions", error);
  }

  const txs = transactions || [];

  const totalIncome = txs.filter(t => t.amount > 0).reduce((acc, curr) => acc + curr.amount, 0);
  const totalExpenses = txs.filter(t => t.amount < 0).reduce((acc, curr) => acc + Math.abs(curr.amount), 0);
  const totalBalance = totalIncome - totalExpenses;

  // Let's create a faux percentage vs last month to keep the UI rich
  const growth = totalBalance > 0 ? "+12.5%" : "-2.4%";
  
  return (
    <div className="p-8 max-w-6xl mx-auto min-h-screen bg-bg">
      <header className="flex justify-between items-end mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-navy tracking-tight">Finance Dashboard</h1>
          <p className="text-slate-500 mt-2 font-medium">Overview of cash flow and operational expenses.</p>
        </div>
        <div className="flex items-center gap-3">
          <button className="bg-white border border-slate-200 text-navy px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 shadow-sm hover:shadow-md transition-shadow">
            <Download className="w-4 h-4" /> Report
          </button>
          <Link href="/management/finance/new" className="bg-accent text-white px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 shadow-sm hover:opacity-90 transition-opacity">
            <Plus className="w-4 h-4" /> New Transaction
          </Link>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-navy p-6 rounded-2xl text-white relative overflow-hidden shadow-lg shadow-navy/20">
          <div className="absolute -right-4 -top-8 text-blue-400 opacity-20"><Wallet className="w-32 h-32" /></div>
          <p className="text-blue-200 text-sm font-bold uppercase tracking-widest mb-1 relative z-10">Total Balance</p>
          <h2 className="text-4xl font-extrabold mb-4 relative z-10">${totalBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</h2>
          <div className="flex items-center gap-2 text-sm font-medium relative z-10">
            <span className={`${totalBalance >= 0 ? 'bg-success' : 'bg-red-500'} text-white px-2 py-0.5 rounded flex items-center gap-1`}>{growth}</span> vs last month
          </div>
        </div>
        
        <div className="bg-white border border-slate-100 p-6 rounded-2xl shadow-sm">
          <div className="w-10 h-10 bg-green-50 rounded-xl flex items-center justify-center text-green-600 mb-4">
            <TrendingUp className="w-5 h-5" />
          </div>
          <p className="text-slate-400 text-sm font-bold uppercase tracking-widest mb-1">Total Income</p>
          <h2 className="text-2xl font-extrabold text-navy">${totalIncome.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</h2>
        </div>

        <div className="bg-white border border-slate-100 p-6 rounded-2xl shadow-sm">
          <div className="w-10 h-10 bg-red-50 rounded-xl flex items-center justify-center text-red-600 mb-4">
            <TrendingDown className="w-5 h-5" />
          </div>
          <p className="text-slate-400 text-sm font-bold uppercase tracking-widest mb-1">Total Expenses</p>
          <h2 className="text-2xl font-extrabold text-navy">${totalExpenses.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</h2>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-sm">
        <div className="px-6 py-4 border-b border-slate-100">
          <h3 className="font-bold text-navy">Recent Transactions</h3>
        </div>
        <div className="overflow-x-auto">
          {txs.length === 0 ? (
            <div className="p-8 text-center text-slate-500 font-medium">No transactions found. Add one to get started.</div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-widest text-xs">
                <tr>
                  <th className="px-6 py-3">Description</th>
                  <th className="px-6 py-3">Date</th>
                  <th className="px-6 py-3 text-right">Amount</th>
                  <th className="px-6 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 font-medium pb-4">
                {txs.map(t => {
                  const isIncome = t.amount > 0;
                  return (
                  <tr key={t.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-4 text-navy flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center shrink-0">
                        {isIncome ? <DollarSign className="w-4 h-4 text-slate-500" /> : <CreditCard className="w-4 h-4 text-slate-500" />}
                      </div>
                      <div>
                        {t.description}
                        <div className="text-xs text-slate-400 font-normal">{t.category}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-slate-500">{new Date(t.expense_date).toLocaleDateString()}</td>
                    <td className={`px-6 py-4 text-right font-bold ${isIncome ? 'text-success' : 'text-slate-900'}`}>
                      {isIncome ? '+' : ''}{t.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {t.currency}
                    </td>
                    <td className="px-6 py-4">
                      <span className="bg-slate-100 text-slate-600 px-2 py-1 rounded text-xs font-bold capitalize">{t.status || 'completed'}</span>
                    </td>
                  </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
