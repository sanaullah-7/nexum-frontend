import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createEmployee,
  deleteEmployee,
  listEmployees,
  updateEmployee,
} from "../api";

const emptyForm = {
  name: "",
  contactNumber: "",
  email: "",
  cnic: "",
  joiningDate: "",
  position: "",
  workMode: "onsite",
  salary: "",
};

const numberFmt = new Intl.NumberFormat(undefined);

function formatNumber(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return "0";
  return numberFmt.format(n);
}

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

function getInitials(name) {
  const parts = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return "?";
  const first = parts[0]?.[0] || "";
  const last = parts.length > 1 ? parts[parts.length - 1]?.[0] || "" : "";
  return (first + last).toUpperCase();
}

export default function EmployeesPage({ token }) {
  const queryClient = useQueryClient();
  const [error, setError] = useState("");
  const [toasts, setToasts] = useState([]);

  const btnBase =
    "inline-flex select-none items-center justify-center whitespace-nowrap rounded-xl font-semibold transition-colors focus:outline-none focus:ring-4 disabled:cursor-not-allowed disabled:opacity-60";
  const btnPrimary = `${btnBase} bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-slate-100 shadow-sm ring-1 ring-white/10 hover:brightness-110 active:brightness-95 focus:ring-brand/25`;
  const btnSecondary = `${btnBase} border border-slate-200 bg-white text-slate-800 shadow-sm hover:bg-slate-50 active:bg-slate-100 focus:ring-brand/15`;
  const btnDanger = `${btnBase} border border-red-200 bg-red-50 text-red-700 shadow-sm hover:bg-red-100 active:bg-red-200/60 focus:ring-red-200`;

  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [deleteEmployeeTarget, setDeleteEmployeeTarget] = useState(null);

  function pushToast(type, message) {
    const id = `${Date.now()}_${Math.random().toString(16).slice(2)}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2600);
  }

  const canSave = useMemo(() => form.name.trim(), [form.name]);

  const employeesQuery = useQuery({
    queryKey: ["employees", token],
    enabled: Boolean(token),
    queryFn: () => listEmployees(token),
  });

  const employees = employeesQuery.data ?? [];
  const loading = employeesQuery.isLoading;
  const fetching = employeesQuery.isFetching;

  const createMutation = useMutation({
    mutationFn: (payload) => createEmployee(token, payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["employees", token] });
      pushToast("success", "Employee created");
    },
    onError: (err) => pushToast("error", err?.message || "Create failed"),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }) => updateEmployee(token, id, payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["employees", token] });
      pushToast("success", "Employee updated");
    },
    onError: (err) => pushToast("error", err?.message || "Update failed"),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => deleteEmployee(token, id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["employees", token] });
      pushToast("success", "Employee deleted");
    },
    onError: (err) => pushToast("error", err?.message || "Delete failed"),
  });

  const saving = createMutation.isPending || updateMutation.isPending;

  const stats = useMemo(() => {
    const totalEmployees = employees.length;
    const totalMonthlySalary = employees.reduce(
      (sum, e) => sum + (Number(e.salary) || 0),
      0,
    );
    const totalPaid = employees.reduce(
      (sum, e) => sum + (Number(e.totalPaid) || 0),
      0,
    );
    return { totalEmployees, totalMonthlySalary, totalPaid };
  }, [employees]);

  function startEdit(emp) {
    setEditingId(emp._id);
    setForm({
      name: emp.name || "",
      contactNumber: emp.contactNumber || "",
      email: emp.email || "",
      cnic: emp.cnic || "",
      joiningDate: emp.joiningDate ? String(emp.joiningDate).slice(0, 10) : "",
      position: emp.position || "",
      workMode: emp.workMode || "onsite",
      salary: emp.salary ?? "",
    });
  }

  function resetForm() {
    setEditingId(null);
    setForm(emptyForm);
  }

  function openCreate() {
    resetForm();
    setIsModalOpen(true);
  }

  function closeModal() {
    if (saving) return;
    setIsModalOpen(false);
    resetForm();
  }

  async function handleSave(e) {
    e.preventDefault();
    if (!canSave) return;

    setError("");
    try {
      const payload = {
        name: form.name.trim(),
        contactNumber: form.contactNumber.trim(),
        email: form.email.trim(),
        cnic: form.cnic.trim(),
        joiningDate: form.joiningDate || undefined,
        position: form.position.trim(),
        workMode: form.workMode,
        salary: toMoney(form.salary),
      };

      if (editingId) {
        await updateMutation.mutateAsync({ id: editingId, payload });
      } else {
        await createMutation.mutateAsync(payload);
      }

      setIsModalOpen(false);
      resetForm();
    } catch (err) {
      setError(err?.message || "Save failed");
    }
  }

  function openDeleteConfirm(emp) {
    setDeleteEmployeeTarget(emp);
  }

  function closeDeleteConfirm() {
    if (deleteMutation.isPending) return;
    setDeleteEmployeeTarget(null);
  }

  async function handleDelete(id) {
    setError("");
    try {
      await deleteMutation.mutateAsync(id);
      if (editingId === id) resetForm();
    } catch (err) {
      setError(err?.message || "Delete failed");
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
              Employees
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Manage employees and track salary payments (PKR).
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={openCreate}
              className={`${btnPrimary} px-4 py-2 text-sm`}
            >
              Add New Employee
            </button>
            <button
              onClick={() => employeesQuery.refetch()}
              className={`${btnSecondary} px-3 py-2 text-sm`}
            >
              {fetching ? "Refreshing…" : "Refresh"}
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white/80 px-4 py-3 shadow-sm transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-brand/30 hover:bg-white hover:shadow-md motion-reduce:transform-none motion-reduce:transition-none">
            <div className="flex items-center justify-between">
              <div className="text-xs font-semibold text-slate-500">Employees</div>
              <span className="h-2 w-2 rounded-full bg-brand ring-4 ring-brand/20" />
            </div>
            <div className="mt-1 text-lg font-semibold text-slate-900">
              {formatNumber(stats.totalEmployees)}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white/80 px-4 py-3 shadow-sm transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-brand/30 hover:bg-white hover:shadow-md motion-reduce:transform-none motion-reduce:transition-none">
            <div className="flex items-center justify-between">
              <div className="text-xs font-semibold text-slate-500">
                Monthly Salary (Total)
              </div>
              <span className="h-2 w-2 rounded-full bg-brand ring-4 ring-brand/20" />
            </div>
            <div className="mt-1 text-lg font-semibold text-slate-900">
              {formatPKR(stats.totalMonthlySalary)}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white/80 px-4 py-3 shadow-sm transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-brand/30 hover:bg-white hover:shadow-md motion-reduce:transform-none motion-reduce:transition-none">
            <div className="flex items-center justify-between">
              <div className="text-xs font-semibold text-slate-500">Total Paid</div>
              <span className="h-2 w-2 rounded-full bg-brand ring-4 ring-brand/20" />
            </div>
            <div className="mt-1 text-lg font-semibold text-slate-900">
              {formatPKR(stats.totalPaid)}
            </div>
          </div>
        </div>
      </div>

      {employeesQuery.isError && !error ? (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {employeesQuery.error?.message || "Failed to load employees"}
        </div>
      ) : null}

      {error ? (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      ) : null}

      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm ring-1 ring-slate-100/60 transition-shadow duration-200 ease-out hover:shadow-md motion-reduce:transition-none">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold">Employee List</h2>
              {fetching ? <span className="h-1.5 w-1.5 rounded-full bg-brand" /> : null}
            </div>
            <p className="mt-1 text-sm text-slate-600">
              {loading ? "Loading…" : `${employees.length} total`}
            </p>
          </div>

          <div className="hidden text-xs text-slate-500 sm:block">
            View details to see salary transactions.
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-600">
              <tr>
                <th className="px-5 py-3">Employee</th>
                <th className="px-5 py-3">Position</th>
                <th className="px-5 py-3">Mode</th>
                <th className="px-5 py-3">Salary</th>
                <th className="px-5 py-3">Paid</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {employees.map((e, idx) => (
                <tr
                  key={e._id}
                  className={[
                    idx % 2 === 0 ? "bg-white" : "bg-slate-50/30",
                    "hover:bg-brand/5",
                  ].join(" ")}
                >
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-brand/10 text-xs font-bold text-brand ring-1 ring-brand/15">
                        {getInitials(e.name)}
                      </div>
                      <div className="min-w-0">
                        <div className="truncate font-semibold text-slate-900">
                          {e.name}
                        </div>
                        <div className="mt-0.5 text-xs text-slate-600">
                          {e.email ? e.email : e.contactNumber ? e.contactNumber : ""}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4 text-slate-700">
                    {e.position ? e.position : <span className="text-slate-400">-</span>}
                  </td>
                  <td className="px-5 py-4">
                    <span className="inline-flex items-center rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold capitalize text-slate-700">
                      {e.workMode || "onsite"}
                    </span>
                  </td>
                  <td className="px-5 py-4 font-semibold tabular-nums text-slate-900">
                    {formatPKR(e.salary ?? 0)}
                  </td>
                  <td className="px-5 py-4 font-semibold tabular-nums text-slate-900">
                    {formatPKR(e.totalPaid ?? 0)}
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex items-center justify-end gap-2">
                      <Link
                        to={`/employees/${e._id}`}
                        className={`${btnSecondary} px-3 py-1.5 text-xs text-slate-900`}
                      >
                        View
                      </Link>
                      <button
                        onClick={() => {
                          startEdit(e);
                          setIsModalOpen(true);
                        }}
                        className={`${btnSecondary} px-3 py-1.5 text-xs text-slate-900`}
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => openDeleteConfirm(e)}
                        disabled={deleteMutation.isPending}
                        className={`${btnDanger} px-3 py-1.5 text-xs`}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {!loading && employees.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center">
                    <div className="mx-auto max-w-sm">
                      <div className="text-base font-semibold text-slate-900">
                        No employees yet
                      </div>
                      <div className="mt-1 text-sm text-slate-600">
                        Add your first employee to start tracking salaries.
                      </div>
                      <button
                        onClick={openCreate}
                        className={`${btnPrimary} mt-4 px-4 py-2 text-sm`}
                      >
                        Add New Employee
                      </button>
                    </div>
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-4 backdrop-blur-sm sm:items-center"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") closeModal();
          }}
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-2xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl">
            <div className="h-1.5 w-full bg-brand" />
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 p-5">
              <div>
                <div className="text-lg font-semibold text-slate-900">
                  {editingId ? "Edit Employee" : "Add New Employee"}
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  Fields marked * are required.
                </div>
              </div>
              <button
                type="button"
                onClick={closeModal}
                className={`${btnSecondary} px-3 py-2 text-xs`}
              >
                Close
              </button>
            </div>

            <form
              onSubmit={handleSave}
              className="bg-gradient-to-b from-white to-slate-50/70 p-5"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block text-sm font-medium text-slate-700 sm:col-span-2">
                  Name <span className="text-red-500">*</span>
                  <input
                    value={form.name}
                    onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-brand/70 focus:ring-4 focus:ring-brand/20"
                    placeholder="Employee name"
                  />
                </label>

                <label className="block text-sm font-medium text-slate-700">
                  Contact Number
                  <input
                    value={form.contactNumber}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, contactNumber: e.target.value }))
                    }
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-brand/70 focus:ring-4 focus:ring-brand/20"
                    placeholder="03xx..."
                  />
                </label>

                <label className="block text-sm font-medium text-slate-700">
                  Email
                  <input
                    value={form.email}
                    onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                    type="email"
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-brand/70 focus:ring-4 focus:ring-brand/20"
                    placeholder="name@example.com"
                  />
                </label>

                <label className="block text-sm font-medium text-slate-700">
                  CNIC
                  <input
                    value={form.cnic}
                    onChange={(e) => setForm((p) => ({ ...p, cnic: e.target.value }))}
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-brand/70 focus:ring-4 focus:ring-brand/20"
                    placeholder="xxxxx-xxxxxxx-x"
                  />
                </label>

                <label className="block text-sm font-medium text-slate-700">
                  Joining Date
                  <input
                    value={form.joiningDate}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, joiningDate: e.target.value }))
                    }
                    type="date"
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-brand/70 focus:ring-4 focus:ring-brand/20"
                  />
                </label>

                <label className="block text-sm font-medium text-slate-700">
                  Position
                  <input
                    value={form.position}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, position: e.target.value }))
                    }
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-brand/70 focus:ring-4 focus:ring-brand/20"
                    placeholder="e.g. Developer"
                  />
                </label>

                <label className="block text-sm font-medium text-slate-700">
                  Work Mode
                  <select
                    value={form.workMode}
                    onChange={(e) => setForm((p) => ({ ...p, workMode: e.target.value }))}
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
                    value={form.salary}
                    onChange={(e) => setForm((p) => ({ ...p, salary: e.target.value }))}
                    type="number"
                    min={0}
                    step="1"
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-brand/70 focus:ring-4 focus:ring-brand/20"
                    placeholder="0"
                  />
                </label>
              </div>

              <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeModal}
                  className={`${btnSecondary} px-4 py-2.5 text-sm`}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!canSave || saving}
                  className={`${btnPrimary} px-4 py-2.5 text-sm`}
                >
                  {saving ? "Saving…" : editingId ? "Update" : "Create"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {deleteEmployeeTarget ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-4 backdrop-blur-sm sm:items-center"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeDeleteConfirm();
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") closeDeleteConfirm();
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
                This will remove <span className="font-semibold">{deleteEmployeeTarget.name}</span>.
                This action can’t be undone.
              </div>
            </div>

            <div className="flex flex-col-reverse gap-2 p-5 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={closeDeleteConfirm}
                disabled={deleteMutation.isPending}
                className={`${btnSecondary} px-4 py-2 text-sm`}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (!deleteEmployeeTarget?._id) return;
                  await handleDelete(deleteEmployeeTarget._id);
                  closeDeleteConfirm();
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
