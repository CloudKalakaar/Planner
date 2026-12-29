import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, Trash2 } from 'lucide-react';
import { PageHeading } from '../components/artwork/PageHeading';
import { DonutChartSvg, DonutSlice } from '../components/charts/DonutChartSvg';
import { Modal } from '../components/ui/Modal';
import { usePlanner } from '../context/PlannerContext';
import { FinanceTransaction, TransactionType } from '../types/planner';
import { MONTH_SHORT_NAMES, addMonths, formatMonthYear, toISODate } from '../utils/dateUtils';

type FinanceTab = 'overview' | 'budget' | 'year' | 'net_worth';

const EXPENSE_CATEGORIES = ['Housing', 'Travel', 'Groceries', 'Eating out', 'Fun', 'Transport', 'Health', 'Other'];
const INCOME_CATEGORIES = ['Salary', 'Freelance', 'Investments', 'Gift', 'Other'];

const CATEGORY_COLORS: Record<string, string> = {
  Housing: '#D74147',
  Travel: '#7EB834',
  Groceries: '#219E71',
  'Eating out': '#D9A436',
  Fun: '#CC4E96',
  Transport: '#4C7BC4',
  Health: '#1F9E9C',
  Other: '#838C96',
  Salary: '#219E71',
  Freelance: '#4C7BC4',
  Investments: '#7EB834',
  Gift: '#CC4E96',
};

