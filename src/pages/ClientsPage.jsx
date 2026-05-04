import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { createClient, deleteClient, listClients, updateClient } from "../api";

const emptyForm = {
  name: "",
  country: "",
  totalProjects: 0,
  completedProjects: 0,
  runningProjects: 0,
  contactEmail: "",
  contactPhone: "",
};

const numberFmt = new Intl.NumberFormat(undefined);
const moneyFmt = new Intl.NumberFormat(undefined, {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

function formatNumber(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return "0";
  return numberFmt.format(n);
}

function formatMoney(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return "0";
  return moneyFmt.format(n);
}

function toInt(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.trunc(n));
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

export default function ClientsPage({ token }) {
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
  const [deleteClient, setDeleteClient] = useState(null);

  function pushToast(type, message) {
    const id = `${Date.now()}_${Math.random().toString(16).slice(2)}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2600);
  }

  const canSave = useMemo(() => form.name.trim(), [form.name]);

  const clientsQuery = useQuery({
    queryKey: ["clients", token],
    enabled: Boolean(token),
    queryFn: () => listClients(token),
  });

  const clients = clientsQuery.data ?? [];
  const loading = clientsQuery.isLoading;
  const fetching = clientsQuery.isFetching;

  const createMutation = useMutation({
    mutationFn: (payload) => createClient(token, payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["clients", token] });
      pushToast("success", "Client created");
    },
    onError: (err) => {
      pushToast("error", err?.message || "Create failed");
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }) => updateClient(token, id, payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["clients", token] });
      pushToast("success", "Client updated");
    },
    onError: (err) => {
      pushToast("error", err?.message || "Update failed");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => deleteClient(token, id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["clients", token] });
      pushToast("success", "Client deleted");
    },
    onError: (err) => {
      pushToast("error", err?.message || "Delete failed");
    },
  });

  const saving = createMutation.isPending || updateMutation.isPending;

  const stats = useMemo(() => {
    const totalClients = clients.length;
    const totalProjects = clients.reduce(
      (sum, c) => sum + (Number(c.totalProjects) || 0),
      0,
    );
    const totalPayment = clients.reduce(
      (sum, c) => sum + (Number(c.totalPayment) || 0),
      0,
    );
    const clearedAmount = clients.reduce(
      (sum, c) => sum + (Number(c.clearedAmount) || 0),
      0,
    );
    return { totalClients, totalProjects, totalPayment, clearedAmount };
  }, [clients]);

  async function load() {
    setError("");
    try {
      await clientsQuery.refetch();
    } catch (err) {
      setError(err?.message || "Failed to load clients");
      pushToast("error", err?.message || "Failed to load clients");
    }
  }

  function startEdit(client) {
    setEditingId(client._id);
    setForm({
      name: client.name || "",
      country: client.country || "",
      totalProjects: client.totalProjects ?? 0,
      completedProjects: client.completedProjects ?? 0,
      runningProjects: client.runningProjects ?? 0,
      contactEmail: client.contactEmail || "",
      contactPhone: client.contactPhone || "",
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
        ...form,
        name: form.name.trim(),
        country: form.country.trim(),
        totalProjects: toInt(form.totalProjects),
        completedProjects: toInt(form.completedProjects),
        runningProjects: toInt(form.runningProjects),
        contactEmail: form.contactEmail.trim(),
        contactPhone: form.contactPhone.trim(),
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

  async function handleDelete(id) {
    setError("");
    try {
      await deleteMutation.mutateAsync(id);
      if (editingId === id) resetForm();
    } catch (err) {
      setError(err?.message || "Delete failed");
    }
  }

  function openDeleteConfirm(client) {
    setDeleteClient(client);
  }

  function closeDeleteConfirm() {
    if (deleteMutation.isPending) return;
    setDeleteClient(null);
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
              Client Management
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Track your software company clients and project/payment status.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={openCreate}
              className={`${btnPrimary} px-4 py-2 text-sm`}
            >
              Add New Client
            </button>
            <button
              onClick={load}
              className={`${btnSecondary} px-3 py-2 text-sm`}
            >
              {fetching ? "Refreshing…" : "Refresh"}
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white/80 px-4 py-3 shadow-sm transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-brand/30 hover:bg-white hover:shadow-md motion-reduce:transform-none motion-reduce:transition-none">
            <div className="flex items-center justify-between">
              <div className="text-xs font-semibold text-slate-500">
                Total Clients
              </div>
              <span className="h-2 w-2 rounded-full bg-brand ring-4 ring-brand/20" />
            </div>
            <div className="mt-1 text-lg font-semibold text-slate-900">
              {formatNumber(stats.totalClients)}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white/80 px-4 py-3 shadow-sm transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-brand/30 hover:bg-white hover:shadow-md motion-reduce:transform-none motion-reduce:transition-none">
            <div className="flex items-center justify-between">
              <div className="text-xs font-semibold text-slate-500">
                Total Projects
              </div>
              <span className="h-2 w-2 rounded-full bg-brand ring-4 ring-brand/20" />
            </div>
            <div className="mt-1 text-lg font-semibold text-slate-900">
              {formatNumber(stats.totalProjects)}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white/80 px-4 py-3 shadow-sm transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-brand/30 hover:bg-white hover:shadow-md motion-reduce:transform-none motion-reduce:transition-none">
            <div className="flex items-center justify-between">
              <div className="text-xs font-semibold text-slate-500">
                Total Payment
              </div>
              <span className="h-2 w-2 rounded-full bg-brand ring-4 ring-brand/20" />
            </div>
            <div className="mt-1 text-lg font-semibold text-slate-900">
              ${formatMoney(stats.totalPayment)}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white/80 px-4 py-3 shadow-sm transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-brand/30 hover:bg-white hover:shadow-md motion-reduce:transform-none motion-reduce:transition-none">
            <div className="flex items-center justify-between">
              <div className="text-xs font-semibold text-slate-500">
                Cleared Amount
              </div>
              <span className="h-2 w-2 rounded-full bg-brand ring-4 ring-brand/20" />
            </div>
            <div className="mt-1 text-lg font-semibold text-slate-900">
              ${formatMoney(stats.clearedAmount)}
            </div>
          </div>
        </div>
      </div>

      {clientsQuery.isError && !error ? (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {clientsQuery.error?.message || "Failed to load clients"}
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
              <h2 className="text-base font-semibold">Clients</h2>
              {fetching ? (
                <span className="h-1.5 w-1.5 rounded-full bg-brand" />
              ) : null}
            </div>
            <p className="mt-1 text-sm text-slate-600">
              {loading ? "Loading clients…" : `${clients.length} total`}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={openCreate}
              className={`${btnPrimary} px-3.5 py-2 text-xs font-bold`}
            >
              Add New
            </button>
            <div className="hidden text-xs text-slate-500 sm:block">
              Click “Edit” to update any client.
            </div>
          </div>
        </div>

        <div className="sm:hidden">
          {loading && clients.length === 0 ? (
            <div className="space-y-3 p-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <div
                  key={`sk-m-${i}`}
                  className="rounded-2xl border border-slate-200 bg-white p-4"
                >
                  <div className="flex items-start gap-3">
                    <div className="h-10 w-10 rounded-2xl bg-slate-100" />
                    <div className="flex-1">
                      <div className="h-4 w-40 rounded bg-slate-100" />
                      <div className="mt-2 h-3 w-56 rounded bg-slate-100" />
                    </div>
                  </div>
                  <div className="mt-4 h-3 w-52 rounded bg-slate-100" />
                  <div className="mt-3 flex justify-end gap-2">
                    <div className="h-8 w-16 rounded bg-slate-100" />
                    <div className="h-8 w-16 rounded bg-slate-100" />
                  </div>
                </div>
              ))}
            </div>
          ) : null}

          {!loading && clients.length === 0 ? (
            <div className="px-4 py-10 text-center">
              <div className="mx-auto max-w-sm">
                <div className="text-base font-semibold text-slate-900">
                  No clients yet
                </div>
                <div className="mt-1 text-sm text-slate-600">
                  Add your first client using the form to get started.
                </div>
                <button
                  onClick={openCreate}
                  className={`${btnPrimary} mt-4 px-4 py-2 text-sm`}
                >
                  Add New Client
                </button>
              </div>
            </div>
          ) : null}

          <div className="space-y-3 p-4">
            {clients.map((c) => (
              <div
                key={`m-${c._id}`}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm ring-1 ring-slate-100/60"
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-brand/10 text-sm font-bold text-brand ring-1 ring-brand/15">
                    {getInitials(c.name)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="truncate text-sm font-semibold text-slate-900">
                        {c.name}
                      </div>
                      {c.country ? (
                        <span className="inline-flex items-center rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700">
                          {c.country}
                        </span>
                      ) : null}
                    </div>
                    <div className="mt-1 text-xs text-slate-600">
                      {c.contactEmail ? c.contactEmail : "No email"}
                      {c.contactPhone ? ` • ${c.contactPhone}` : ""}
                    </div>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                  <div className="rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      Projects
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-700">
                      <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2 py-1 font-semibold tabular-nums">
                        Total <span className="text-slate-900">{formatNumber(c.totalProjects ?? 0)}</span>
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2 py-1 font-semibold tabular-nums">
                        Done <span className="text-slate-900">{formatNumber(c.completedProjects ?? 0)}</span>
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2 py-1 font-semibold tabular-nums">
                        Run <span className="text-slate-900">{formatNumber(c.runningProjects ?? 0)}</span>
                      </span>
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      Payment
                    </div>
                    <div className="mt-1 text-xs text-slate-700">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-600">Total</span>
                        <span className="font-semibold tabular-nums text-slate-900">
                          ${formatMoney(c.totalPayment ?? 0)}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center justify-between gap-2">
                        <span className="text-slate-600">Cleared</span>
                        <span className="font-semibold tabular-nums text-slate-900">
                          ${formatMoney(c.clearedAmount ?? 0)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap justify-end gap-2">
                  <Link
                    to={`/transactions/client/${c._id}`}
                    className={`${btnSecondary} px-3 py-2 text-xs text-slate-900`}
                  >
                    View
                  </Link>
                  <button
                    onClick={() => {
                      startEdit(c);
                      setIsModalOpen(true);
                    }}
                    className={`${btnSecondary} px-3 py-2 text-xs text-slate-900`}
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => openDeleteConfirm(c)}
                    disabled={deleteMutation.isPending}
                    className={`${btnDanger} px-3 py-2 text-xs`}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="hidden overflow-x-auto sm:block">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-600">
              <tr>
                <th scope="col" className="px-5 py-3">
                  Client
                </th>
                <th scope="col" className="px-5 py-3">
                  Contact
                </th>
                <th scope="col" className="px-5 py-3">
                  Projects
                </th>
                <th scope="col" className="px-5 py-3 text-right">
                  Payment
                </th>
                <th scope="col" className="px-5 py-3 text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && clients.length === 0
                ? Array.from({ length: 6 }).map((_, i) => (
                    <tr key={`sk-${i}`} className="bg-white">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="h-9 w-9 rounded-2xl bg-slate-100" />
                          <div>
                            <div className="h-4 w-40 rounded bg-slate-100" />
                            <div className="mt-2 h-3 w-28 rounded bg-slate-100" />
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <div className="h-4 w-44 rounded bg-slate-100" />
                        <div className="mt-2 h-3 w-28 rounded bg-slate-100" />
                      </td>
                      <td className="px-5 py-4">
                        <div className="h-4 w-48 rounded bg-slate-100" />
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="ml-auto h-4 w-24 rounded bg-slate-100" />
                        <div className="mt-2 ml-auto h-3 w-28 rounded bg-slate-100" />
                      </td>
                      <td className="px-5 py-4">
                        <div className="ml-auto flex justify-end gap-2">
                          <div className="h-7 w-16 rounded bg-slate-100" />
                          <div className="h-7 w-16 rounded bg-slate-100" />
                          <div className="h-7 w-16 rounded bg-slate-100" />
                        </div>
                      </td>
                    </tr>
                  ))
                : null}

              {clients.map((c, idx) => (
                <tr
                  key={c._id}
                  className={[
                    idx % 2 === 0 ? "bg-white" : "bg-slate-50/30",
                    "hover:bg-brand/5",
                  ].join(" ")}
                >
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-brand/10 text-xs font-bold text-brand ring-1 ring-brand/15">
                        {getInitials(c.name)}
                      </div>
                      <div className="min-w-0">
                        <div className="truncate font-semibold text-slate-900">
                          {c.name}
                        </div>
                        <div className="mt-1">
                          {c.country ? (
                            <span className="inline-flex items-center rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700">
                              {c.country}
                            </span>
                          ) : (
                            <span className="text-xs text-slate-400">No country</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </td>

                  <td className="px-5 py-4 text-slate-700">
                    <div className="text-sm">
                      {c.contactEmail ? (
                        <div className="truncate font-medium text-slate-800">
                          {c.contactEmail}
                        </div>
                      ) : (
                        <div className="text-slate-400">-</div>
                      )}
                      {c.contactPhone ? (
                        <div className="mt-0.5 text-xs text-slate-600">
                          {c.contactPhone}
                        </div>
                      ) : null}
                    </div>
                  </td>

                  <td className="px-5 py-4 text-slate-700">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 font-semibold tabular-nums">
                        Total <span className="text-slate-900">{formatNumber(c.totalProjects ?? 0)}</span>
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 font-semibold tabular-nums">
                        Done <span className="text-slate-900">{formatNumber(c.completedProjects ?? 0)}</span>
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 font-semibold tabular-nums">
                        Running <span className="text-slate-900">{formatNumber(c.runningProjects ?? 0)}</span>
                      </span>
                    </div>
                  </td>

                  <td className="px-5 py-4 text-right text-slate-700">
                    <div className="space-y-1">
                      <div className="font-semibold tabular-nums text-slate-900">
                        ${formatMoney(c.totalPayment ?? 0)}
                      </div>
                      <div className="text-xs text-slate-600">
                        Cleared: <span className="tabular-nums">${formatMoney(c.clearedAmount ?? 0)}</span>
                      </div>
                    </div>
                  </td>

                  <td className="px-5 py-4">
                    <div className="flex items-center justify-end gap-2">
                      <Link
                        to={`/transactions/client/${c._id}`}
                        className={`${btnSecondary} px-3 py-1.5 text-xs text-slate-900`}
                      >
                        View
                      </Link>
                      <button
                        onClick={() => {
                          startEdit(c);
                          setIsModalOpen(true);
                        }}
                        className={`${btnSecondary} px-3 py-1.5 text-xs text-slate-900`}
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => openDeleteConfirm(c)}
                        disabled={deleteMutation.isPending}
                        className={`${btnDanger} px-3 py-1.5 text-xs`}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {!loading && clients.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center">
                    <div className="mx-auto max-w-sm">
                      <div className="text-base font-semibold text-slate-900">
                        No clients yet
                      </div>
                      <div className="mt-1 text-sm text-slate-600">
                        Add your first client using the form to get started.
                      </div>
                      <button
                        onClick={openCreate}
                        className={`${btnPrimary} mt-4 px-4 py-2 text-sm`}
                      >
                        Add New Client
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
                  {editingId ? "Edit Client" : "Add New Client"}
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
              className="max-h-[75vh] overflow-auto bg-gradient-to-b from-white to-slate-50/70 p-5"
            >
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Basic
              </div>
              <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block text-sm font-medium text-slate-700 sm:col-span-2">
                  Client Name <span className="text-red-500">*</span>
                  <input
                    autoFocus
                    value={form.name}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, name: e.target.value }))
                    }
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-brand/70 focus:ring-4 focus:ring-brand/20"
                    placeholder="e.g. Acme Ltd"
                  />
                </label>

                <label className="block text-sm font-medium text-slate-700">
                  Country
                  <input
                    value={form.country}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, country: e.target.value }))
                    }
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-brand/70 focus:ring-4 focus:ring-brand/20"
                    placeholder="e.g. Pakistan"
                  />
                </label>
              </div>

              <div className="mt-5 border-t border-slate-100 pt-5">
                <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Projects
                </div>
                <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="block text-sm font-medium text-slate-700">
                    Total Projects
                    <input
                      value={form.totalProjects}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          totalProjects: e.target.value,
                        }))
                      }
                      type="number"
                      min={0}
                      className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-brand/70 focus:ring-4 focus:ring-brand/20"
                    />
                  </label>

                  <label className="block text-sm font-medium text-slate-700">
                    Completed Projects
                    <input
                      value={form.completedProjects}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          completedProjects: e.target.value,
                        }))
                      }
                      type="number"
                      min={0}
                      className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-brand/70 focus:ring-4 focus:ring-brand/20"
                    />
                  </label>

                  <label className="block text-sm font-medium text-slate-700">
                    Running Projects
                    <input
                      value={form.runningProjects}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          runningProjects: e.target.value,
                        }))
                      }
                      type="number"
                      min={0}
                      className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-brand/70 focus:ring-4 focus:ring-brand/20"
                    />
                  </label>
                </div>
              </div>

              <div className="mt-5 border-t border-slate-100 pt-5">
                <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Contact
                </div>
                <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="block text-sm font-medium text-slate-700">
                    Contact Email
                    <input
                      value={form.contactEmail}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, contactEmail: e.target.value }))
                      }
                      type="email"
                      className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-brand/70 focus:ring-4 focus:ring-brand/20"
                      placeholder="client@company.com"
                    />
                  </label>

                  <label className="block text-sm font-medium text-slate-700">
                    Contact Phone
                    <input
                      value={form.contactPhone}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, contactPhone: e.target.value }))
                      }
                      className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-brand/70 focus:ring-4 focus:ring-brand/20"
                      placeholder="+92…"
                    />
                  </label>

                  <div className="sm:col-span-2 rounded-2xl bg-slate-50 px-4 py-3 text-xs text-slate-600">
                    Tip: You can leave contact fields empty if not available.
                  </div>
                </div>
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
                  {saving
                    ? "Saving…"
                    : editingId
                      ? "Update Client"
                      : "Create Client"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {deleteClient ? (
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
                Delete client?
              </div>
              <div className="mt-1 text-sm text-slate-600">
                This will remove <span className="font-semibold">{deleteClient.name}</span>.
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
                  if (!deleteClient?._id) return;
                  await handleDelete(deleteClient._id);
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
