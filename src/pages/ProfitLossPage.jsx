import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createExpense,
  deleteExpense,
  getProfitLossSummary,
  listExpenses,
  upsertExpenseLimit,
} from "../api";

const moneyFmt = new Intl.NumberFormat(undefined, {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

function formatMoney(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return "0";
  return moneyFmt.format(n);
}

function toMoney(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, n);
}

function toMonthKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

function monthLabel(monthKey) {
  if (!/^\d{4}-\d{2}$/.test(String(monthKey || ""))) return String(monthKey || "");
  const [y, m] = String(monthKey).split("-").map(Number);
  const d = new Date(y, m - 1, 1);
  return d.toLocaleString(undefined, { month: "long", year: "numeric" });
}

function formatDate(value) {
  if (!value) return "-";
  const d = new Date(value);
  if (!Number.isFinite(d.getTime())) return "-";
  return d.toLocaleDateString();
}

function formatMonthYear(value) {
  if (!value) return "";
  const d = new Date(value);
  if (!Number.isFinite(d.getTime())) return "";
  return d.toLocaleString(undefined, { month: "long", year: "numeric" });
}

export default function ProfitLossPage({ token }) {
  const queryClient = useQueryClient();

  const btnBase =
    "inline-flex select-none items-center justify-center whitespace-nowrap rounded-xl font-semibold transition-colors focus:outline-none focus:ring-4 disabled:cursor-not-allowed disabled:opacity-60";
  const btnPrimary = `${btnBase} bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-slate-100 shadow-sm ring-1 ring-white/10 hover:brightness-110 active:brightness-95 focus:ring-brand/25`;
  const btnSecondary = `${btnBase} border border-slate-200 bg-white text-slate-800 shadow-sm hover:bg-slate-50 active:bg-slate-100 focus:ring-brand/15`;
  const btnDanger = `${btnBase} border border-red-200 bg-red-50 text-red-700 shadow-sm hover:bg-red-100 active:bg-red-200/60 focus:ring-red-200`;

  const [error, setError] = useState("");
  const [toasts, setToasts] = useState([]);

  const now = new Date();
  const [month, setMonth] = useState(toMonthKey(now));

  const [expenseForm, setExpenseForm] = useState({
    title: "",
    amount: "",
    date: new Date().toISOString().slice(0, 10),
    note: "",
  });

  const [limitDraft, setLimitDraft] = useState("");

  function pushToast(type, message) {
    const id = `${Date.now()}_${Math.random().toString(16).slice(2)}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2600);
  }

  const monthOptions = useMemo(() => {
    const base = new Date();
    base.setDate(1);
    const out = [];
    for (let i = 0; i < 24; i += 1) {
      const d = new Date(base.getFullYear(), base.getMonth() - i, 1);
      out.push(toMonthKey(d));
    }
    return out;
  }, []);

  const summaryQuery = useQuery({
    queryKey: ["profitLoss", token, month],
    enabled: Boolean(token) && Boolean(month),
    queryFn: () => getProfitLossSummary(token, { month }),
  });

  const expensesQuery = useQuery({
    queryKey: ["expenses", token, month],
    enabled: Boolean(token) && Boolean(month),
    queryFn: () => listExpenses(token, { month }),
  });

  const summary = summaryQuery.data;
  const expenses = expensesQuery.data ?? [];

  const createExpenseMutation = useMutation({
    mutationFn: (payload) => createExpense(token, payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["expenses", token, month] });
      await queryClient.invalidateQueries({ queryKey: ["profitLoss", token, month] });
      pushToast("success", "Expense added");
    },
    onError: (err) => pushToast("error", err?.message || "Failed to add expense"),
  });

  const deleteExpenseMutation = useMutation({
    mutationFn: (id) => deleteExpense(token, id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["expenses", token, month] });
      await queryClient.invalidateQueries({ queryKey: ["profitLoss", token, month] });
      pushToast("success", "Expense deleted");
    },
    onError: (err) => pushToast("error", err?.message || "Failed to delete"),
  });

  const limitMutation = useMutation({
    mutationFn: ({ monthKey, limit }) => upsertExpenseLimit(token, monthKey, limit),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["profitLoss", token, month] });
      pushToast("success", "Monthly limit saved");
    },
    onError: (err) => pushToast("error", err?.message || "Failed to save limit"),
  });

  const stats = useMemo(() => {
    const income = Number(summary?.income || 0);
    const totalExpenses = Number(summary?.expenses || 0);
    const net = Number(summary?.net || 0);
    const limit = Number(summary?.expenseLimit || 0);
    const remaining = Number(summary?.remainingLimit || 0);
    return { income, totalExpenses, net, limit, remaining };
  }, [summary]);

  const canAddExpense =
    expenseForm.title.trim() && String(expenseForm.amount).trim();

  async function onAddExpense(e) {
    e.preventDefault();
    if (!canAddExpense) return;

    setError("");
    try {
      const payload = {
        title: expenseForm.title.trim(),
        amount: toMoney(expenseForm.amount),
        date: expenseForm.date || undefined,
        note: expenseForm.note.trim() || undefined,
      };
      await createExpenseMutation.mutateAsync(payload);
      setExpenseForm((p) => ({
        ...p,
        title: "",
        amount: "",
        note: "",
      }));
    } catch (err) {
      setError(err?.message || "Failed to add expense");
    }
  }

  async function onSaveLimit() {
    setError("");
    try {
      const limit = toMoney(limitDraft);
      await limitMutation.mutateAsync({ monthKey: month, limit });
      setLimitDraft("");
    } catch (err) {
      setError(err?.message || "Failed to save limit");
    }
  }

  return (
    <div className="space-y-6">
      {toasts.length ? (
        <div className="pointer-events-none fixed right-4 top-4 z-[60] flex w-[92vw] max-w-sm flex-col gap-2 sm:w-auto">
          {toasts.map((t) => (
            <div
              key={t.id}
              role="status"
              className={[
                "pointer-events-none rounded-2xl border px-4 py-3 text-sm shadow-lg backdrop-blur",
                t.type === "success"
                  ? "border-emerald-200 bg-emerald-50/95 text-emerald-900"
                  : "border-red-200 bg-red-50/95 text-red-900",
              ].join(" ")}
            >
              <div className="flex items-start gap-3">
                <span
                  className={[
                    "mt-1 h-2.5 w-2.5 shrink-0 rounded-full",
                    t.type === "success" ? "bg-emerald-500" : "bg-red-500",
                  ].join(" ")}
                />
                <div className="font-semibold leading-5">{t.message}</div>
              </div>
            </div>
          ))}
        </div>
      ) : null}

      <div className="rounded-3xl border border-slate-200 bg-gradient-to-br from-white via-white to-brand/10 p-5 shadow-sm ring-1 ring-brand/10 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              Profit &amp; Loss
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Track how much income came in this month and how much was used.
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <label className="text-sm font-semibold text-slate-700">
              Month
              <select
                value={month}
                onChange={(e) => {
                  const nextMonth = e.target.value;
                  setMonth(nextMonth);
                  setExpenseForm((p) => ({
                    ...p,
                    date: `${nextMonth}-01`,
                  }));
                }}
                className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-900 outline-none transition focus:border-brand/70 focus:ring-4 focus:ring-brand/20 sm:w-64"
              >
                {monthOptions.map((mk) => (
                  <option key={mk} value={mk}>
                    {monthLabel(mk)}
                  </option>
                ))}
              </select>
            </label>
            <button
              onClick={() => {
                summaryQuery.refetch();
                expensesQuery.refetch();
              }}
              className={`${btnSecondary} mt-6 px-4 py-2 text-sm sm:mt-0`}
            >
              Refresh
            </button>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white/80 px-4 py-3 shadow-sm">
            <div className="text-xs font-semibold text-slate-500">Income</div>
            <div className="mt-1 text-lg font-semibold text-slate-900">
              ${formatMoney(stats.income)}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white/80 px-4 py-3 shadow-sm">
            <div className="text-xs font-semibold text-slate-500">Used (Expenses)</div>
            <div className="mt-1 text-lg font-semibold text-slate-900">
              ${formatMoney(stats.totalExpenses)}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white/80 px-4 py-3 shadow-sm">
            <div className="text-xs font-semibold text-slate-500">Net</div>
            <div className="mt-1 text-lg font-semibold text-slate-900">
              ${formatMoney(stats.net)}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white/80 px-4 py-3 shadow-sm">
            <div className="text-xs font-semibold text-slate-500">Monthly Limit</div>
            <div className="mt-1 text-lg font-semibold text-slate-900">
              ${formatMoney(stats.limit)}
            </div>
          </div>
        </div>

        <div className="mt-4 rounded-2xl border border-slate-200 bg-white/70 px-4 py-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="text-sm font-semibold text-slate-900">
                Remaining limit: ${formatMoney(stats.remaining)}
              </div>
              <div className="mt-0.5 text-xs text-slate-600">
                Set a monthly expense limit for this month.
              </div>
            </div>
            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
              <input
                value={limitDraft}
                onChange={(e) => setLimitDraft(e.target.value)}
                type="number"
                min={0}
                step="1"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-900 outline-none transition focus:border-brand/70 focus:ring-4 focus:ring-brand/20 sm:w-40"
                placeholder="Enter limit"
              />
              <button
                onClick={onSaveLimit}
                disabled={limitMutation.isPending || !String(limitDraft).trim()}
                className={`${btnPrimary} px-4 py-2 text-sm`}
              >
                {limitMutation.isPending ? "Saving…" : "Save"}
              </button>
            </div>
          </div>
        </div>
      </div>

      {summaryQuery.isError ? (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {summaryQuery.error?.message || "Failed to load summary"}
        </div>
      ) : null}

      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm ring-1 ring-slate-100/60 sm:p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold">Add Expense</h2>
              <p className="mt-1 text-sm text-slate-600">
                Record how much you used in {monthLabel(month)}.
              </p>
            </div>
          </div>

          <form onSubmit={onAddExpense} className="mt-4 space-y-3">
            <label className="block text-sm font-semibold text-slate-700">
              Title
              <input
                value={expenseForm.title}
                onChange={(e) =>
                  setExpenseForm((p) => ({ ...p, title: e.target.value }))
                }
                className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-brand/70 focus:ring-4 focus:ring-brand/20"
                placeholder="e.g. Tools / Ads"
              />
            </label>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block text-sm font-semibold text-slate-700">
                Amount ($)
                <input
                  value={expenseForm.amount}
                  onChange={(e) =>
                    setExpenseForm((p) => ({ ...p, amount: e.target.value }))
                  }
                  type="number"
                  min={0}
                  step="1"
                  className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-brand/70 focus:ring-4 focus:ring-brand/20"
                  placeholder="0"
                />
              </label>

              <label className="block text-sm font-semibold text-slate-700">
                Date
                <input
                  value={expenseForm.date}
                  onChange={(e) =>
                    setExpenseForm((p) => ({ ...p, date: e.target.value }))
                  }
                  type="date"
                  className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-brand/70 focus:ring-4 focus:ring-brand/20"
                />
              </label>
            </div>

            <label className="block text-sm font-semibold text-slate-700">
              Note
              <input
                value={expenseForm.note}
                onChange={(e) =>
                  setExpenseForm((p) => ({ ...p, note: e.target.value }))
                }
                className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-brand/70 focus:ring-4 focus:ring-brand/20"
                placeholder="Optional"
              />
            </label>

            <button
              type="submit"
              disabled={!canAddExpense || createExpenseMutation.isPending}
              className={`${btnPrimary} w-full px-4 py-2.5 text-sm sm:w-auto`}
            >
              {createExpenseMutation.isPending ? "Adding…" : "Add Expense"}
            </button>
          </form>
        </div>

        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm ring-1 ring-slate-100/60 transition-shadow duration-200 ease-out hover:shadow-md motion-reduce:transition-none">
          <div className="border-b border-slate-200 p-5 sm:p-6">
            <h2 className="text-base font-semibold">Expenses</h2>
            <p className="mt-1 text-sm text-slate-600">
              {expensesQuery.isLoading
                ? "Loading…"
                : `${expenses.length} expense records`}
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-600">
                <tr>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Title</th>
                  <th className="px-5 py-3 text-right">Amount</th>
                  <th className="px-5 py-3">Note</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {expenses.map((ex, idx) => (
                  <tr
                    key={ex._id}
                    className={[
                      idx % 2 === 0 ? "bg-white" : "bg-slate-50/30",
                      "hover:bg-brand/5",
                    ].join(" ")}
                  >
                    <td className="px-5 py-4 font-semibold text-slate-900">
                      <div className="flex flex-col">
                        <span>{formatDate(ex.date)}</span>
                        {formatMonthYear(ex.date) ? (
                          <span className="mt-0.5 text-xs font-semibold text-slate-500">
                            {formatMonthYear(ex.date)}
                          </span>
                        ) : null}
                      </div>
                    </td>
                    <td className="px-5 py-4 font-semibold text-slate-900">
                      {ex.title}
                    </td>
                    <td className="px-5 py-4 text-right font-semibold tabular-nums text-slate-900">
                      ${formatMoney(ex.amount ?? 0)}
                    </td>
                    <td className="px-5 py-4 text-slate-700">
                      {ex.note ? ex.note : <span className="text-slate-400">-</span>}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <button
                        type="button"
                        onClick={async () => {
                          const ok = window.confirm("Delete this expense?");
                          if (!ok) return;
                          setError("");
                          try {
                            await deleteExpenseMutation.mutateAsync(ex._id);
                          } catch (err) {
                            setError(err?.message || "Delete failed");
                          }
                        }}
                        disabled={deleteExpenseMutation.isPending}
                        className={`${btnDanger} px-3 py-1.5 text-xs`}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}

                {!expensesQuery.isLoading && expenses.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-10 text-center">
                      <div className="text-base font-semibold text-slate-900">
                        No expenses yet
                      </div>
                      <div className="mt-1 text-sm text-slate-600">
                        Add an expense record to track money used.
                      </div>
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {expensesQuery.isError ? (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {expensesQuery.error?.message || "Failed to load expenses"}
        </div>
      ) : null}
    </div>
  );
}