export const FinancesView: React.FC = () => {
  const { state, tokens, now, updateState, markDeleted } = usePlanner();
  const currency = state.settings.currency;

  const [tab, setTab] = useState<FinanceTab>('overview');
  const [cursor, setCursor] = useState(() => ({ year: now.getFullYear(), monthIndex: now.getMonth() }));

  // Transaction modal
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [txType, setTxType] = useState<TransactionType>('expense');
  const [txAmount, setTxAmount] = useState('');
  const [txCategory, setTxCategory] = useState('Groceries');
  const [txDesc, setTxDesc] = useState('');
  const [txDate, setTxDate] = useState(() => toISODate(now));

  // Net worth modal
  const [nwModalOpen, setNwModalOpen] = useState(false);
  const [nwName, setNwName] = useState('');
  const [nwKind, setNwKind] = useState<'asset' | 'liability'>('asset');
  const [nwCategory, setNwCategory] = useState('Cash & Savings');
  const [nwBalance, setNwBalance] = useState('');

  // Quick budget add state
  const [newBudgetCat, setNewBudgetCat] = useState('Groceries');
  const [newBudgetLimit, setNewBudgetLimit] = useState('300');

  const monthKey = `${cursor.year}-${String(cursor.monthIndex + 1).padStart(2, '0')}`;

  const monthTransactions = useMemo(
    () =>
      state.transactions
        .filter((t) => t.date.startsWith(monthKey))
        .sort((a, b) => b.date.localeCompare(a.date)),
    [state.transactions, monthKey]
  );

  const totalIncome = useMemo(
    () => monthTransactions.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0),
    [monthTransactions]
  );
  const totalSpent = useMemo(
    () => monthTransactions.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0),
    [monthTransactions]
  );
  const leftOver = totalIncome - totalSpent;
  const keptPct = totalIncome > 0 ? Math.max(0, Math.round((leftOver / totalIncome) * 100)) : 0;

  const expenseBreakdown = useMemo(() => {
    const map: Record<string, number> = {};
    for (const t of monthTransactions) {
      if (t.type === 'expense') {
        map[t.category] = (map[t.category] ?? 0) + t.amount;
      }
    }
    return Object.entries(map)
      .sort((a, b) => b[1] - a[1])
      .map(([category, amount]) => ({
        category,
        amount,
        pct: totalSpent > 0 ? Math.round((amount / totalSpent) * 100) : 0,
        color: CATEGORY_COLORS[category] ?? '#7E8A97',
      }));
  }, [monthTransactions, totalSpent]);

  const incomeBreakdown = useMemo(() => {
    const map: Record<string, number> = {};
    for (const t of monthTransactions) {
      if (t.type === 'income') {
        map[t.category] = (map[t.category] ?? 0) + t.amount;
      }
    }
    return Object.entries(map)
      .sort((a, b) => b[1] - a[1])
      .map(([category, amount]) => ({
        category,
        amount,
        pct: totalIncome > 0 ? Math.round((amount / totalIncome) * 100) : 0,
        color: CATEGORY_COLORS[category] ?? '#219E71',
      }));
  }, [monthTransactions, totalIncome]);

  const yearSummary = useMemo(() => {
    return MONTH_SHORT_NAMES.map((label, mIdx) => {
      const prefix = `${cursor.year}-${String(mIdx + 1).padStart(2, '0')}`;
      const txs = state.transactions.filter((t) => t.date.startsWith(prefix));
      const inc = txs.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
      const exp = txs.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
      return { label, inc, exp };
    });
  }, [state.transactions, cursor.year]);

  const openTxModal = (type: TransactionType) => {
    setTxType(type);
    setTxCategory(type === 'expense' ? 'Groceries' : 'Salary');
    setTxAmount('');
    setTxDesc('');
    setTxDate(toISODate(now).startsWith(monthKey) ? toISODate(now) : `${monthKey}-15`);
    setTxModalOpen(true);
  };

  const submitTransaction = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(txAmount);
    if (!Number.isFinite(num) || num <= 0) return;

    const item: FinanceTransaction = {
      id: `tx-${Date.now()}`,
      date: txDate,
      type: txType,
      amount: Math.round(num * 100) / 100,
      category: txCategory,
      description: txDesc.trim() || txCategory,
      updatedAt: new Date().toISOString(),
    };
    updateState((prev) => ({
      ...prev,
      transactions: [item, ...prev.transactions],
    }));
    setTxModalOpen(false);
  };

  const deleteTransaction = (id: string) => {
    updateState((prev) => ({
      ...prev,
      transactions: prev.transactions.filter((t) => t.id !== id),
    }));
    markDeleted(id);
  };

  const updateBudgetLimit = (category: string, limit: number) => {
    updateState((prev) => ({
      ...prev,
      budgets: prev.budgets.map((b) =>
        b.category === category ? { ...b, limit: Math.max(0, limit), updatedAt: new Date().toISOString() } : b
      ),
    }));
  };

  const addBudgetCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const lim = Math.max(0, Number(newBudgetLimit) || 0);
    const stamp = new Date().toISOString();
    updateState((prev) => {
      const exists = prev.budgets.some((b) => b.category === newBudgetCat);
      if (exists) {
        return {
          ...prev,
          budgets: prev.budgets.map((b) =>
            b.category === newBudgetCat ? { ...b, limit: lim, updatedAt: stamp } : b
          ),
        };
      }
      return {
        ...prev,
        budgets: [
          ...prev.budgets,
          {
            category: newBudgetCat,
            limit: lim,
            color: CATEGORY_COLORS[newBudgetCat] ?? '#4C7BC4',
            updatedAt: stamp,
          },
        ],
      };
    });
  };

  const addNetWorthAccount = (e: React.FormEvent) => {
    e.preventDefault();
    const bal = Number(nwBalance);
    if (!nwName.trim() || !Number.isFinite(bal)) return;
    updateState((prev) => ({
      ...prev,
      netWorthAccounts: [
        ...prev.netWorthAccounts,
        {
          id: `nw-${Date.now()}`,
          name: nwName.trim(),
          kind: nwKind,
          category: nwCategory,
          balance: Math.max(0, bal),
          updatedAt: new Date().toISOString(),
        },
      ],
    }));
    setNwName('');
    setNwBalance('');
    setNwModalOpen(false);
  };

  const fmt = (n: number) =>
    `${n < 0 ? '-' : ''}${currency}${Math.abs(n).toLocaleString(undefined, {
      maximumFractionDigits: 0,
    })}`;

  const balanceSlices: DonutSlice[] =
    totalIncome === 0 && totalSpent === 0
      ? []
      : [
          { label: 'Left over', value: Math.max(0, leftOver), color: '#F3B796' },
          { label: 'Spent', value: totalSpent, color: '#EA7D74' },
        ];

  return (
    <div className="space-y-4">
      <PageHeading
        title="Finances"
        tokens={tokens}
        rightSlot={
          <div className="flex flex-wrap items-center gap-2">
            {/* Segmented tabs */}
            <div className="flex items-center bg-white/80 rounded-xl p-1 border border-white text-xs font-medium">
              {(
                [
                  ['overview', 'Overview'],
                  ['budget', 'Budget'],
                  ['year', 'Year'],
                  ['net_worth', 'Net worth'],
                ] as [FinanceTab, string][]
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                    tab === id ? 'text-white shadow-xs' : 'text-slate-700 hover:bg-slate-100'
                  }`}
                  style={tab === id ? { backgroundColor: tokens.buttonPrimaryBg } : undefined}
                >
                  {label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => openTxModal('income')}
              className="px-3.5 py-2 rounded-xl text-xs font-medium bg-white/90 hover:bg-white text-slate-800 border border-white shadow-xs cursor-pointer"
            >
              Add income
            </button>
            <button
              type="button"
              onClick={() => openTxModal('expense')}
              className="px-3.5 py-2 rounded-xl text-xs font-medium shadow-xs cursor-pointer"
              style={{ backgroundColor: tokens.buttonPrimaryBg, color: tokens.buttonPrimaryText }}
            >
              Add expense
            </button>
          </div>
        }
      />

      {/* Month Navigator */}
      {tab !== 'net_worth' && (
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 bg-white/80 rounded-xl p-1 border border-white">
            <button
              type="button"
              onClick={() => setCursor((c) => addMonths(c.year, c.monthIndex, -1))}
              aria-label="Previous month"
              className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-700 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setCursor({ year: now.getFullYear(), monthIndex: now.getMonth() })}
              className="px-3 py-1 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              This month
            </button>
            <button
              type="button"
              onClick={() => setCursor((c) => addMonths(c.year, c.monthIndex, 1))}
              aria-label="Next month"
              className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-700 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <span className="font-display text-2xl font-medium text-slate-900">
            {tab === 'year' ? cursor.year : formatMonthYear(cursor.year, cursor.monthIndex)}
          </span>
        </div>
      )}

      {tab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* This month's balance */}
          <section
            className="lg:col-span-5 glass-dark-card rounded-[22px] p-5 border border-white/15 flex flex-col items-center justify-between text-white"
            style={{ background: tokens.darkCardGradient }}
          >
            <h2 className="font-display text-2xl font-medium self-start" style={{ color: tokens.accentGold }}>
              This month&apos;s balance
            </h2>

            <div className="my-4">
              <DonutChartSvg
                slices={balanceSlices}
                centerTitle={fmt(leftOver)}
                centerSub={leftOver >= 0 ? 'left over' : 'over budget'}
                size={168}
                thickness={22}
                darkText
                trackColor="rgba(255,255,255,0.12)"
              />
            </div>

            <div className="w-full max-w-xs space-y-3 text-center">
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <div className="text-xs text-white/70">Income</div>
                  <div className="text-lg font-medium tabular-nums">{fmt(totalIncome)}</div>
                </div>
                <div>
                  <div className="text-xs text-white/70">Spent</div>
                  <div className="text-lg font-medium tabular-nums">{fmt(totalSpent)}</div>
                </div>
              </div>
              <p className="text-xs text-white/75">
                {totalIncome > 0
                  ? `You've kept ${keptPct}% of what came in.`
                  : 'Add income to track your monthly savings rate.'}
              </p>
            </div>
          </section>

          {/* Where it went */}
          <section
            className="lg:col-span-7 glass-card rounded-[22px] p-5 border flex flex-col justify-between"
            style={{ backgroundColor: tokens.lightCardBg, borderColor: tokens.lightCardBorder }}
          >
            <h2 className="font-display text-2xl font-medium text-slate-900 mb-3">Where it went</h2>
            {expenseBreakdown.length === 0 ? (
              <div className="py-12 text-center text-sm text-slate-500">
                No expenses recorded for this month.
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row items-center gap-6 my-auto">
                <DonutChartSvg
                  slices={expenseBreakdown.map((e) => ({
                    label: e.category,
                    value: e.amount,
                    color: e.color,
                  }))}
                  centerTitle={fmt(totalSpent)}
                  centerSub="spent"
                  size={168}
                  thickness={24}
                />
                <div className="flex-1 w-full space-y-2.5">
                  {expenseBreakdown.map((item) => (
                    <div key={item.category} className="grid grid-cols-[14px_1fr_auto_40px] items-center gap-2.5 text-sm">
                      <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: item.color }} />
                      <span className="text-slate-800 truncate">{item.category}</span>
                      <span className="font-medium text-slate-900 tabular-nums">{fmt(item.amount)}</span>
                      <span className="text-xs text-slate-500 text-right tabular-nums">{item.pct}%</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Where it came from */}
          <section
            className="lg:col-span-5 glass-card rounded-[22px] p-5 border"
            style={{ backgroundColor: tokens.lightCardBg, borderColor: tokens.lightCardBorder }}
          >
            <h2 className="font-display text-2xl font-medium text-slate-900 mb-4">Where it came from</h2>
            {incomeBreakdown.length === 0 ? (
              <p className="text-sm text-slate-500 py-8 text-center">No income logged this month.</p>
            ) : (
              <div className="flex flex-col sm:flex-row items-center gap-5">
                <DonutChartSvg
                  slices={incomeBreakdown.map((i) => ({
                    label: i.category,
                    value: i.amount,
                    color: i.color,
                  }))}
                  centerTitle={fmt(totalIncome)}
                  centerSub="income"
                  size={138}
                  thickness={18}
                />
                <div className="flex-1 w-full space-y-2">
                  {incomeBreakdown.map((item) => (
                    <div key={item.category} className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: item.color }} />
                        <span className="text-slate-700">{item.category}</span>
                      </div>
                      <span className="font-medium text-slate-900 tabular-nums">{fmt(item.amount)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Budgets preview */}
          <section
            className="lg:col-span-7 glass-card rounded-[22px] p-5 border"
            style={{ backgroundColor: tokens.lightCardBg, borderColor: tokens.lightCardBorder }}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-2xl font-medium text-slate-900">Budgets</h2>
              <button
                type="button"
                onClick={() => setTab('budget')}
                className="px-3 py-1 rounded-xl text-xs font-medium bg-white/90 hover:bg-white border border-slate-200/80 text-slate-700 cursor-pointer"
              >
                See all
              </button>
            </div>
            {state.budgets.length === 0 ? (
              <div className="py-6 text-center text-sm text-slate-500 space-y-2">
                <p>No category budgets set yet.</p>
                <button
                  type="button"
                  onClick={() => setTab('budget')}
                  className="px-3.5 py-1.5 rounded-xl text-xs font-medium cursor-pointer"
                  style={{ backgroundColor: tokens.buttonPrimaryBg, color: tokens.buttonPrimaryText }}
                >
                  Set your budgets
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {state.budgets.slice(0, 3).map((b) => {
                  const spent = monthTransactions
                    .filter((t) => t.type === 'expense' && t.category === b.category)
                    .reduce((s, t) => s + t.amount, 0);
                  const pct = b.limit > 0 ? Math.round((spent / b.limit) * 100) : 0;
                  return (
                    <div
                      key={b.category}
                      className="flex sm:flex-col items-center justify-between sm:justify-center text-left sm:text-center bg-white/55 rounded-2xl p-3 gap-3 sm:gap-0"
                    >
                      <DonutChartSvg
                        slices={[{ label: b.category, value: Math.min(spent, b.limit), color: b.color }]}
                        centerTitle={`${pct}%`}
                        centerSub={b.category}
                        size={88}
                        thickness={10}
                      />
                      <span className="sm:mt-2 text-xs text-slate-600 tabular-nums">
                        {fmt(spent)} / {fmt(b.limit)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {tab === 'budget' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <section
            className="lg:col-span-5 glass-card rounded-[22px] p-5 border space-y-3"
            style={{ backgroundColor: tokens.lightCardBg, borderColor: tokens.lightCardBorder }}
          >
            <h2 className="font-display text-2xl font-medium text-slate-900">Monthly category limits</h2>

            <form onSubmit={addBudgetCategory} className="flex flex-wrap gap-2">
              <select
                value={newBudgetCat}
                onChange={(e) => setNewBudgetCat(e.target.value)}
                className="flex-1 min-w-[120px] rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs"
              >
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={0}
                step={10}
                value={newBudgetLimit}
                onChange={(e) => setNewBudgetLimit(e.target.value)}
                placeholder="Limit"
                className="w-24 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs"
              />
              <button
                type="submit"
                className="px-3.5 py-1.5 rounded-xl text-xs font-medium cursor-pointer"
                style={{ backgroundColor: tokens.buttonPrimaryBg, color: tokens.buttonPrimaryText }}
              >
                Set limit
              </button>
            </form>

            {state.budgets.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">
                Add a category limit above to track monthly spending budgets.
              </p>
            ) : (
              <div className="space-y-3">
              {state.budgets.map((b) => {
                const spent = monthTransactions
                  .filter((t) => t.type === 'expense' && t.category === b.category)
                  .reduce((s, t) => s + t.amount, 0);
                const pct = b.limit > 0 ? Math.min(100, Math.round((spent / b.limit) * 100)) : 0;
                return (
                  <div key={b.category} className="bg-white/70 rounded-xl p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <div className="flex items-center gap-2 font-medium text-slate-800">
                        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: b.color }} />
                        <span>{b.category}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-slate-600">
                        <span>{fmt(spent)} /</span>
                        <input
                          type="number"
                          min={0}
                          step={10}
                          value={b.limit}
                          onChange={(e) => updateBudgetLimit(b.category, Number(e.target.value) || 0)}
                          aria-label={`${b.category} monthly budget`}
                          className="w-20 rounded-lg border border-slate-200 bg-white px-2 py-1 text-right font-medium text-slate-900"
                        />
                      </div>
                    </div>
                    <div className="h-2 rounded-full bg-slate-200/80 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: spent > b.limit ? '#DC2626' : b.color,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
              </div>
            )}
          </section>

          <section
            className="lg:col-span-7 glass-card rounded-[22px] p-5 border"
            style={{ backgroundColor: tokens.lightCardBg, borderColor: tokens.lightCardBorder }}
          >
            <h2 className="font-display text-2xl font-medium text-slate-900 mb-3">
              Transactions ({monthTransactions.length})
            </h2>
            {monthTransactions.length === 0 ? (
              <p className="text-sm text-slate-500 py-10 text-center">No transactions in this month.</p>
            ) : (
              <div className="divide-y divide-slate-200/60 max-h-[460px] overflow-y-auto">
                {monthTransactions.map((t) => (
                  <div key={t.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                    <div className="min-w-0">
                      <div className="font-medium text-slate-800 truncate">{t.description}</div>
                      <div className="text-xs text-slate-500">
                        {t.date} · {t.category}
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0">
                      <span
                        className={`font-semibold tabular-nums ${
                          t.type === 'income' ? 'text-emerald-700' : 'text-slate-900'
                        }`}
                      >
                        {t.type === 'income' ? '+' : '-'}
                        {fmt(t.amount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => deleteTransaction(t.id)}
                        aria-label="Delete transaction"
                        className="p-1 rounded-lg text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {tab === 'year' && (
        <section
          className="glass-card rounded-[22px] p-5 sm:p-6 border space-y-5"
          style={{ backgroundColor: tokens.lightCardBg, borderColor: tokens.lightCardBorder }}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-2xl font-medium text-slate-900">
              {cursor.year} Annual Cash Flow
            </h2>
            <div className="flex gap-4 text-xs font-medium">
              <span className="inline-flex items-center gap-1.5 text-slate-700">
                <span className="w-3 h-3 rounded-sm bg-emerald-600" /> Income
              </span>
              <span className="inline-flex items-center gap-1.5 text-slate-700">
                <span className="w-3 h-3 rounded-sm bg-rose-500" /> Expenses
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <svg viewBox="0 0 680 220" className="w-full min-w-[500px] h-56">
              {(() => {
                const maxVal = Math.max(1000, ...yearSummary.flatMap((m) => [m.inc, m.exp]));
                return yearSummary.map((m, idx) => {
                  const xBase = 24 + idx * 54;
                  const incH = (m.inc / maxVal) * 160;
                  const expH = (m.exp / maxVal) * 160;
                  return (
                    <g key={m.label}>
                      <rect x={xBase} y={180 - incH} width="16" height={incH} rx="4" fill="#219E71" />
                      <rect x={xBase + 19} y={180 - expH} width="16" height={expH} rx="4" fill="#EA7D74" />
                      <text x={xBase + 17} y="202" textAnchor="middle" fontSize="11" fill="#475569">
                        {m.label}
                      </text>
                    </g>
                  );
                });
              })()}
            </svg>
          </div>
        </section>
      )}

      {tab === 'net_worth' && (
        <div className="space-y-4">
          {(() => {
            const assets = state.netWorthAccounts.filter((a) => a.kind === 'asset');
            const liabilities = state.netWorthAccounts.filter((a) => a.kind === 'liability');
            const totalAssets = assets.reduce((s, a) => s + a.balance, 0);
            const totalLiabilities = liabilities.reduce((s, a) => s + a.balance, 0);
            const netWorth = totalAssets - totalLiabilities;

            return (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div
                    className="glass-dark-card rounded-[22px] p-5 text-white border border-white/15"
                    style={{ background: tokens.darkCardGradient }}
                  >
                    <p className="text-xs text-white/70">Total Net Worth</p>
                    <p className="font-display text-3xl font-medium mt-1" style={{ color: tokens.accentGold }}>
                      {fmt(netWorth)}
                    </p>
                  </div>
                  <div
                    className="glass-card rounded-[22px] p-5 border"
                    style={{ backgroundColor: tokens.lightCardBg, borderColor: tokens.lightCardBorder }}
                  >
                    <p className="text-xs text-slate-500">Total Assets</p>
                    <p className="font-display text-3xl font-medium text-emerald-700 mt-1">{fmt(totalAssets)}</p>
                  </div>
                  <div
                    className="glass-card rounded-[22px] p-5 border"
                    style={{ backgroundColor: tokens.lightCardBg, borderColor: tokens.lightCardBorder }}
                  >
                    <p className="text-xs text-slate-500">Total Liabilities</p>
                    <p className="font-display text-3xl font-medium text-rose-600 mt-1">{fmt(totalLiabilities)}</p>
                  </div>
                </div>

                <section
                  className="glass-card rounded-[22px] p-5 border"
                  style={{ backgroundColor: tokens.lightCardBg, borderColor: tokens.lightCardBorder }}
                >
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="font-display text-2xl font-medium text-slate-900">Accounts</h2>
                    <button
                      type="button"
                      onClick={() => setNwModalOpen(true)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium cursor-pointer"
                      style={{ backgroundColor: tokens.buttonPrimaryBg, color: tokens.buttonPrimaryText }}
                    >
                      <Plus className="w-3.5 h-3.5" /> Add account
                    </button>
                  </div>

                  <div className="divide-y divide-slate-200/70">
                    {state.netWorthAccounts.map((acc) => (
                      <div key={acc.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                        <div>
                          <div className="font-medium text-slate-800">{acc.name}</div>
                          <div className="text-xs text-slate-500">
                            {acc.category} · {acc.kind === 'asset' ? 'Asset' : 'Liability'}
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <input
                            type="number"
                            value={acc.balance}
                            onChange={(e) => {
                              const val = Math.max(0, Number(e.target.value) || 0);
                              updateState((prev) => ({
                                ...prev,
                                netWorthAccounts: prev.netWorthAccounts.map((item) =>
                                  item.id === acc.id ? { ...item, balance: val } : item
                                ),
                              }));
                            }}
                            aria-label={`${acc.name} balance`}
                            className="w-28 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-right font-medium tabular-nums"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              updateState((prev) => ({
                                ...prev,
                                netWorthAccounts: prev.netWorthAccounts.filter((item) => item.id !== acc.id),
                              }));
                              markDeleted(acc.id);
                            }}
                            aria-label="Delete account"
                            className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              </>
            );
          })()}
        </div>
      )}

      {/* Add Transaction Modal */}
      <Modal
        open={txModalOpen}
        onClose={() => setTxModalOpen(false)}
        title={txType === 'income' ? 'Add income' : 'Add expense'}
      >
        <form onSubmit={submitTransaction} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Amount ({currency})</label>
              <input
                type="number"
                required
                min="0.01"
                step="0.01"
                autoFocus
                value={txAmount}
                onChange={(e) => setTxAmount(e.target.value)}
                placeholder="0.00"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Date</label>
              <input
                type="date"
                required
                value={txDate}
                onChange={(e) => setTxDate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Category</label>
            <select
              value={txCategory}
              onChange={(e) => setTxCategory(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
            >
              {(txType === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES).map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Description</label>
            <input
              type="text"
              value={txDesc}
              onChange={(e) => setTxDesc(e.target.value)}
              placeholder="Optional note"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
            />
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl text-sm font-medium cursor-pointer"
              style={{ backgroundColor: tokens.buttonPrimaryBg, color: tokens.buttonPrimaryText }}
            >
              Save {txType}
            </button>
          </div>
        </form>
      </Modal>

      {/* Net Worth Account Modal */}
      <Modal open={nwModalOpen} onClose={() => setNwModalOpen(false)} title="Add account">
        <form onSubmit={addNetWorthAccount} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Account name</label>
            <input
              type="text"
              required
              value={nwName}
              onChange={(e) => setNwName(e.target.value)}
              placeholder="e.g., Roth IRA"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Type</label>
              <select
                value={nwKind}
                onChange={(e) => setNwKind(e.target.value as 'asset' | 'liability')}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="asset">Asset</option>
                <option value="liability">Liability</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Balance ({currency})</label>
              <input
                type="number"
                required
                min="0"
                step="0.01"
                value={nwBalance}
                onChange={(e) => setNwBalance(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Category</label>
            <input
              type="text"
              value={nwCategory}
              onChange={(e) => setNwCategory(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="px-5 py-2 rounded-xl text-sm font-medium cursor-pointer"
              style={{ backgroundColor: tokens.buttonPrimaryBg, color: tokens.buttonPrimaryText }}
            >
              Add account
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
