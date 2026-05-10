const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "https://nexum-backend-erp-yudt.vercel.app";

function normalizeToken(token) {
  if (typeof token !== "string") return undefined;
  const trimmed = token.trim();
  if (!trimmed) return undefined;
  if (trimmed === "null" || trimmed === "undefined") return undefined;
  return trimmed;
}

async function request(path, { token, method = "GET", body } = {}) {
  const headers = { "Content-Type": "application/json" };
  const safeToken = normalizeToken(token);
  if (safeToken) headers.Authorization = `Bearer ${safeToken}`;

  const res = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const payload = await res.json().catch(() => null);

  if (!res.ok) {
    const message =
      payload?.error || payload?.message || `Request failed (${res.status})`;
    const err = new Error(message);
    err.status = res.status;
    err.payload = payload;
    throw err;
  }

  return payload;
}

export async function login(email, password) {
  const json = await request("/api/auth/login", {
    method: "POST",
    body: { email, password },
  });
  return json.data;
}

export async function listClients(token) {
  const json = await request("/api/clients", { token });
  return json.data;
}

export async function getClient(token, id) {
  const json = await request(`/api/clients/${id}`, { token });
  return json.data;
}

export async function createClient(token, client) {
  const json = await request("/api/clients", {
    token,
    method: "POST",
    body: client,
  });
  return json.data;
}

export async function updateClient(token, id, client) {
  const json = await request(`/api/clients/${id}`, {
    token,
    method: "PUT",
    body: client,
  });
  return json.data;
}

export async function deleteClient(token, id) {
  const json = await request(`/api/clients/${id}`, { token, method: "DELETE" });
  return json.data;
}

export async function listProjects(token, { status, clientId } = {}) {
  const params = new URLSearchParams();
  if (status) params.set("status", status);
  if (clientId) params.set("clientId", clientId);
  const qs = params.toString() ? `?${params.toString()}` : "";
  const json = await request(`/api/projects${qs}`, { token });
  return json.data;
}

export async function getProject(token, id) {
  const json = await request(`/api/projects/${id}`, { token });
  return json.data;
}

export async function createProject(token, project) {
  const json = await request("/api/projects", {
    token,
    method: "POST",
    body: project,
  });
  return json.data;
}

export async function updateProject(token, id, project) {
  const json = await request(`/api/projects/${id}`, {
    token,
    method: "PUT",
    body: project,
  });
  return json.data;
}

export async function updateProjectStatus(token, id, status) {
  const json = await request(`/api/projects/${id}/status`, {
    token,
    method: "PUT",
    body: { status },
  });
  return json.data;
}

export async function deleteProject(token, id) {
  const json = await request(`/api/projects/${id}`, {
    token,
    method: "DELETE",
  });
  return json.data;
}

export async function createProjectTransaction(token, projectId, tx) {
  const json = await request(`/api/projects/${projectId}/transactions`, {
    token,
    method: "POST",
    body: tx,
  });
  return json.data;
}

export async function listTransactions(token, { projectId, clientId } = {}) {
  const params = new URLSearchParams();
  if (projectId) params.set("projectId", projectId);
  if (clientId) params.set("clientId", clientId);
  const qs = params.toString() ? `?${params.toString()}` : "";
  const json = await request(`/api/transactions${qs}`, { token });
  return json.data;
}

// Employees
export async function listEmployees(token) {
  const json = await request("/api/employees", { token });
  return json.data;
}

export async function getEmployee(token, id) {
  const json = await request(`/api/employees/${id}`, { token });
  return json.data;
}

export async function createEmployee(token, employee) {
  const json = await request("/api/employees", {
    token,
    method: "POST",
    body: employee,
  });
  return json.data;
}

export async function updateEmployee(token, id, employee) {
  const json = await request(`/api/employees/${id}`, {
    token,
    method: "PUT",
    body: employee,
  });
  return json.data;
}

export async function deleteEmployee(token, id) {
  const json = await request(`/api/employees/${id}`, {
    token,
    method: "DELETE",
  });
  return json.data;
}

export async function createEmployeeSalaryTransaction(token, employeeId, tx) {
  const json = await request(
    `/api/employees/${employeeId}/salary-transactions`,
    {
      token,
      method: "POST",
      body: tx,
    },
  );
  return json.data;
}

export async function listSalaryTransactions(token, { employeeId } = {}) {
  const params = new URLSearchParams();
  if (employeeId) params.set("employeeId", employeeId);
  const qs = params.toString() ? `?${params.toString()}` : "";
  const json = await request(`/api/salary-transactions${qs}`, { token });
  return json.data;
}

// Profit & Loss
export async function getProfitLossSummary(token, { month } = {}) {
  const params = new URLSearchParams();
  if (month) params.set("month", month);
  const qs = params.toString() ? `?${params.toString()}` : "";
  const json = await request(`/api/profit-loss${qs}`, { token });
  return json.data;
}

// Expenses
export async function listExpenses(token, { month } = {}) {
  const params = new URLSearchParams();
  if (month) params.set("month", month);
  const qs = params.toString() ? `?${params.toString()}` : "";
  const json = await request(`/api/expenses${qs}`, { token });
  return json.data;
}

export async function createExpense(token, expense) {
  const json = await request("/api/expenses", {
    token,
    method: "POST",
    body: expense,
  });
  return json.data;
}

export async function deleteExpense(token, id) {
  const json = await request(`/api/expenses/${id}`, {
    token,
    method: "DELETE",
  });
  return json.data;
}

export async function upsertExpenseLimit(token, monthKey, limit) {
  const json = await request(`/api/expense-limits/${monthKey}`, {
    token,
    method: "PUT",
    body: { limit },
  });
  return json.data;
}
