import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createEmployeeSalaryTransaction,
  deleteEmployee,
  getEmployee,
  listSalaryTransactions,
  updateEmployee,
} from "../api";

const numberFmt = new Intl.NumberFormat(undefined);

function formatPKR(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return "PKR 0";
  return `PKR ${numberFmt.format(n)}`;
}

function toMoney(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, n);
}

function safeDateString(value) {
  if (!value) return "";
  try {
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return "";
    return d.toISOString().slice(0, 10);
  } catch {
    return "";
  }
}

function prettyDate(value) {
  if (!value) return "-";
  try {
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return "-";
    return d.toLocaleDateString();
  } catch {
    return "-";
  }
}

function formatMonthYear(value) {
  if (!value) return "";
  try {
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleString(undefined, { month: "long", year: "numeric" });
  } catch {
    return "";
  }
}

export default function EmployeeDetailPage({ token }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [error, setError] = useState("");
  const [toasts, setToasts] = useState([]);

  const btnBase =
    "inline-flex select-none items-center justify-center whitespace-nowrap rounded-xl font-semibold transition-colors focus:outline-none focus:ring-4 disabled:cursor-not-allowed disabled:opacity-60";
  const btnPrimary = `${btnBase} bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-slate-100 shadow-sm ring-1 ring-white/10 hover:brightness-110 active:brightness-95 focus:ring-brand/25`;
  const btnSecondary = `${btnBase} border border-slate-200 bg-white text-slate-800 shadow-sm hover:bg-slate-50 active:bg-slate-100 focus:ring-brand/15`;
  const btnDanger = `${btnBase} border border-red-200 bg-red-50 text-red-700 shadow-sm hover:bg-red-100 active:bg-red-200/60 focus:ring-red-200`;

  function pushToast(type, message) {
    const toastId = `${Date.now()}_${Math.random().toString(16).slice(2)}`;
    setToasts((prev) => [...prev, { id: toastId, type, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== toastId));
    }, 2600);
  }

  const employeeQuery = useQuery({
    queryKey: ["employee", token, id],
    enabled: Boolean(token && id),
    queryFn: () => getEmployee(token, id),
  });

  const salaryTxQuery = useQuery({
    queryKey: ["salaryTransactions", token, id],
    enabled: Boolean(token && id),
    queryFn: () => listSalaryTransactions(token, { employeeId: id }),
  });

  const employee = employeeQuery.data;
  const salaryTransactions = salaryTxQuery.data ?? [];

  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState({
    name: "",
    contactNumber: "",
    email: "",
    cnic: "",
    joiningDate: "",
    position: "",
    workMode: "onsite",
    salary: "",
  });

  const [salaryModalOpen, setSalaryModalOpen] = useState(false);
  const [salaryForm, setSalaryForm] = useState({ amount: "", date: "", note: "" });
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  const updateMutation = useMutation({
    mutationFn: (payload) => updateEmployee(token, id, payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["employee", token, id] });
      await queryClient.invalidateQueries({ queryKey: ["employees", token] });
      pushToast("success", "Employee updated");
    },
    onError: (err) => pushToast("error", err?.message || "Update failed"),
  });

  const createSalaryMutation = useMutation({
    mutationFn: (payload) => createEmployeeSalaryTransaction(token, id, payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["salaryTransactions", token, id] });
      await queryClient.invalidateQueries({ queryKey: ["employee", token, id] });
      await queryClient.invalidateQueries({ queryKey: ["employees", token] });
      pushToast("success", "Salary payment added");
    },
    onError: (err) => pushToast("error", err?.message || "Payment failed"),
  });

  const deleteMutation = useMutation({
    mutationFn: () => deleteEmployee(token, id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["employees", token] });
      pushToast("success", "Employee deleted");
      navigate("/employees");
    },
    onError: (err) => pushToast("error", err?.message || "Delete failed"),
  });

  const totalPaid = useMemo(() => {
    return salaryTransactions.reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
  }, [salaryTransactions]);

  function openEdit() {
    if (!employee) return;
    setEditForm({
      name: employee.name || "",
      contactNumber: employee.contactNumber || "",
      email: employee.email || "",
      cnic: employee.cnic || "",
      joiningDate: employee.joiningDate ? safeDateString(employee.joiningDate) : "",
      position: employee.position || "",
      workMode: employee.workMode || "onsite",
      salary: employee.salary ?? "",
    });
    setEditOpen(true);
  }

  async function submitEdit(e) {
    e.preventDefault();
    if (!editForm.name.trim()) return;

    setError("");
    try {
      const payload = {
        name: editForm.name.trim(),
        contactNumber: editForm.contactNumber.trim(),
        email: editForm.email.trim(),
        cnic: editForm.cnic.trim(),
        joiningDate: editForm.joiningDate || undefined,
        position: editForm.position.trim(),
        workMode: editForm.workMode,
        salary: toMoney(editForm.salary),
      };
      await updateMutation.mutateAsync(payload);
      setEditOpen(false);
    } catch (err) {
      setError(err?.message || "Update failed");
    }
  }

  function openSalary() {
    setSalaryForm({ amount: "", date: safeDateString(new Date()), note: "" });
    setSalaryModalOpen(true);
  }

  async function submitSalary(e) {
    e.preventDefault();
    if (!salaryForm.amount) return;

    setError("");
    try {
      const payload = {
        amount: toMoney(salaryForm.amount),
        date: salaryForm.date || undefined,
        note: salaryForm.note.trim(),
      };
      await createSalaryMutation.mutateAsync(payload);
      setSalaryModalOpen(false);
    } catch (err) {
      setError(err?.message || "Payment failed");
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

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Link to="/employees" className="text-sm font-semibold text-brand hover:underline">
            Employees
          </Link>
          <span className="text-sm text-slate-400">/</span>
          <span className="text-sm font-semibold text-slate-700">Details</span>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={openEdit} className={`${btnSecondary} px-3 py-2 text-sm`}>
            Edit
          </button>
          <button
            onClick={() => setDeleteConfirmOpen(true)}
            className={`${btnDanger} px-3 py-2 text-sm`}
          >
            Delete
          </button>
        </div>
      </div>

      {employeeQuery.isLoading ? (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 text-sm text-slate-600 shadow-sm">
          Loading employee…
        </div>
      ) : employeeQuery.isError ? (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {employeeQuery.error?.message || "Failed to load employee"}
        </div>
      ) : null}

      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      ) : null}

      {employee ? (
        <div className="rounded-3xl border border-slate-200 bg-gradient-to-br from-white via-white to-brand/10 p-5 shadow-sm ring-1 ring-brand/10 sm:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
                {employee.name}
              </h1>
              <div className="mt-2 flex flex-wrap gap-2">
                {employee.position ? (
                  <span className="inline-flex items-center rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700">
                    {employee.position}
                  </span>
                ) : null}
                <span className="inline-flex items-center rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold capitalize text-slate-700">
                  {employee.workMode || "onsite"}
                </span>
                {employee.joiningDate ? (
                  <span className="inline-flex items-center rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700">
                    Joined {prettyDate(employee.joiningDate)}
                  </span>
                ) : null}
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border border-slate-200 bg-white/80 px-4 py-3 shadow-sm">
                  <div className="text-xs font-semibold text-slate-500">Salary</div>
                  <div className="mt-1 text-lg font-semibold text-slate-900">
                    {formatPKR(employee.salary ?? 0)}
                  </div>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white/80 px-4 py-3 shadow-sm">
                  <div className="text-xs font-semibold text-slate-500">Total Paid</div>
                  <div className="mt-1 text-lg font-semibold text-slate-900">
                    {formatPKR(employee.totalPaid ?? totalPaid)}
                  </div>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-2 text-sm text-slate-700 sm:grid-cols-2">
                <div className="rounded-2xl border border-slate-200 bg-white/70 px-4 py-3">
                  <div className="text-xs font-semibold text-slate-500">Contact</div>
                  <div className="mt-1 font-semibold text-slate-900">
                    {employee.contactNumber || "-"}
                  </div>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white/70 px-4 py-3">
                  <div className="text-xs font-semibold text-slate-500">Email</div>
                  <div className="mt-1 font-semibold text-slate-900">
                    {employee.email || "-"}
                  </div>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white/70 px-4 py-3">
                  <div className="text-xs font-semibold text-slate-500">CNIC</div>
                  <div className="mt-1 font-semibold text-slate-900">
                    {employee.cnic || "-"}
                  </div>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white/70 px-4 py-3">
                  <div className="text-xs font-semibold text-slate-500">Employee ID</div>
                  <div className="mt-1 font-semibold text-slate-900">{employee._id}</div>
                </div>
              </div>
            </div>

            <div className="mt-1 flex shrink-0 flex-col gap-2 sm:mt-0 sm:items-end">
              <button
                onClick={openSalary}
                className={`${btnPrimary} px-4 py-2 text-sm`}
              >
                Add Salary Payment
              </button>
              <button
                onClick={() => {
                  salaryTxQuery.refetch();
                  employeeQuery.refetch();
                }}
                className={`${btnSecondary} px-4 py-2 text-sm`}
              >
                Refresh
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm ring-1 ring-slate-100/60 transition-shadow duration-200 ease-out hover:shadow-md motion-reduce:transition-none">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold">Salary Transactions</h2>
            <p className="mt-1 text-sm text-slate-600">
              {salaryTxQuery.isLoading
                ? "Loading…"
                : `${salaryTransactions.length} transactions`}
            </p>
          </div>
          <div className="text-xs text-slate-500">
            Amounts are tracked in PKR.
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-600">
              <tr>
                <th className="px-5 py-3">Date</th>
                <th className="px-5 py-3">Amount</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {salaryTransactions.map((t, idx) => (
                <tr
                  key={t._id}
                  className={[
                    idx % 2 === 0 ? "bg-white" : "bg-slate-50/30",
                    "hover:bg-brand/5",
                  ].join(" ")}
                >
                  <td className="px-5 py-4 font-semibold text-slate-900">
                    <div className="flex flex-col">
                      <span>{prettyDate(t.date)}</span>
                      {formatMonthYear(t.date) ? (
                        <span className="mt-0.5 text-xs font-semibold text-slate-500">
                          {formatMonthYear(t.date)}
                        </span>
                      ) : null}
                    </div>
                  </td>
                  <td className="px-5 py-4 font-semibold tabular-nums text-slate-900">
                    {formatPKR(t.amount ?? 0)}
                  </td>
                  <td className="px-5 py-4">
                    <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                      Paid
                    </span>
                  </td>
                  <td className="px-5 py-4 text-slate-700">
                    {t.note ? t.note : <span className="text-slate-400">-</span>}
                  </td>
                </tr>
              ))}

              {!salaryTxQuery.isLoading && salaryTransactions.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-5 py-10 text-center">
                    <div className="mx-auto max-w-sm">
                      <div className="text-base font-semibold text-slate-900">
                        No salary transactions yet
                      </div>
                      <div className="mt-1 text-sm text-slate-600">
                        Add the first salary payment for this employee.
                      </div>
                      <button
                        onClick={openSalary}
                        className={`${btnPrimary} mt-4 px-4 py-2 text-sm`}
                      >
                        Add Salary Payment
                      </button>
                    </div>
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>

      {editOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-4 backdrop-blur-sm sm:items-center"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setEditOpen(false);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") setEditOpen(false);
          }}
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-2xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl">
            <div className="h-1.5 w-full bg-brand" />
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 p-5">
              <div>
                <div className="text-lg font-semibold text-slate-900">Edit Employee</div>
                <div className="mt-1 text-xs text-slate-500">
                  Update employee information.
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                className={`${btnSecondary} px-3 py-2 text-xs`}
              >
                Close
              </button>
            </div>

            <form
              onSubmit={submitEdit}
              className="bg-gradient-to-b from-white to-slate-50/70 p-5"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block text-sm font-medium text-slate-700 sm:col-span-2">
                  Name
                  <input
                    value={editForm.name}
                    onChange={(e) => setEditForm((p) => ({ ...p, name: e.target.value }))}
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-brand/70 focus:ring-4 focus:ring-brand/20"
                  />
                </label>

                <label className="block text-sm font-medium text-slate-700">
                  Contact Number
                  <input
                    value={editForm.contactNumber}
                    onChange={(e) =>
                      setEditForm((p) => ({ ...p, contactNumber: e.target.value }))
                    }
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-brand/70 focus:ring-4 focus:ring-brand/20"
                  />
                </label>

                <label className="block text-sm font-medium text-slate-700">
                  Email
                  <input
                    value={editForm.email}
                    onChange={(e) => setEditForm((p) => ({ ...p, email: e.target.value }))}
                    type="email"
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-brand/70 focus:ring-4 focus:ring-brand/20"
                  />
                </label>

                <label className="block text-sm font-medium text-slate-700">
                  CNIC
                  <input
                    value={editForm.cnic}
                    onChange={(e) => setEditForm((p) => ({ ...p, cnic: e.target.value }))}
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-brand/70 focus:ring-4 focus:ring-brand/20"
                  />
                </label>

                <label className="block text-sm font-medium text-slate-700">
                  Joining Date
                  <input
                    value={editForm.joiningDate}
                    onChange={(e) => setEditForm((p) => ({ ...p, joiningDate: e.target.value }))}
                    type="date"
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-brand/70 focus:ring-4 focus:ring-brand/20"
                  />
                </label>

                <label className="block text-sm font-medium text-slate-700">
                  Position
                  <input
                    value={editForm.position}
                    onChange={(e) => setEditForm((p) => ({ ...p, position: e.target.value }))}
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-brand/70 focus:ring-4 focus:ring-brand/20"
                  />
                </label>

                <label className="block text-sm font-medium text-slate-700">
                  Work Mode
                  <select
                    value={editForm.workMode}
                    onChange={(e) => setEditForm((p) => ({ ...p, workMode: e.target.value }))}
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-brand/70 focus:ring-4 focus:ring-brand/20"
                  >
                    <option value="remote">Remote</option>
                    <option value="onsite">Onsite</option>
                    <option value="hybrid">Hybrid</option>
                  </select>
                </label>

                <label className="block text-sm font-medium text-slate-700">
                  Salary (PKR)
                  <input
                    value={editForm.salary}
                    onChange={(e) => setEditForm((p) => ({ ...p, salary: e.target.value }))}
                    type="number"
                    min={0}
                    step="1"
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-brand/70 focus:ring-4 focus:ring-brand/20"
                  />
                </label>
              </div>

              <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setEditOpen(false)}
                  className={`${btnSecondary} px-4 py-2.5 text-sm`}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updateMutation.isPending}
                  className={`${btnPrimary} px-4 py-2.5 text-sm`}
                >
                  {updateMutation.isPending ? "Saving…" : "Update"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {salaryModalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-4 backdrop-blur-sm sm:items-center"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setSalaryModalOpen(false);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") setSalaryModalOpen(false);
          }}
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl">
            <div className="h-1.5 w-full bg-brand" />
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 p-5">
              <div>
                <div className="text-lg font-semibold text-slate-900">
                  Add Salary Payment
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  Salary payments are stored in PKR.
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSalaryModalOpen(false)}
                className={`${btnSecondary} px-3 py-2 text-xs`}
              >
                Close
              </button>
            </div>

            <form
              onSubmit={submitSalary}
              className="bg-gradient-to-b from-white to-slate-50/70 p-5"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block text-sm font-medium text-slate-700">
                  Amount (PKR)
                  <input
                    value={salaryForm.amount}
                    onChange={(e) =>
                      setSalaryForm((p) => ({ ...p, amount: e.target.value }))
                    }
                    type="number"
                    min={0}
                    step="1"
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-brand/70 focus:ring-4 focus:ring-brand/20"
                    placeholder="0"
                  />
                </label>

                <label className="block text-sm font-medium text-slate-700">
                  Date
                  <input
                    value={salaryForm.date}
                    onChange={(e) => setSalaryForm((p) => ({ ...p, date: e.target.value }))}
                    type="date"
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-brand/70 focus:ring-4 focus:ring-brand/20"
                  />
                </label>

                <label className="block text-sm font-medium text-slate-700 sm:col-span-2">
                  Note
                  <input
                    value={salaryForm.note}
                    onChange={(e) => setSalaryForm((p) => ({ ...p, note: e.target.value }))}
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-brand/70 focus:ring-4 focus:ring-brand/20"
                    placeholder="Optional"
                  />
                </label>
              </div>

              <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setSalaryModalOpen(false)}
                  className={`${btnSecondary} px-4 py-2.5 text-sm`}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createSalaryMutation.isPending || !salaryForm.amount}
                  className={`${btnPrimary} px-4 py-2.5 text-sm`}
                >
                  {createSalaryMutation.isPending ? "Saving…" : "Add"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {deleteConfirmOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-4 backdrop-blur-sm sm:items-center"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setDeleteConfirmOpen(false);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") setDeleteConfirmOpen(false);
          }}
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl">
            <div className="h-1.5 w-full bg-red-500" />
            <div className="border-b border-slate-200 p-5">
              <div className="text-lg font-semibold text-slate-900">
                Delete employee?
              </div>
              <div className="mt-1 text-sm text-slate-600">
                This will delete <span className="font-semibold">{employee?.name}</span> and
                all salary transactions. This action can’t be undone.
              </div>
            </div>

            <div className="flex flex-col-reverse gap-2 p-5 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setDeleteConfirmOpen(false)}
                disabled={deleteMutation.isPending}
                className={`${btnSecondary} px-4 py-2 text-sm`}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  setError("");
                  try {
                    await deleteMutation.mutateAsync();
                  } catch (err) {
                    setError(err?.message || "Delete failed");
                  }
                }}
                disabled={deleteMutation.isPending}
                className={`${btnDanger} px-4 py-2 text-sm font-bold`}
              >
                {deleteMutation.isPending ? "Deleting…" : "Yes, delete"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
