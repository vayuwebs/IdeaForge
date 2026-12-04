"use client";

import { ArrowDownRight, ArrowUpRight, CreditCard, Landmark, Receipt, Search, TrendingDown, TrendingUp, Wallet } from 'lucide-react';
import { useMemo, useState } from 'react';

type TransactionRecord = {
  id: string;
  description: string | null;
  category: string | null;
  amount: number;
  currency: string | null;
  expense_date: string | null;
  status: string | null;
};

type SummaryCard = {
  label: string;
  value: string;
  note: string;
  tone: 'positive' | 'neutral' | 'negative';
};

function formatCurrency(amount: number, currency = 'USD') {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(amount);
}

function formatDate(value: string | null | undefined) {
  if (!value) return 'Unknown date';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

function getMonthKey(value: string | null | undefined) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}

function getMonthLabel(key: string) {
  const [year, month] = key.split('-').map(Number);
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(year, month - 1, 1)));
}

export default function FinanceDashboardClient({
  transactions,
  currency,
}: {
  transactions: TransactionRecord[];
  currency: string;
}) {
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'income' | 'expense'>('all');
  const [categoryFilter, setCategoryFilter] = useState('All Categories');

  const filteredTransactions = useMemo(() => {
    const lowerQuery = query.trim().toLowerCase();
    return transactions.filter((transaction) => {
      const matchesQuery =
        !lowerQuery ||
        [transaction.description, transaction.category, transaction.status]
          .some((value) => (value || '').toLowerCase().includes(lowerQuery));

      const isIncome = Number(transaction.amount) > 0;
      const matchesType =
        typeFilter === 'all' ||
        (typeFilter === 'income' && isIncome) ||
        (typeFilter === 'expense' && !isIncome);

      const matchesCategory =
        categoryFilter === 'All Categories' || (transaction.category || 'General') === categoryFilter;

      return matchesQuery && matchesType && matchesCategory;
    });
  }, [categoryFilter, query, transactions, typeFilter]);

  const categories = useMemo(() => {
    return [
      'All Categories',
      ...Array.from(
        new Set(
          transactions
            .map((transaction) => transaction.category || 'General')
            .sort((a, b) => a.localeCompare(b))
        )
      ),
    ];
  }, [transactions]);

  const financeSummary = useMemo(() => {
    const income = transactions.filter((transaction) => Number(transaction.amount) > 0);
    const expenses = transactions.filter((transaction) => Number(transaction.amount) < 0);
    const totalIncome = income.reduce((sum, transaction) => sum + Number(transaction.amount), 0);
    const totalExpenses = expenses.reduce((sum, transaction) => sum + Math.abs(Number(transaction.amount)), 0);
    const balance = totalIncome - totalExpenses;

    const monthly = new Map<string, { income: number; expense: number }>();
    for (const transaction of transactions) {
      const monthKey = getMonthKey(transaction.expense_date);
      if (!monthKey) continue;
      const current = monthly.get(monthKey) || { income: 0, expense: 0 };
      if (Number(transaction.amount) > 0) {
        current.income += Number(transaction.amount);
      } else {
        current.expense += Math.abs(Number(transaction.amount));
      }
      monthly.set(monthKey, current);
    }

    const sortedMonths = Array.from(monthly.entries()).sort((a, b) => a[0].localeCompare(b[0]));
    const latestMonth = sortedMonths[sortedMonths.length - 1];
    const previousMonth = sortedMonths[sortedMonths.length - 2];

    const latestMonthExpense = latestMonth?.[1].expense || 0;
    const previousMonthExpense = previousMonth?.[1].expense || 0;
    const monthChange =
      previousMonthExpense > 0
        ? ((latestMonthExpense - previousMonthExpense) / previousMonthExpense) * 100
        : latestMonthExpense > 0
        ? 100
        : 0;

    const expenseByCategory = new Map<string, number>();
    for (const transaction of expenses) {
      const category = transaction.category || 'General';
      expenseByCategory.set(category, (expenseByCategory.get(category) || 0) + Math.abs(Number(transaction.amount)));
    }

    const topExpenseCategory = Array.from(expenseByCategory.entries()).sort((a, b) => b[1] - a[1])[0];
    const avgMonthlyExpense =
      sortedMonths.length > 0
        ? sortedMonths.reduce((sum, [, values]) => sum + values.expense, 0) / sortedMonths.length
        : 0;
    const runwayMonths = avgMonthlyExpense > 0 ? balance / avgMonthlyExpense : null;

    const cards: SummaryCard[] = [
      {
        label: 'Net Position',
        value: formatCurrency(balance, currency),
        note:
          balance >= 0
            ? 'Cash position remains positive based on recorded entries.'
            : 'Expenses are currently ahead of income in the recorded ledger.',
        tone: balance >= 0 ? 'positive' : 'negative',
      },
      {
        label: 'Income Recorded',
        value: formatCurrency(totalIncome, currency),
        note: `${income.length} income entr${income.length === 1 ? 'y' : 'ies'} tracked so far.`,
        tone: 'positive',
      },
      {
        label: 'Expense Recorded',
        value: formatCurrency(totalExpenses, currency),
        note: `${expenses.length} expense entr${expenses.length === 1 ? 'y' : 'ies'} captured so far.`,
        tone: totalExpenses > totalIncome && totalIncome > 0 ? 'negative' : 'neutral',
      },
      {
        label: 'Monthly Spend Trend',
        value: `${monthChange >= 0 ? '+' : ''}${monthChange.toFixed(1)}%`,
        note:
          latestMonth && previousMonth
            ? `${getMonthLabel(latestMonth[0])} vs ${getMonthLabel(previousMonth[0])}`
            : 'More monthly history will sharpen this signal.',
        tone: monthChange <= 0 ? 'positive' : monthChange > 15 ? 'negative' : 'neutral',
      },
    ];

    const insights = [
      topExpenseCategory
        ? `${topExpenseCategory[0]} is the highest spend category at ${formatCurrency(topExpenseCategory[1], currency)}.`
        : 'No expense categories have been recorded yet.',
      avgMonthlyExpense > 0
        ? `Average monthly expense run-rate is ${formatCurrency(avgMonthlyExpense, currency)}.`
        : 'More transaction history is needed to estimate monthly run-rate.',
      runwayMonths !== null
        ? `At the current recorded burn, the ledger suggests roughly ${runwayMonths.toFixed(1)} months of runway.`
        : 'Runway cannot be estimated until expenses are recorded consistently.',
      latestMonth
        ? `Latest active month in the ledger is ${getMonthLabel(latestMonth[0])}.`
        : 'No monthly trend signal is available yet.',
    ];

    return {
      cards,
      insights,
      topExpenseCategory,
      avgMonthlyExpense,
    };
  }, [currency, transactions]);

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {financeSummary.cards.map((card, index) => (
          <div key={index} className="rounded-[1.5rem] bg-white p-5 shadow-sm ring-1 ring-[rgba(169,180,185,0.12)]">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">{card.label}</p>
                <p className="mt-2 text-3xl font-semibold tracking-[-0.05em] text-[#2a3439]">{card.value}</p>
              </div>
              <div
                className={`rounded-2xl p-3 ${
                  card.tone === 'positive'
                    ? 'bg-emerald-50 text-emerald-600'
                    : card.tone === 'negative'
                    ? 'bg-rose-50 text-rose-600'
                    : 'bg-[#edf2f7] text-[#455f87]'
                }`}
              >
                {card.label.includes('Income') ? (
                  <ArrowUpRight className="h-5 w-5" />
                ) : card.label.includes('Expense') ? (
                  <ArrowDownRight className="h-5 w-5" />
                ) : card.label.includes('Trend') ? (
                  <TrendingUp className="h-5 w-5" />
                ) : (
                  <Wallet className="h-5 w-5" />
                )}
              </div>
            </div>
            <p className="mt-4 text-sm leading-7 text-[#566166]">{card.note}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.35fr_0.65fr]">
        <div className="rounded-[1.75rem] bg-white p-5 shadow-sm ring-1 ring-[rgba(169,180,185,0.12)]">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search transactions by description, category, or status..."
                className="w-full rounded-full bg-[#f0f4f7] py-2.5 pl-10 pr-4 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15"
              />
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <select
                value={typeFilter}
                onChange={(event) => setTypeFilter(event.target.value as 'all' | 'income' | 'expense')}
                className="rounded-xl bg-[#f0f4f7] px-4 py-2.5 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15"
              >
                <option value="all">All Types</option>
                <option value="income">Income</option>
                <option value="expense">Expense</option>
              </select>
              <select
                value={categoryFilter}
                onChange={(event) => setCategoryFilter(event.target.value)}
                className="rounded-xl bg-[#f0f4f7] px-4 py-2.5 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15"
              >
                {categories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-6 overflow-hidden rounded-2xl ring-1 ring-[rgba(169,180,185,0.08)]">
            {filteredTransactions.length === 0 ? (
              <div className="bg-[#fbfaf7] p-8 text-center text-sm font-medium text-slate-500">
                No transactions match your current filters.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#fbfaf7] text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                    <tr>
                      <th className="px-6 py-4">Transaction</th>
                      <th className="px-6 py-4">Date</th>
                      <th className="px-6 py-4">Category</th>
                      <th className="px-6 py-4 text-right">Amount</th>
                      <th className="px-6 py-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredTransactions.map((transaction) => {
                      const isIncome = Number(transaction.amount) > 0;
                      return (
                        <tr key={transaction.id} className="bg-white transition-colors hover:bg-[#fcfbf8]">
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <div className="rounded-xl bg-[#edf2f7] p-2 text-[#455f87]">
                                {isIncome ? <Landmark className="h-4 w-4" /> : <Receipt className="h-4 w-4" />}
                              </div>
                              <div>
                                <p className="font-medium text-[#2a3439]">{transaction.description || 'Untitled transaction'}</p>
                                <p className="text-xs text-slate-400">{isIncome ? 'Income flow' : 'Expense outflow'}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 text-[#566166]">{formatDate(transaction.expense_date)}</td>
                          <td className="px-6 py-4 text-[#566166]">{transaction.category || 'General'}</td>
                          <td className={`px-6 py-4 text-right font-semibold ${isIncome ? 'text-emerald-600' : 'text-[#2a3439]'}`}>
                            {isIncome ? '+' : '-'}
                            {formatCurrency(Math.abs(Number(transaction.amount)), transaction.currency || currency)}
                          </td>
                          <td className="px-6 py-4">
                            <span className="rounded-full bg-[#edf2f7] px-3 py-1 text-xs font-medium capitalize text-[#566166]">
                              {transaction.status || 'completed'}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-[1.75rem] bg-white p-5 shadow-sm ring-1 ring-[rgba(169,180,185,0.12)]">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">Finance Insights</p>
            <div className="mt-5 space-y-4">
              {financeSummary.insights.map((insight, index) => (
                <div key={index} className="rounded-2xl bg-[#fbfaf7] p-4 text-sm leading-7 text-[#566166] ring-1 ring-[rgba(169,180,185,0.1)]">
                  {insight}
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-[1.75rem] bg-white p-5 shadow-sm ring-1 ring-[rgba(169,180,185,0.12)]">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">Operating Signals</p>
            <div className="mt-5 space-y-4">
              <div className="rounded-2xl bg-[#edf2f7] p-4">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-white p-2 text-[#455f87] ring-1 ring-[rgba(169,180,185,0.12)]">
                    <TrendingDown className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#2a3439]">Top spend category</p>
                    <p className="text-sm text-[#566166]">
                      {financeSummary.topExpenseCategory
                        ? `${financeSummary.topExpenseCategory[0]} at ${formatCurrency(financeSummary.topExpenseCategory[1], currency)}`
                        : 'No category signal yet'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl bg-[#edf2f7] p-4">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-white p-2 text-[#455f87] ring-1 ring-[rgba(169,180,185,0.12)]">
                    <CreditCard className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#2a3439]">Average monthly burn</p>
                    <p className="text-sm text-[#566166]">
                      {financeSummary.avgMonthlyExpense > 0
                        ? formatCurrency(financeSummary.avgMonthlyExpense, currency)
                        : 'Not enough data yet'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
