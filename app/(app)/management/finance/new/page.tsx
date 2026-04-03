import { addTransaction } from './actions'
import Link from 'next/link'

export default function NewTransactionPage() {
  return (
    <div className="p-8 max-w-2xl mx-auto min-h-screen bg-bg">
      <header className="mb-8">
        <h1 className="text-3xl font-extrabold text-navy tracking-tight">Add Transaction</h1>
        <p className="text-slate-500 mt-2 font-medium">Record a new income or expense.</p>
      </header>

      <form action={addTransaction} className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 space-y-4">
        <div>
          <label className="block text-sm font-bold text-navy mb-1" htmlFor="description">Description</label>
          <input required name="description" type="text" className="w-full px-4 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:border-accent" placeholder="e.g. Server Hosting, Client Payment" />
        </div>
        
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-bold text-navy mb-1" htmlFor="amount">Amount</label>
            <input required name="amount" type="number" step="0.01" min="0" className="w-full px-4 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:border-accent" placeholder="0.00" />
          </div>
          <div>
             <label className="block text-sm font-bold text-navy mb-1" htmlFor="currency">Currency</label>
             <select name="currency" className="w-full px-4 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:border-accent">
              <option value="USD">USD ($)</option>
              <option value="EUR">EUR (€)</option>
              <option value="GBP">GBP (£)</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-bold text-navy mb-1" htmlFor="type">Transaction Type</label>
            <select name="type" className="w-full px-4 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:border-accent">
              <option value="expense">Expense (-)</option>
              <option value="income">Income (+)</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-bold text-navy mb-1" htmlFor="date">Date</label>
            <input required name="date" type="date" className="w-full px-4 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:border-accent" />
          </div>
        </div>
        
        <div>
          <label className="block text-sm font-bold text-navy mb-1" htmlFor="category">Category</label>
          <input name="category" type="text" className="w-full px-4 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:border-accent" placeholder="e.g. Software, Payroll, Sales" />
        </div>

        <div className="pt-4 flex justify-end gap-3 border-t border-slate-50">
          <Link href="/management/finance" className="px-4 py-2 rounded-lg text-sm font-bold text-slate-500 hover:bg-slate-50 border border-transparent">
            Cancel
          </Link>
          <button type="submit" className="bg-accent text-white px-4 py-2 rounded-lg text-sm font-bold hover:opacity-90 transition-opacity">
            Save Transaction
          </button>
        </div>
      </form>
    </div>
  )
}
