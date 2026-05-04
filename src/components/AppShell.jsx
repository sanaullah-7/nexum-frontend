import { NavLink } from "react-router-dom";
import logoUrl from "../assets/nexumlogo.svg";

function IconClients(props) {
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
      <path d="M16 11a4 4 0 1 0-8 0" />
      <path d="M12 15c-4.418 0-8 2.239-8 5v1h16v-1c0-2.761-3.582-5-8-5Z" />
      <path d="M12 11a4 4 0 0 0 0-8" />
    </svg>
  );
}

function IconProjects(props) {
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
      <path d="M10 4h10a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H10" />
      <path d="M2 6a2 2 0 0 1 2-2h6v16H4a2 2 0 0 1-2-2V6Z" />
      <path d="M6 8h2" />
      <path d="M6 12h2" />
      <path d="M6 16h2" />
    </svg>
  );
}

function IconTransactions(props) {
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
      <path d="M6 2h12v4H6z" />
      <path d="M6 6h12v16H6z" />
      <path d="M9 10h6" />
      <path d="M9 14h6" />
      <path d="M9 18h6" />
    </svg>
  );
}

function IconEmployees(props) {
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
      <path d="M16 11a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z" />
      <path d="M4 20c0-3.314 3.582-6 8-6s8 2.686 8 6" />
      <path d="M18 8h4" />
      <path d="M20 6v4" />
    </svg>
  );
}

function IconProfitLoss(props) {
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
      <path d="M4 19V5" />
      <path d="M4 19h16" />
      <path d="M7 15l3-4 3 2 4-6" />
      <path d="M17 7h3v3" />
    </svg>
  );
}

export default function AppShell({ onLogout, children }) {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 lg:grid lg:grid-cols-[19rem_1fr]">
      <aside className="border-b border-slate-200 bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-slate-100 lg:min-h-screen lg:border-b-0 lg:border-r lg:border-slate-800">
        <div className="flex items-center justify-between gap-3 px-5 py-4 lg:py-6">
          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-white/10 p-2 ring-1 ring-white/10">
              <img src={logoUrl} alt="Nexum" className="h-6 w-auto" />
            </div>
            <div>
              <div className="text-sm font-semibold leading-5 tracking-wide">
                ERP<span className="text-brand">Nexum</span>
              </div>
              <div className="text-xs text-slate-300">Admin Console</div>
            </div>
          </div>

          <button
            onClick={onLogout}
            className="inline-flex items-center justify-center rounded-xl bg-brand px-3 py-2 text-xs font-semibold text-slate-950 hover:opacity-95 focus:outline-none focus:ring-4 focus:ring-brand/25"
          >
            Logout
          </button>
        </div>

        <nav className="px-3 pb-4">
          <div className="px-2 pb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-300/90">
            Navigation
          </div>

          <NavLink
            to="/clients"
            className={({ isActive }) =>
              [
                "group flex items-center justify-between rounded-2xl px-3 py-2.5 text-sm font-semibold transition focus:outline-none focus:ring-4 focus:ring-brand/20",
                isActive
                  ? "bg-white/10 text-white ring-1 ring-brand/30"
                  : "text-slate-200/90 hover:bg-white/5 hover:text-white",
              ].join(" ")
            }
          >
            <span className="flex items-center gap-2">
              <IconClients className="h-4 w-4 opacity-90" />
              <span>Clients</span>
            </span>
          </NavLink>

          <NavLink
            to="/projects"
            className={({ isActive }) =>
              [
                "group mt-2 flex items-center justify-between rounded-2xl px-3 py-2.5 text-sm font-semibold transition focus:outline-none focus:ring-4 focus:ring-brand/20",
                isActive
                  ? "bg-white/10 text-white ring-1 ring-brand/30"
                  : "text-slate-200/90 hover:bg-white/5 hover:text-white",
              ].join(" ")
            }
          >
            <span className="flex items-center gap-2">
              <IconProjects className="h-4 w-4 opacity-90" />
              <span>Projects</span>
            </span>
          </NavLink>

          <NavLink
            to="/transactions"
            className={({ isActive }) =>
              [
                "group mt-2 flex items-center justify-between rounded-2xl px-3 py-2.5 text-sm font-semibold transition focus:outline-none focus:ring-4 focus:ring-brand/20",
                isActive
                  ? "bg-white/10 text-white ring-1 ring-brand/30"
                  : "text-slate-200/90 hover:bg-white/5 hover:text-white",
              ].join(" ")
            }
          >
            <span className="flex items-center gap-2">
              <IconTransactions className="h-4 w-4 opacity-90" />
              <span>Transactions</span>
            </span>
          </NavLink>

          <NavLink
            to="/employees"
            className={({ isActive }) =>
              [
                "group mt-2 flex items-center justify-between rounded-2xl px-3 py-2.5 text-sm font-semibold transition focus:outline-none focus:ring-4 focus:ring-brand/20",
                isActive
                  ? "bg-white/10 text-white ring-1 ring-brand/30"
                  : "text-slate-200/90 hover:bg-white/5 hover:text-white",
              ].join(" ")
            }
          >
            <span className="flex items-center gap-2">
              <IconEmployees className="h-4 w-4 opacity-90" />
              <span>Employees</span>
            </span>
          </NavLink>

          <NavLink
            to="/profit-loss"
            className={({ isActive }) =>
              [
                "group mt-2 flex items-center justify-between rounded-2xl px-3 py-2.5 text-sm font-semibold transition focus:outline-none focus:ring-4 focus:ring-brand/20",
                isActive
                  ? "bg-white/10 text-white ring-1 ring-brand/30"
                  : "text-slate-200/90 hover:bg-white/5 hover:text-white",
              ].join(" ")
            }
          >
            <span className="flex items-center gap-2">
              <IconProfitLoss className="h-4 w-4 opacity-90" />
              <span>Profit &amp; Loss</span>
            </span>
          </NavLink>

          <div className="mt-4 rounded-2xl bg-gradient-to-br from-brand/20 via-white/5 to-white/0 px-4 py-3 ring-1 ring-white/10">
            <div className="text-xs font-semibold text-white">Tip</div>
            <div className="mt-1 text-xs leading-5 text-slate-200/80">
              Use the form to add clients, then edit or delete from the list.
            </div>
          </div>
        </nav>
      </aside>

      <main className="min-w-0">
        <div className="mx-auto w-full max-w-6xl px-6 py-6 lg:py-10">{children}</div>
      </main>
    </div>
  );
}
