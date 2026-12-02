const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

async function adminRequest(path: string, options: RequestInit = {}) {
  const token = typeof window !== "undefined" ? localStorage.getItem("adminToken") : null;

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || "Something went wrong");
  }
  return data;
}

export const adminApi = {
  login: (payload: { email: string; password: string }) =>
    adminRequest("/api/admin/login", { method: "POST", body: JSON.stringify(payload) }),

  getStats: () => adminRequest("/api/admin/stats"),

  listUsers: (search?: string) =>
    adminRequest(`/api/admin/users${search ? `?search=${encodeURIComponent(search)}` : ""}`),

  getUserDetail: (userId: string) => adminRequest(`/api/admin/users/${userId}`),

  listCases: (params?: { status?: string; category?: string; search?: string }) => {
    const qs = params
      ? "?" +
        Object.entries(params)
          .filter(([, v]) => v)
          .map(([k, v]) => `${k}=${encodeURIComponent(v as string)}`)
          .join("&")
      : "";
    return adminRequest(`/api/admin/cases${qs}`);
  },

  getCaseFull: (caseId: string) => adminRequest(`/api/admin/cases/${caseId}`),
};
