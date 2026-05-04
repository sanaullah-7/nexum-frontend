import { useEffect, useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import AppShell from "./components/AppShell";
import ClientsPage from "./pages/ClientsPage";
import ProjectsPage from "./pages/ProjectsPage";
import TransactionsPage from "./pages/TransactionsPage";
import EmployeesPage from "./pages/EmployeesPage";
import EmployeeDetailPage from "./pages/EmployeeDetailPage";
import ProfitLossPage from "./pages/ProfitLossPage";
import LoginPage from "./pages/LoginPage";

const STORAGE_KEY = "erpnexum_token_v1";

function RequireAuth({ token, children }) {
  if (!token) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  const [token, setToken] = useState(null);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) setToken(saved);
  }, []);

  function handleLoggedIn(data) {
    localStorage.setItem(STORAGE_KEY, data.token);
    setToken(data.token);
  }

  function handleLogout() {
    localStorage.removeItem(STORAGE_KEY);
    setToken(null);
  }

  return (
    <Routes>
      <Route
        path="/login"
        element={
          token ? (
            <Navigate to="/clients" replace />
          ) : (
            <LoginPage onLoggedIn={handleLoggedIn} />
          )
        }
      />

      <Route
        path="/clients"
        element={
          <RequireAuth token={token}>
            <AppShell onLogout={handleLogout}>
              <ClientsPage token={token} />
            </AppShell>
          </RequireAuth>
        }
      />

      <Route
        path="/projects"
        element={
          <RequireAuth token={token}>
            <AppShell onLogout={handleLogout}>
              <ProjectsPage token={token} />
            </AppShell>
          </RequireAuth>
        }
      />

      <Route
        path="/transactions"
        element={
          <RequireAuth token={token}>
            <AppShell onLogout={handleLogout}>
              <TransactionsPage token={token} />
            </AppShell>
          </RequireAuth>
        }
      />

      <Route
        path="/transactions/project/:projectId"
        element={
          <RequireAuth token={token}>
            <AppShell onLogout={handleLogout}>
              <TransactionsPage token={token} />
            </AppShell>
          </RequireAuth>
        }
      />

      <Route
        path="/transactions/client/:clientId"
        element={
          <RequireAuth token={token}>
            <AppShell onLogout={handleLogout}>
              <TransactionsPage token={token} />
            </AppShell>
          </RequireAuth>
        }
      />

      <Route
        path="/employees"
        element={
          <RequireAuth token={token}>
            <AppShell onLogout={handleLogout}>
              <EmployeesPage token={token} />
            </AppShell>
          </RequireAuth>
        }
      />

      <Route
        path="/employees/:id"
        element={
          <RequireAuth token={token}>
            <AppShell onLogout={handleLogout}>
              <EmployeeDetailPage token={token} />
            </AppShell>
          </RequireAuth>
        }
      />

      <Route
        path="/profit-loss"
        element={
          <RequireAuth token={token}>
            <AppShell onLogout={handleLogout}>
              <ProfitLossPage token={token} />
            </AppShell>
          </RequireAuth>
        }
      />

      <Route
        path="/"
        element={<Navigate to={token ? "/clients" : "/login"} replace />}
      />

      <Route
        path="*"
        element={<Navigate to={token ? "/clients" : "/login"} replace />}
      />
    </Routes>
  );
}
