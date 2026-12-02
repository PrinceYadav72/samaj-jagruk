const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

async function request(path: string, options: RequestInit = {}) {
  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;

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

export const api = {
  register: (payload: { name: string; email: string; password: string }) =>
    request("/api/auth/register", { method: "POST", body: JSON.stringify(payload) }),

  login: (payload: { email: string; password: string }) =>
    request("/api/auth/login", { method: "POST", body: JSON.stringify(payload) }),

  getCases: () => request("/api/cases"),

  getCase: (id: string) => request(`/api/cases/${id}`),

  // Stage-A basics only — intake wizard fills in the rest via updateIntake
  createCase: (payload: { title: string; category: string; role: string; state: string }) =>
    request("/api/cases", {
      method: "POST",
      body: JSON.stringify({ title: payload.title, category: payload.category, role: payload.role, state: payload.state }),
    }),

  // Incremental save — call after every answered question, not just at the end
  updateIntake: (caseId: string, patch: Record<string, any>) =>
    request(`/api/cases/${caseId}/intake`, { method: "PATCH", body: JSON.stringify(patch) }),

  // Cheap path — Gemini Flash, no documents/OCR/retrieval. Only call this
  // when the user explicitly clicks "Generate Quick Brief".
  generateQuickBrief: (caseId: string) =>
    request(`/api/cases/${caseId}/quick-brief`, { method: "POST" }),

  uploadDocument: async (caseId: string, file: File, documentType: string) => {
    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
    const form = new FormData();
    form.append("file", file);
    form.append("documentType", documentType);

    const res = await fetch(`${API_BASE}/api/cases/${caseId}/documents`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message || "Upload failed");
    return data;
  },

  getDocuments: (caseId: string) => request(`/api/cases/${caseId}/documents`),

  deleteDocument: (caseId: string, documentId: string) =>
    request(`/api/cases/${caseId}/documents/${documentId}`, { method: "DELETE" }),

  // Expensive path — credit-gated, OCR + RAG + citation verification.
  // Only call when the user explicitly clicks "Start Deep Analysis".
  startDeepAnalysis: (caseId: string) =>
    request(`/api/cases/${caseId}/deep-analysis`, { method: "POST" }),

  getAnalysis: (caseId: string) => request(`/api/cases/${caseId}/analysis`),

  deleteCase: (id: string) => request(`/api/cases/${id}`, { method: "DELETE" }),

  addVoiceNote: (
    caseId: string,
    payload: { storageUrl: string; durationSeconds?: number; language?: string; linkedQuestionKey?: string }
  ) => request(`/api/cases/${caseId}/voice-notes`, { method: "POST", body: JSON.stringify(payload) }),

  getVoiceNotes: (caseId: string) => request(`/api/cases/${caseId}/voice-notes`),
};
