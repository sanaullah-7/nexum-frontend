import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  getClient,
  getProject,
  listProjects,
  listTransactions,
  updateProjectStatus,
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

export default function TransactionsPage({ token }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { projectId, clientId } = useParams();

  const mode = projectId ? "project" : clientId ? "client" : "home";

  const statusPill = {
    pending: "border-slate-200 bg-white text-slate-700",
    processing: "border-amber-200 bg-amber-50 text-amber-900",
    completed: "border-emerald-200 bg-emerald-50 text-emerald-900",
  };

  const paidPill = "border-emerald-200 bg-emerald-50 text-emerald-900";

  const btnBase =
    "inline-flex select-none items-center justify-center whitespace-nowrap rounded-xl font-semibold transition-colors focus:outline-none focus:ring-4 disabled:cursor-not-allowed disabled:opacity-60";
  const btnPrimary = `${btnBase} bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-slate-100 shadow-sm ring-1 ring-white/10 hover:brightness-110 active:brightness-95 focus:ring-brand/25`;
  const btnSecondary = `${btnBase} border border-slate-200 bg-white text-slate-800 shadow-sm hover:bg-slate-50 active:bg-slate-100 focus:ring-brand/15`;

  const statusSelectBase =
    "appearance-none inline-flex items-center rounded-full border px-2.5 py-1 pr-7 text-xs font-semibold capitalize outline-none transition focus:ring-4 focus:ring-brand/20 disabled:opacity-60";

  const projectQuery = useQuery({
    queryKey: ["project", token, projectId],
    enabled: Boolean(token) && Boolean(projectId),
    queryFn: () => getProject(token, projectId),
  });

  const clientQuery = useQuery({
    queryKey: ["client", token, clientId],
    enabled: Boolean(token) && Boolean(clientId),
    queryFn: () => getClient(token, clientId),
  });

  const clientProjectsQuery = useQuery({
    queryKey: ["projects", token, "client", clientId],
    enabled: Boolean(token) && Boolean(clientId),
    queryFn: () => listProjects(token, { clientId }),
  });

  const transactionsQuery = useQuery({
    queryKey: ["transactions", token, projectId, clientId],
    enabled: Boolean(token) && (Boolean(projectId) || Boolean(clientId)),
    queryFn: () =>
      listTransactions(token, {
        projectId: projectId || undefined,
        clientId: clientId || undefined,
      }),
  });

  const tx = transactionsQuery.data ?? [];

  const statusMutation = useMutation({
    mutationFn: ({ id, status }) => updateProjectStatus(token, id, status),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["projects", token] });
      await queryClient.invalidateQueries({ queryKey: ["project", token] });
    },
  });

  const txTotals = useMemo(() => {
    const total = tx.reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
    return { total };
  }, [tx]);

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
          className={[
            statusSelectBase,
            statusPill[current] || statusPill.pending,
          ].join(" ")}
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

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-slate-200 bg-gradient-to-br from-white via-white to-brand/10 p-5 shadow-sm ring-1 ring-brand/10 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => navigate(-1)}
                className={`${btnSecondary} px-3 py-2 text-xs`}
              >
                Back
              </button>
              <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
                Transactions
              </h1>
            </div>
            <p className="mt-2 text-sm text-slate-600">
              View payments for a project, or all payments for a client.
            </p>
          </div>

          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
            <Link
              to="/projects"
              className={`${btnSecondary} w-full px-3 py-2 text-xs sm:w-auto`}
            >
              Projects
            </Link>
            <Link
              to="/clients"
              className={`${btnSecondary} w-full px-3 py-2 text-xs sm:w-auto`}
            >
              Clients
            </Link>
          </div>
        </div>
      </div>

      {mode === "home" ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="text-base font-semibold text-slate-900">
              View transactions by Project
            </div>
            <div className="mt-1 text-sm text-slate-600">
              Open any project and click “View”.
            </div>
            <Link
              to="/projects"
              className={`${btnPrimary} mt-4 w-full px-4 py-2 text-sm sm:w-auto`}
            >
              Go to Projects
            </Link>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="text-base font-semibold text-slate-900">
              View transactions by Client
            </div>
            <div className="mt-1 text-sm text-slate-600">
              Open any client and click “View”.
            </div>
            <Link
              to="/clients"
              className={`${btnPrimary} mt-4 w-full px-4 py-2 text-sm sm:w-auto`}
            >
              Go to Clients
            </Link>
          </div>
        </div>
      ) : null}

      {mode === "project" ? (
        <>
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm ring-1 ring-slate-100/60 transition-shadow duration-200 ease-out hover:shadow-md motion-reduce:transition-none sm:p-6">
            {projectQuery.isLoading ? (
              <div className="text-sm text-slate-600">Loading project…</div>
            ) : projectQuery.isError ? (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {projectQuery.error?.message || "Failed to load project"}
              </div>
            ) : (
              <div>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="text-lg font-semibold text-slate-900">
                      {projectQuery.data?.name}
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <StatusSelect project={projectQuery.data} />
                      {projectQuery.data?.client?.name ? (
                        <span className="inline-flex items-center rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700">
                          {projectQuery.data.client.name}
                        </span>
                      ) : null}
                    </div>
                  </div>

                  <div className="grid w-full grid-cols-3 gap-2 sm:w-auto">
                    <div className="rounded-2xl border border-slate-200 bg-slate-50/60 px-4 py-3">
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                        Amount
                      </div>
                      <div className="mt-1 text-base font-semibold text-slate-900">
                        ${formatMoney(projectQuery.data?.amount ?? 0)}
                      </div>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-slate-50/60 px-4 py-3">
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                        Cleared
                      </div>
                      <div className="mt-1 text-base font-semibold text-slate-900">
                        ${formatMoney(projectQuery.data?.clearedAmount ?? 0)}
                      </div>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-slate-50/60 px-4 py-3">
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                        Remaining
                      </div>
                      <div className="mt-1 text-base font-semibold text-slate-900">
                        ${formatMoney(projectQuery.data?.remainingAmount ?? 0)}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      Start Date
                    </div>
                    <div className="mt-1 text-sm font-medium text-slate-800">
                      {formatDate(projectQuery.data?.startDate)}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      Deadline
                    </div>
                    <div className="mt-1 text-sm font-medium text-slate-800">
                      {formatDate(projectQuery.data?.deadline)}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm ring-1 ring-slate-100/60 transition-shadow duration-200 ease-out hover:shadow-md motion-reduce:transition-none">
            <div className="border-b border-slate-200 p-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-base font-semibold text-slate-900">
                    Project Transactions
                  </div>
                  <div className="mt-1 text-sm text-slate-600">
                    {transactionsQuery.isFetching
                      ? "Refreshing…"
                      : `${tx.length} transactions`}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    Total Paid
                  </div>
                  <div className="mt-1 text-sm font-semibold text-slate-900">
                    ${formatMoney(txTotals.total)}
                  </div>
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="border-b bg-slate-50 text-xs uppercase text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                    <th className="px-4 py-3">Note</th>
                  </tr>
                </thead>
                <tbody>
                  {transactionsQuery.isLoading
                    ? Array.from({ length: 6 }).map((_, i) => (
                        <tr
                          key={`tx-sk-${i}`}
                          className="border-b border-slate-100 last:border-b-0"
                        >
                          <td className="px-4 py-4">
                            <div className="h-4 w-24 rounded bg-slate-100" />
                          </td>
                          <td className="px-4 py-4">
                            <div className="h-4 w-16 rounded bg-slate-100" />
                          </td>
                          <td className="px-4 py-4 text-right">
                            <div className="ml-auto h-4 w-20 rounded bg-slate-100" />
                          </td>
                          <td className="px-4 py-4">
                            <div className="h-4 w-56 rounded bg-slate-100" />
                          </td>
                        </tr>
                      ))
                    : null}

                  {tx.map((t, idx) => (
                    <tr
                      key={t._id}
                      className={[
                        "border-b border-slate-100 last:border-b-0",
                        idx % 2 === 0 ? "bg-white" : "bg-slate-50/30",
                      ].join(" ")}
                    >
                      <td className="px-4 py-3 text-slate-700">
                        <div className="flex flex-col">
                          <span className="font-semibold text-slate-900">
                            {formatDate(t.date)}
                          </span>
                          {formatMonthYear(t.date) ? (
                            <span className="mt-0.5 text-xs text-slate-500">
                              {formatMonthYear(t.date)}
                            </span>
                          ) : null}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={[
                            "inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold",
                            paidPill,
                          ].join(" ")}
                        >
                          Paid
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right text-slate-700">
                        <span className="font-semibold text-slate-900">
                          ${formatMoney(t.amount)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {t.note ? (
                          t.note
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </td>
                    </tr>
                  ))}

                  {!transactionsQuery.isLoading && tx.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-4 py-10 text-center">
                        <div className="text-sm font-semibold text-slate-900">
                          No transactions yet
                        </div>
                        <div className="mt-1 text-sm text-slate-600">
                          Add payments from the Projects page.
                        </div>
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : null}

      {mode === "client" ? (
        <>
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm ring-1 ring-slate-100/60 transition-shadow duration-200 ease-out hover:shadow-md motion-reduce:transition-none sm:p-6">
            {clientQuery.isLoading ? (
              <div className="text-sm text-slate-600">Loading client…</div>
            ) : clientQuery.isError ? (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {clientQuery.error?.message || "Failed to load client"}
              </div>
            ) : (
              <div>
                <div className="text-lg font-semibold text-slate-900">
                  {clientQuery.data?.name}
                </div>
                <div className="mt-1 text-sm text-slate-600">
                  Projects and payment transactions for this client.
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <div className="rounded-2xl border border-slate-200 bg-slate-50/60 px-4 py-3">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      Projects
                    </div>
                    <div className="mt-1 text-base font-semibold text-slate-900">
                      {(clientProjectsQuery.data ?? []).length}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-slate-50/60 px-4 py-3">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      Transactions
                    </div>
                    <div className="mt-1 text-base font-semibold text-slate-900">
                      {tx.length}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-slate-50/60 px-4 py-3">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      Total Paid
                    </div>
                    <div className="mt-1 text-base font-semibold text-slate-900">
                      ${formatMoney(txTotals.total)}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-slate-50/60 px-4 py-3">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      Country
                    </div>
                    <div className="mt-1 text-base font-semibold text-slate-900">
                      {clientQuery.data?.country
                        ? clientQuery.data.country
                        : "-"}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white shadow-sm ring-1 ring-slate-100/60 transition-shadow duration-200 ease-out hover:shadow-md motion-reduce:transition-none">
            <div className="border-b border-slate-200 p-5">
              <div className="text-base font-semibold text-slate-900">
                Client Projects
              </div>
              <div className="mt-1 text-sm text-slate-600">
                {(clientProjectsQuery.data ?? []).length} projects
              </div>
            </div>

            <div className="p-4 sm:p-5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {(clientProjectsQuery.data ?? []).map((p) => (
                  <div
                    key={p._id}
                    className="rounded-2xl border border-slate-200 bg-white p-4"
                  >
                    <div className="truncate text-sm font-semibold text-slate-900">
                      {p.name}
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <span
                        className={[
                          "inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold capitalize",
                          statusPill[p.status] || statusPill.pending,
                        ].join(" ")}
                      >
                        {p.status || "pending"}
                      </span>
                      <Link
                        to={`/transactions/project/${p._id}`}
                        className={`${btnSecondary} px-3 py-1.5 text-xs`}
                      >
                        View
                      </Link>
                    </div>

                    <div className="mt-4 grid grid-cols-3 gap-2">
                      <div className="rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2">
                        <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                          Amount
                        </div>
                        <div className="mt-1 text-sm font-semibold text-slate-900">
                          ${formatMoney(p.amount ?? 0)}
                        </div>
                      </div>
                      <div className="rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2">
                        <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                          Cleared
                        </div>
                        <div className="mt-1 text-sm font-semibold text-slate-900">
                          ${formatMoney(p.clearedAmount ?? 0)}
                        </div>
                      </div>
                      <div className="rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2">
                        <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                          Remaining
                        </div>
                        <div className="mt-1 text-sm font-semibold text-slate-900">
                          ${formatMoney(p.remainingAmount ?? 0)}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}

                {clientProjectsQuery.isLoading
                  ? Array.from({ length: 6 }).map((_, i) => (
                      <div
                        key={`cproj-sk-${i}`}
                        className="rounded-2xl border border-slate-200 bg-white p-4"
                      >
                        <div className="h-4 w-44 rounded bg-slate-100" />
                        <div className="mt-2 h-3 w-60 rounded bg-slate-100" />
                        <div className="mt-4 grid grid-cols-3 gap-2">
                          <div className="h-16 rounded-xl bg-slate-100" />
                          <div className="h-16 rounded-xl bg-slate-100" />
                          <div className="h-16 rounded-xl bg-slate-100" />
                        </div>
                      </div>
                    ))
                  : null}

                {!clientProjectsQuery.isLoading &&
                (clientProjectsQuery.data ?? []).length === 0 ? (
                  <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-6 text-center sm:col-span-2 lg:col-span-3">
                    <div className="text-sm font-semibold text-slate-900">
                      No projects found
                    </div>
                    <div className="mt-1 text-sm text-slate-600">
                      Create a project for this client from the Projects page.
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          </div>

          <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm ring-1 ring-slate-100/60 transition-shadow duration-200 ease-out hover:shadow-md motion-reduce:transition-none">
            <div className="border-b border-slate-200 p-5">
              <div className="text-base font-semibold text-slate-900">
                Client Transactions
              </div>
              <div className="mt-1 text-sm text-slate-600">
                {transactionsQuery.isFetching
                  ? "Refreshing…"
                  : `${tx.length} transactions`}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="border-b bg-slate-50 text-xs uppercase text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Project</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                    <th className="px-4 py-3">Note</th>
                  </tr>
                </thead>
                <tbody>
                  {transactionsQuery.isLoading
                    ? Array.from({ length: 6 }).map((_, i) => (
                        <tr
                          key={`txc-sk-${i}`}
                          className="border-b border-slate-100 last:border-b-0"
                        >
                          <td className="px-4 py-4">
                            <div className="h-4 w-24 rounded bg-slate-100" />
                          </td>
                          <td className="px-4 py-4">
                            <div className="h-4 w-40 rounded bg-slate-100" />
                          </td>
                          <td className="px-4 py-4">
                            <div className="h-4 w-16 rounded bg-slate-100" />
                          </td>
                          <td className="px-4 py-4 text-right">
                            <div className="ml-auto h-4 w-20 rounded bg-slate-100" />
                          </td>
                          <td className="px-4 py-4">
                            <div className="h-4 w-56 rounded bg-slate-100" />
                          </td>
                        </tr>
                      ))
                    : null}

                  {tx.map((t, idx) => (
                    <tr
                      key={t._id}
                      className={[
                        "border-b border-slate-100 last:border-b-0",
                        idx % 2 === 0 ? "bg-white" : "bg-slate-50/30",
                      ].join(" ")}
                    >
                      <td className="px-4 py-3 text-slate-700">
                        <div className="flex flex-col">
                          <span className="font-semibold text-slate-900">
                            {formatDate(t.date)}
                          </span>
                          {formatMonthYear(t.date) ? (
                            <span className="mt-0.5 text-xs text-slate-500">
                              {formatMonthYear(t.date)}
                            </span>
                          ) : null}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {t.project?.name ? (
                          <Link
                            to={`/transactions/project/${t.project._id}`}
                            className="font-semibold text-slate-900 hover:underline"
                          >
                            {t.project.name}
                          </Link>
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={[
                            "inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold",
                            paidPill,
                          ].join(" ")}
                        >
                          Paid
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right text-slate-700">
                        <span className="font-semibold text-slate-900">
                          ${formatMoney(t.amount)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {t.note ? (
                          t.note
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </td>
                    </tr>
                  ))}

                  {!transactionsQuery.isLoading && tx.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-10 text-center">
                        <div className="text-sm font-semibold text-slate-900">
                          No transactions yet
                        </div>
                        <div className="mt-1 text-sm text-slate-600">
                          Add payments from the Projects page.
                        </div>
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
