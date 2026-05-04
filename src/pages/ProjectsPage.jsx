import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  createProject,
  createProjectTransaction,
  deleteProject,
  listClients,
  listProjects,
  updateProjectStatus,
  updateProject,
} from "../api";

const emptyProjectForm = {
  name: "",
  clientId: "",
  status: "pending",
  amount: 0,
  startDate: "",
  deadline: "",
};

const emptyPaymentForm = {
  amount: "",
  date: new Date().toISOString().slice(0, 10),
  note: "",
};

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

function formatDate(value) {
  if (!value) return "-";
  const d = new Date(value);
  if (!Number.isFinite(d.getTime())) return "-";
  return d.toLocaleDateString();
}

const TABS = [
  { key: "all", label: "All" },
  { key: "pending", label: "Pending" },
  { key: "processing", label: "Processing" },
  { key: "completed", label: "Completed" },
];

export default function ProjectsPage({ token }) {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("all");
  const [viewMode, setViewMode] = useState("grid");

  const [error, setError] = useState("");
  const [toasts, setToasts] = useState([]);

  const btnBase =
    "inline-flex select-none items-center justify-center whitespace-nowrap rounded-xl font-semibold transition-colors focus:outline-none focus:ring-4 disabled:cursor-not-allowed disabled:opacity-60";
  const btnPrimary = `${btnBase} bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-slate-100 shadow-sm ring-1 ring-white/10 hover:brightness-110 active:brightness-95 focus:ring-brand/25`;
  const btnSecondary = `${btnBase} border border-slate-200 bg-white text-slate-800 shadow-sm hover:bg-slate-50 active:bg-slate-100 focus:ring-brand/15`;
  const btnDanger = `${btnBase} border border-red-200 bg-red-50 text-red-700 shadow-sm hover:bg-red-100 active:bg-red-200/60 focus:ring-red-200`;

  const tabBtnBase =
    "inline-flex items-center justify-center rounded-xl px-3 py-2 text-sm font-semibold transition focus:outline-none focus:ring-4";

  const iconBtnBase =
    "inline-flex h-10 w-10 items-center justify-center rounded-xl border text-slate-700 shadow-sm transition focus:outline-none focus:ring-4";

  function IconGrid(props) {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        {...props}
      >
        <path d="M4 4h7v7H4z" />
        <path d="M13 4h7v7h-7z" />
        <path d="M4 13h7v7H4z" />
        <path d="M13 13h7v7h-7z" />
      </svg>
    );
  }

  function IconTable(props) {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        {...props}
      >
        <path d="M3 7h18" />
        <path d="M3 12h18" />
        <path d="M3 17h18" />
        <path d="M7 5v14" />
        <path d="M17 5v14" />
        <rect x="3" y="5" width="18" height="14" rx="2" />
      </svg>
    );
  }

  const statusPill = {
    pending: "border-slate-200 bg-white text-slate-700",
    processing: "border-amber-200 bg-amber-50 text-amber-900",
    completed: "border-emerald-200 bg-emerald-50 text-emerald-900",
  };

  const statusSelectBase =
    "appearance-none inline-flex items-center rounded-full border px-2.5 py-1 pr-7 text-xs font-semibold capitalize outline-none transition focus:ring-4 focus:ring-brand/20 disabled:opacity-60";

  function pushToast(type, message) {
    const id = `${Date.now()}_${Math.random().toString(16).slice(2)}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2600);
  }

  const clientsQuery = useQuery({
    queryKey: ["clients", token],
    enabled: Boolean(token),
    queryFn: () => listClients(token),
  });

  const clients = clientsQuery.data ?? [];

  const projectsQuery = useQuery({
    queryKey: ["projects", token, activeTab],
    enabled: Boolean(token),
    queryFn: () =>
      listProjects(token, { status: activeTab === "all" ? undefined : activeTab }),
  });

  const projects = projectsQuery.data ?? [];
  const loading = projectsQuery.isLoading;
  const fetching = projectsQuery.isFetching;

  const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [projectForm, setProjectForm] = useState(emptyProjectForm);

  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [paymentProject, setPaymentProject] = useState(null);
  const [paymentForm, setPaymentForm] = useState(emptyPaymentForm);

  const [deleteProject, setDeleteProject] = useState(null);

  const canSaveProject = useMemo(() => {
    return (
      projectForm.name.trim() &&
      projectForm.clientId &&
      Number(projectForm.amount) >= 0
    );
  }, [projectForm]);

  const canSavePayment = useMemo(() => {
    const a = Number(paymentForm.amount);
    return paymentProject && Number.isFinite(a) && a > 0;
  }, [paymentForm.amount, paymentProject]);

  const createMutation = useMutation({
    mutationFn: (payload) => createProject(token, payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["projects", token] });
      pushToast("success", "Project created");
    },
    onError: (err) => pushToast("error", err?.message || "Create failed"),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }) => updateProject(token, id, payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["projects", token] });
      pushToast("success", "Project updated");
    },
    onError: (err) => pushToast("error", err?.message || "Update failed"),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => deleteProject(token, id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["projects", token] });
      pushToast("success", "Project deleted");
    },
    onError: (err) => pushToast("error", err?.message || "Delete failed"),
  });

  const paymentMutation = useMutation({
    mutationFn: ({ projectId, payload }) =>
      createProjectTransaction(token, projectId, payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["projects", token] });
      await queryClient.invalidateQueries({ queryKey: ["clients", token] });
      pushToast("success", "Payment recorded");
    },
    onError: (err) => pushToast("error", err?.message || "Payment failed"),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }) => updateProjectStatus(token, id, status),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["projects", token] });
      pushToast("success", "Status updated");
    },
    onError: (err) => pushToast("error", err?.message || "Status update failed"),
  });

  const savingProject = createMutation.isPending || updateMutation.isPending;
  const savingPayment = paymentMutation.isPending;

  function StatusSelect({ project }) {
    const current = project?.status || "pending";
    const isUpdating =
      statusMutation.isPending && statusMutation.variables?.id === project?._id;

    return (
      <div className="relative inline-flex">
        <select
          value={current}
          disabled={isUpdating}
          onChange={(e) => {
            const next = e.target.value;
            if (!project?._id) return;
            if (next === current) return;
            statusMutation.mutate({ id: project._id, status: next });
          }}
          className={[statusSelectBase, statusPill[current] || statusPill.pending].join(
            " "
          )}
        >
          <option value="pending">Pending</option>
          <option value="processing">Processing</option>
          <option value="completed">Completed</option>
        </select>
        <svg
          viewBox="0 0 20 20"
          fill="currentColor"
          className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
          aria-hidden="true"
        >
          <path
            fillRule="evenodd"
            d="M5.23 7.21a.75.75 0 0 1 1.06.02L10 11.168l3.71-3.936a.75.75 0 1 1 1.08 1.04l-4.24 4.5a.75.75 0 0 1-1.08 0l-4.24-4.5a.75.75 0 0 1 .02-1.06Z"
            clipRule="evenodd"
          />
        </svg>
      </div>
    );
  }

  function openCreate() {
    setEditingId(null);
    setProjectForm({
      ...emptyProjectForm,
      status: activeTab === "all" ? "pending" : activeTab,
    });
    setIsProjectModalOpen(true);
  }

  function openEdit(p) {
    setEditingId(p._id);
    setProjectForm({
      name: p.name || "",
      clientId: p.clientId || p.client?._id || "",
      status: p.status || "pending",
      amount: p.amount ?? 0,
      startDate: p.startDate ? String(p.startDate).slice(0, 10) : "",
      deadline: p.deadline ? String(p.deadline).slice(0, 10) : "",
    });
    setIsProjectModalOpen(true);
  }

  function closeProjectModal() {
    if (savingProject) return;
    setIsProjectModalOpen(false);
    setEditingId(null);
    setProjectForm(emptyProjectForm);
  }

  function openPayment(p) {
    setPaymentProject(p);
    setPaymentForm(emptyPaymentForm);
    setIsPaymentModalOpen(true);
  }

  function closePaymentModal() {
    if (savingPayment) return;
    setIsPaymentModalOpen(false);
    setPaymentProject(null);
    setPaymentForm(emptyPaymentForm);
  }

  async function handleSaveProject(e) {
    e.preventDefault();
    if (!canSaveProject) return;

    setError("");
    try {
      const payload = {
        name: projectForm.name.trim(),
        clientId: projectForm.clientId,
        status: projectForm.status,
        amount: toMoney(projectForm.amount),
        startDate: projectForm.startDate || undefined,
        deadline: projectForm.deadline || undefined,
      };

      if (editingId) {
        await updateMutation.mutateAsync({ id: editingId, payload });
      } else {
        await createMutation.mutateAsync(payload);
      }

      setIsProjectModalOpen(false);
      setEditingId(null);
      setProjectForm(emptyProjectForm);
    } catch (err) {
      setError(err?.message || "Save failed");
    }
  }

  async function handleDeleteProject(id) {
    setError("");
    try {
      await deleteMutation.mutateAsync(id);
    } catch (err) {
      setError(err?.message || "Delete failed");
    }
  }

  function openDeleteConfirm(project) {
    setDeleteProject(project);
  }

  function closeDeleteConfirm() {
    if (deleteMutation.isPending) return;
    setDeleteProject(null);
  }

  async function handleSavePayment(e) {
    e.preventDefault();
    if (!canSavePayment) return;

    setError("");
    try {
      const payload = {
        amount: toMoney(paymentForm.amount),
        date: paymentForm.date || undefined,
        note: paymentForm.note.trim(),
      };

      await paymentMutation.mutateAsync({
        projectId: paymentProject._id,
        payload,
      });

      closePaymentModal();
    } catch (err) {
      setError(err?.message || "Payment failed");
    }
  }

  async function refresh() {
    setError("");
    try {
      await projectsQuery.refetch();
    } catch (err) {
      setError(err?.message || "Failed to load projects");
      pushToast("error", err?.message || "Failed to load projects");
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
              Projects
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Track project status and payments per client.
            </p>
          </div>

          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center sm:justify-end">
            <button
              onClick={openCreate}
              className={`${btnPrimary} w-full px-4 py-2 text-sm sm:w-auto`}
            >
              Add New Project
            </button>
            <button
              onClick={refresh}
              className={`${btnSecondary} w-full px-3 py-2 text-sm sm:w-auto`}
            >
              {fetching ? "Refreshing…" : "Refresh"}
            </button>
          </div>
        </div>

        <div className="mt-4">
          <div className="inline-flex w-full flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white/80 p-1 sm:w-auto sm:flex-nowrap">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setActiveTab(t.key)}
              className={[
                tabBtnBase,
                "flex-1 sm:flex-none",
                activeTab === t.key
                  ? "bg-slate-950 text-white ring-1 ring-white/10 focus:ring-brand/25"
                  : "text-slate-800 hover:bg-slate-50 focus:ring-brand/15",
              ].join(" ")}
            >
              {t.label}
            </button>
          ))}
          </div>
        </div>
      </div>

      {projectsQuery.isError && !error ? (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {projectsQuery.error?.message || "Failed to load projects"}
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
              <h2 className="text-base font-semibold text-slate-900">
                {TABS.find((t) => t.key === activeTab)?.label} Projects
              </h2>
              {fetching ? <span className="h-1.5 w-1.5 rounded-full bg-brand" /> : null}
            </div>
            <p className="mt-1 text-sm text-slate-600">
              {loading ? "Loading projects…" : `${projects.length} total`}
            </p>
          </div>

          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center sm:justify-end">
            <div className="flex items-center justify-between gap-2 sm:justify-end">
              <div className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-1">
                <button
                  type="button"
                  aria-label="Table view"
                  title="Table view"
                  onClick={() => setViewMode("table")}
                  className={[
                    iconBtnBase,
                    "h-9 w-9",
                    viewMode === "table"
                      ? "border-slate-950 bg-slate-950 text-white ring-1 ring-white/10 focus:ring-brand/25"
                      : "border-slate-200 bg-white hover:bg-slate-50 focus:ring-brand/15",
                  ].join(" ")}
                >
                  <IconTable className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="Grid view"
                  title="Grid view"
                  onClick={() => setViewMode("grid")}
                  className={[
                    iconBtnBase,
                    "h-9 w-9",
                    viewMode === "grid"
                      ? "border-slate-950 bg-slate-950 text-white ring-1 ring-white/10 focus:ring-brand/25"
                      : "border-slate-200 bg-white hover:bg-slate-50 focus:ring-brand/15",
                  ].join(" ")}
                >
                  <IconGrid className="h-4 w-4" />
                </button>
              </div>

              <div className="hidden text-xs text-slate-500 sm:block">
                Switch view
              </div>
            </div>

            <button
              onClick={openCreate}
              className={`${btnPrimary} w-full px-3.5 py-2 text-xs font-bold sm:w-auto`}
            >
              Add New
            </button>
            <div className="hidden text-xs text-slate-500 sm:block">
              Record payments to update cleared/remaining.
            </div>
          </div>
        </div>

        {viewMode === "table" ? (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b bg-slate-50 text-xs uppercase text-slate-600">
                <tr>
                  <th className="px-4 py-3">Project</th>
                  <th className="px-4 py-3">Client</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3 text-right">Cleared</th>
                  <th className="px-4 py-3 text-right">Remaining</th>
                  <th className="px-4 py-3">Start</th>
                  <th className="px-4 py-3">Deadline</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {loading && projects.length === 0
                  ? Array.from({ length: 6 }).map((_, i) => (
                      <tr
                        key={`sk-${i}`}
                        className="border-b border-slate-100 last:border-b-0"
                      >
                        <td className="px-4 py-4">
                          <div className="h-4 w-44 rounded bg-slate-100" />
                          <div className="mt-2 h-3 w-60 rounded bg-slate-100" />
                        </td>
                        <td className="px-4 py-4">
                          <div className="h-4 w-28 rounded bg-slate-100" />
                        </td>
                        <td className="px-4 py-4 text-right">
                          <div className="ml-auto h-4 w-20 rounded bg-slate-100" />
                        </td>
                        <td className="px-4 py-4 text-right">
                          <div className="ml-auto h-4 w-20 rounded bg-slate-100" />
                        </td>
                        <td className="px-4 py-4 text-right">
                          <div className="ml-auto h-4 w-20 rounded bg-slate-100" />
                        </td>
                        <td className="px-4 py-4">
                          <div className="h-4 w-20 rounded bg-slate-100" />
                        </td>
                        <td className="px-4 py-4">
                          <div className="h-4 w-20 rounded bg-slate-100" />
                        </td>
                        <td className="px-4 py-4">
                          <div className="ml-auto flex justify-end gap-2">
                            <div className="h-7 w-20 rounded bg-slate-100" />
                            <div className="h-7 w-16 rounded bg-slate-100" />
                          </div>
                        </td>
                      </tr>
                    ))
                  : null}

                {projects.map((p, idx) => (
                  <tr
                    key={p._id}
                    className={[
                      "border-b border-slate-100 last:border-b-0",
                      idx % 2 === 0 ? "bg-white" : "bg-slate-50/30",
                      "hover:bg-brand/5",
                    ].join(" ")}
                  >
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">{p.name}</div>
                      <div className="mt-1 flex items-center gap-2">
                        <StatusSelect project={p} />
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {p.client?.name ? (
                        <span className="inline-flex items-center rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700">
                          {p.client.name}
                        </span>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-700">
                      <div className="font-medium">${formatMoney(p.amount ?? 0)}</div>
                    </td>
                    <td className="px-4 py-3 text-right text-slate-700">
                      <div className="font-medium">
                        ${formatMoney(p.clearedAmount ?? 0)}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right text-slate-700">
                      <div className="font-medium">
                        ${formatMoney(p.remainingAmount ?? 0)}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{formatDate(p.startDate)}</td>
                    <td className="px-4 py-3 text-slate-700">{formatDate(p.deadline)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          to={`/transactions/project/${p._id}`}
                          className={`${btnSecondary} px-3 py-1.5 text-xs text-slate-900`}
                        >
                          View
                        </Link>
                        <button
                          onClick={() => openPayment(p)}
                          className={`${btnPrimary} px-3 py-1.5 text-xs`}
                        >
                          Add Payment
                        </button>
                        <button
                          onClick={() => openEdit(p)}
                          className={`${btnSecondary} px-3 py-1.5 text-xs text-slate-900`}
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => openDeleteConfirm(p)}
                          disabled={deleteMutation.isPending}
                          className={`${btnDanger} px-3 py-1.5 text-xs`}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

                {!loading && projects.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-10 text-center">
                      <div className="mx-auto max-w-sm">
                        <div className="text-base font-semibold text-slate-900">
                          No projects yet
                        </div>
                        <div className="mt-1 text-sm text-slate-600">
                          Add your first project, then record payments to keep balances up to date.
                        </div>
                        <button
                          onClick={openCreate}
                          className={`${btnPrimary} mt-4 px-4 py-2 text-sm`}
                        >
                          Add New Project
                        </button>
                      </div>
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-4 sm:p-5">
            {loading && projects.length === 0 ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div
                    key={`sk-card-${i}`}
                    className="rounded-2xl border border-slate-200 bg-white p-4"
                  >
                    <div className="h-4 w-44 rounded bg-slate-100" />
                    <div className="mt-2 h-3 w-60 rounded bg-slate-100" />
                    <div className="mt-4 grid grid-cols-3 gap-2">
                      <div className="h-16 rounded-xl bg-slate-100" />
                      <div className="h-16 rounded-xl bg-slate-100" />
                      <div className="h-16 rounded-xl bg-slate-100" />
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <div className="h-14 rounded-xl bg-slate-100" />
                      <div className="h-14 rounded-xl bg-slate-100" />
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-2">
                      <div className="h-9 rounded-xl bg-slate-100" />
                      <div className="h-9 rounded-xl bg-slate-100" />
                      <div className="col-span-2 h-9 rounded-xl bg-slate-100" />
                    </div>
                  </div>
                ))}
              </div>
            ) : null}

            {!loading && projects.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-6 text-center">
                <div className="text-base font-semibold text-slate-900">
                  No projects yet
                </div>
                <div className="mt-1 text-sm text-slate-600">
                  Add your first project, then record payments to keep balances up to date.
                </div>
                <button
                  onClick={openCreate}
                  className={`${btnPrimary} mt-4 w-full px-4 py-2 text-sm sm:w-auto`}
                >
                  Add New Project
                </button>
              </div>
            ) : null}

            {projects.length ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {projects.map((p) => (
                  <div
                    key={p._id}
                    className="group rounded-2xl border border-slate-200 bg-white p-4 transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-brand/40 hover:bg-brand/5 hover:shadow-md motion-reduce:transform-none motion-reduce:transition-none"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold text-slate-900">
                          {p.name}
                        </div>
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <StatusSelect project={p} />

                          {p.client?.name ? (
                            <span className="inline-flex items-center rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700">
                              {p.client.name}
                            </span>
                          ) : (
                            <span className="text-xs font-semibold text-slate-400">
                              No client
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 grid grid-cols-3 gap-2">
                      <div className="rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2">
                        <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                          Amount
                        </div>
                        <div className="mt-1 text-sm font-semibold text-slate-900">
                          {formatMoney(p.amount ?? 0)}
                        </div>
                      </div>
                      <div className="rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2">
                        <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                          Cleared
                        </div>
                        <div className="mt-1 text-sm font-semibold text-slate-900">
                          ${formatMoney(p.amount ?? 0)}
                        </div>
                      </div>
                      <div className="rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2">
                        <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                          Remaining
                        </div>
                        <div className="mt-1 text-sm font-semibold text-slate-900">
                          ${formatMoney(p.clearedAmount ?? 0)}
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <div className="rounded-xl border border-slate-200 bg-white px-3 py-2">
                        <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                          ${formatMoney(p.remainingAmount ?? 0)}
                        </div>
                        <div className="mt-1 text-sm font-medium text-slate-800">
                          {formatDate(p.startDate)}
                        </div>
                      </div>
                      <div className="rounded-xl border border-slate-200 bg-white px-3 py-2">
                        <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                          Deadline
                        </div>
                        <div className="mt-1 text-sm font-medium text-slate-800">
                          {formatDate(p.deadline)}
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-2">
                      <Link
                        to={`/transactions/project/${p._id}`}
                        className={`${btnSecondary} px-3 py-2 text-xs text-slate-900`}
                      >
                        View
                      </Link>
                      <button
                        onClick={() => openPayment(p)}
                        className={`${btnPrimary} px-3 py-2 text-xs`}
                      >
                        Add Payment
                      </button>
                      <button
                        onClick={() => openEdit(p)}
                        className={`${btnSecondary} px-3 py-2 text-xs text-slate-900`}
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => openDeleteConfirm(p)}
                        disabled={deleteMutation.isPending}
                        className={`${btnDanger} px-3 py-2 text-xs`}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        )}
      </div>

      {isProjectModalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-4 backdrop-blur-sm sm:items-center"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeProjectModal();
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") closeProjectModal();
          }}
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-2xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl">
            <div className="h-1.5 w-full bg-brand" />
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 p-5">
              <div>
                <div className="text-lg font-semibold text-slate-900">
                  {editingId ? "Edit Project" : "Add New Project"}
                </div>
                <div className="mt-1 text-xs text-slate-500">Fields marked * are required.</div>
              </div>
              <button type="button" onClick={closeProjectModal} className={`${btnSecondary} px-3 py-2 text-xs`}>
                Close
              </button>
            </div>

            <form
              onSubmit={handleSaveProject}
              className="max-h-[75vh] overflow-auto bg-gradient-to-b from-white to-slate-50/70 p-5"
            >
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">Details</div>
              <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block text-sm font-medium text-slate-700 sm:col-span-2">
                  Project Name <span className="text-red-500">*</span>
                  <input
                    autoFocus
                    value={projectForm.name}
                    onChange={(e) => setProjectForm((p) => ({ ...p, name: e.target.value }))}
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-brand/70 focus:ring-4 focus:ring-brand/20"
                    placeholder="e.g. Website Revamp"
                  />
                </label>

                <label className="block text-sm font-medium text-slate-700">
                  Client <span className="text-red-500">*</span>
                  <select
                    value={projectForm.clientId}
                    onChange={(e) => setProjectForm((p) => ({ ...p, clientId: e.target.value }))}
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-brand/70 focus:ring-4 focus:ring-brand/20"
                    disabled={clientsQuery.isLoading}
                  >
                    <option value="">{clientsQuery.isLoading ? "Loading…" : "Select a client"}</option>
                    {clients.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block text-sm font-medium text-slate-700">
                  Status
                  <select
                    value={projectForm.status}
                    onChange={(e) => setProjectForm((p) => ({ ...p, status: e.target.value }))}
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-brand/70 focus:ring-4 focus:ring-brand/20"
                  >
                    <option value="pending">Pending</option>
                    <option value="processing">Processing</option>
                    <option value="completed">Completed</option>
                  </select>
                </label>

                <label className="block text-sm font-medium text-slate-700">
                  Amount <span className="text-red-500">*</span>
                  <input
                    value={projectForm.amount}
                    onChange={(e) => setProjectForm((p) => ({ ...p, amount: e.target.value }))}
                    type="number"
                    min={0}
                    step="0.01"
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-brand/70 focus:ring-4 focus:ring-brand/20"
                    placeholder="0"
                  />
                </label>

                <label className="block text-sm font-medium text-slate-700">
                  Start Date
                  <input
                    value={projectForm.startDate}
                    onChange={(e) => setProjectForm((p) => ({ ...p, startDate: e.target.value }))}
                    type="date"
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-brand/70 focus:ring-4 focus:ring-brand/20"
                  />
                </label>

                <label className="block text-sm font-medium text-slate-700">
                  Deadline
                  <input
                    value={projectForm.deadline}
                    onChange={(e) => setProjectForm((p) => ({ ...p, deadline: e.target.value }))}
                    type="date"
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-brand/70 focus:ring-4 focus:ring-brand/20"
                  />
                </label>

                <div className="sm:col-span-2 rounded-2xl bg-slate-50 px-4 py-3 text-xs text-slate-600">
                  Payments are calculated automatically from transactions.
                </div>
              </div>

              <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-end">
                <button type="button" onClick={closeProjectModal} className={`${btnSecondary} px-4 py-2.5 text-sm`}>
                  Cancel
                </button>
                <button type="submit" disabled={!canSaveProject || savingProject} className={`${btnPrimary} px-4 py-2.5 text-sm`}>
                  {savingProject ? "Saving…" : editingId ? "Update Project" : "Create Project"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {isPaymentModalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-4 backdrop-blur-sm sm:items-center"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closePaymentModal();
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") closePaymentModal();
          }}
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl">
            <div className="h-1.5 w-full bg-brand" />
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 p-5">
              <div>
                <div className="text-lg font-semibold text-slate-900">Add Payment</div>
                <div className="mt-1 text-xs text-slate-500">
                  {paymentProject?.name ? `Project: ${paymentProject.name}` : ""}
                </div>
              </div>
              <button type="button" onClick={closePaymentModal} className={`${btnSecondary} px-3 py-2 text-xs`}>
                Close
              </button>
            </div>

            <form
              onSubmit={handleSavePayment}
              className="bg-gradient-to-b from-white to-slate-50/70 p-5"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block text-sm font-medium text-slate-700">
                  Amount <span className="text-red-500">*</span>
                  <input
                    value={paymentForm.amount}
                    onChange={(e) => setPaymentForm((p) => ({ ...p, amount: e.target.value }))}
                    type="number"
                    min={0}
                    step="0.01"
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-brand/70 focus:ring-4 focus:ring-brand/20"
                    placeholder="0"
                  />
                </label>

                <label className="block text-sm font-medium text-slate-700">
                  Date
                  <input
                    value={paymentForm.date}
                    onChange={(e) => setPaymentForm((p) => ({ ...p, date: e.target.value }))}
                    type="date"
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-brand/70 focus:ring-4 focus:ring-brand/20"
                  />
                </label>

                <label className="block text-sm font-medium text-slate-700 sm:col-span-2">
                  Note
                  <input
                    value={paymentForm.note}
                    onChange={(e) => setPaymentForm((p) => ({ ...p, note: e.target.value }))}
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-brand/70 focus:ring-4 focus:ring-brand/20"
                    placeholder="Optional"
                  />
                </label>

                <div className="sm:col-span-2 rounded-2xl bg-slate-50 px-4 py-3 text-xs text-slate-600">
                  Cleared and Remaining amounts update automatically after saving.
                </div>
              </div>

              <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-end">
                <button type="button" onClick={closePaymentModal} className={`${btnSecondary} px-4 py-2.5 text-sm`}>
                  Cancel
                </button>
                <button type="submit" disabled={!canSavePayment || savingPayment} className={`${btnPrimary} px-4 py-2.5 text-sm`}>
                  {savingPayment ? "Saving…" : "Save Payment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {deleteProject ? (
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
                Delete project?
              </div>
              <div className="mt-1 text-sm text-slate-600">
                This will remove <span className="font-semibold">{deleteProject.name}</span>.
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
                  if (!deleteProject?._id) return;
                  await handleDeleteProject(deleteProject._id);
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
