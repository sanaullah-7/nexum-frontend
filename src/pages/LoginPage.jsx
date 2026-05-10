import { useMemo, useState } from "react";
import logoUrl from "../assets/nexumlogo.svg";

const STATIC_EMAIL = "nexum@gmail.com";
const STATIC_PASSWORD = "@Anees20";

export default function LoginPage({ onLoggedIn }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const canSubmit = useMemo(() => email.trim() && password, [email, password]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!canSubmit) return;

    try {
      setIsSubmitting(true);
      const normalizedEmail = email.trim().toLowerCase();
      const normalizedStaticEmail = STATIC_EMAIL.trim().toLowerCase();

      if (
        normalizedEmail !== normalizedStaticEmail ||
        password !== STATIC_PASSWORD
      ) {
        setError("Invalid email or password");
        return;
      }

      onLoggedIn({
        token: "static-demo-token",
        user: { email: normalizedStaticEmail, role: "admin" },
      });
    } catch (err) {
      setError(err?.message || "Login failed");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="relative isolate min-h-screen overflow-hidden bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-slate-100">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-28 left-1/2 h-[34rem] w-[34rem] -translate-x-1/2 rounded-full bg-brand/35 blur-3xl" />
        <div className="absolute -bottom-52 -left-32 h-[30rem] w-[30rem] rounded-full bg-brand/20 blur-3xl" />
        <div className="absolute -right-32 top-1/3 h-[28rem] w-[28rem] rounded-full bg-brand/25 blur-3xl" />
      </div>

      <div className="mx-auto flex min-h-screen max-w-6xl items-center justify-center px-6 py-12">
        <div className="grid w-full max-w-5xl grid-cols-1 overflow-hidden rounded-3xl border border-white/10 bg-white/5 shadow-2xl shadow-black/30 backdrop-blur lg:grid-cols-2">
          {/* Brand / Image panel */}
          <div className="relative block border-b border-white/10 lg:border-b-0">
            <div className="absolute inset-0 bg-gradient-to-br from-brand/25 via-transparent to-transparent" />
            <div className="absolute inset-0">
              <img
                src={logoUrl}
                alt=""
                className="absolute left-1/2 top-1/2 w-[32rem] max-w-none -translate-x-1/2 -translate-y-1/2 opacity-[0.14] blur-[0.5px] lg:w-[34rem]"
              />
            </div>

            <div className="relative flex h-full flex-col justify-between p-7 sm:p-10">
              <div>
                <div className="inline-flex items-center gap-3 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs text-slate-200">
                  <span className="h-2 w-2 rounded-full bg-brand" />
                  ERP Platform
                </div>

                <h2 className="mt-6 text-3xl font-semibold tracking-tight sm:text-4xl">
                  Manage clients.
                  <span className="block text-brand">Track projects.</span>
                </h2>

                <p className="mt-4 max-w-sm text-sm leading-6 text-slate-300">
                  ERPNexum helps you keep client, project, and payment
                  information organized in one place.
                </p>

                <div className="mt-6 grid max-w-sm grid-cols-1 gap-2 text-xs text-slate-300 sm:text-sm">
                  <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2">
                    Centralized client records
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2">
                    Project + payment tracking
                  </div>
                </div>
              </div>

              <div className="hidden text-xs text-slate-400 lg:block">
                Use your admin credentials to sign in.
              </div>
            </div>
          </div>

          {/* Form panel */}
          <div className="relative bg-white/95 p-6 text-slate-900 sm:p-10">
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-brand/10 blur-3xl" />
            </div>

            <div className="flex flex-col items-center text-center">
              <img src={logoUrl} alt="Nexum" className="h-11 w-auto" />
              <h1 className="mt-6 text-3xl font-semibold tracking-tight">
                Welcome back
              </h1>
              <p className="mt-2 text-sm text-slate-600">
                Sign in to continue to{" "}
                <span className="font-medium text-slate-800">ERPNexum</span>
              </p>
            </div>

            <form onSubmit={handleSubmit} className="relative mt-8">
              <div className="absolute inset-x-0 -top-3 h-1 rounded-full bg-gradient-to-r from-brand via-brand/90 to-brand/60" />

              <label className="block text-sm font-medium text-slate-700">
                Email
                <input
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  type="email"
                  autoFocus
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? "login-error" : undefined}
                  className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-brand/70 focus:ring-4 focus:ring-brand/25"
                  placeholder="admin@example.com"
                  autoComplete="username"
                />
              </label>

              <label className="mt-4 block text-sm font-medium text-slate-700">
                Password
                <div className="relative mt-2">
                  <input
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    type={showPassword ? "text" : "password"}
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? "login-error" : undefined}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 pr-20 text-sm outline-none transition focus:border-brand/70 focus:ring-4 focus:ring-brand/25"
                    placeholder="••••••••"
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 focus:outline-none focus:ring-4 focus:ring-brand/20"
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </label>

              {error ? (
                <div
                  id="login-error"
                  role="alert"
                  className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700"
                >
                  {error}
                </div>
              ) : null}

              <button
                type="submit"
                disabled={!canSubmit || isSubmitting}
                className="mt-6 inline-flex w-full items-center justify-center rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-slate-950 shadow-sm transition hover:opacity-95 focus:outline-none focus:ring-4 focus:ring-brand/30 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? (
                  <span className="inline-flex items-center gap-2">
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-950/40 border-t-slate-950" />
                    Signing in…
                  </span>
                ) : (
                  "Sign in"
                )}
              </button>

              <p className="mt-6 text-center text-xs text-slate-400">
                © {new Date().getFullYear()} Nexum Technology
              </p>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
