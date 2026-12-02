"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { adminApi } from "@/lib/adminApi";

export default function AdminDashboardPage() {
  const router = useRouter();
  const [stats, setStats] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [cases, setCases] = useState<any[]>([]);
  const [tab, setTab] = useState<"overview" | "users" | "cases">("overview");
  const [caseSearch, setCaseSearch] = useState("");
  const [selectedCase, setSelectedCase] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("adminToken");
    if (!token) {
      router.push("/admin/login");
      return;
    }
    Promise.all([adminApi.getStats(), adminApi.listUsers(), adminApi.listCases()])
      .then(([s, u, c]) => {
        setStats(s);
        setUsers(u.users);
        setCases(c.cases);
      })
      .catch(() => router.push("/admin/login"))
      .finally(() => setLoading(false));
  }, [router]);

  async function searchCases() {
    const { cases } = await adminApi.listCases({ search: caseSearch });
    setCases(cases);
  }

  async function openCase(caseId: string) {
    const data = await adminApi.getCaseFull(caseId);
    setSelectedCase(data);
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-paper flex items-center justify-center">
        <p className="text-sm text-ink/50">Loading admin data...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-paper">
      <header className="bg-ink text-paper">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <p className="font-display text-lg">
            Case<span className="text-brass italic">Companion</span>{" "}
            <span className="text-paper/40 text-sm not-italic">admin</span>
          </p>
          <button
            onClick={() => {
              localStorage.removeItem("adminToken");
              router.push("/admin/login");
            }}
            className="text-sm text-paper/60 hover:text-brass"
          >
            Log out
          </button>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-6 py-8">
        <nav className="flex gap-6 border-b border-line mb-8 text-sm">
          {(["overview", "users", "cases"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`pb-3 border-b-2 -mb-px capitalize ${
                tab === t ? "border-brass text-ink" : "border-transparent text-ink/50"
              }`}
            >
              {t}
            </button>
          ))}
        </nav>

        {tab === "overview" && stats && (
          <div className="grid md:grid-cols-3 gap-5">
            <StatCard label="Total users" value={stats.totalUsers} />
            <StatCard label="Total cases" value={stats.totalCases} />
            <StatCard
              label="Cases by status"
              value={stats.casesByStatus.map((s: any) => `${s._id}: ${s.count}`).join(" · ") || "—"}
              small
            />
            <div className="md:col-span-3 bg-white border border-line rounded-seal p-6">
              <p className="text-xs uppercase tracking-widest text-ink/40 mb-4">Recent activity</p>
              <ul className="space-y-2 text-sm">
                {stats.recentActivity.map((a: any) => (
                  <li key={a._id} className="flex justify-between text-ink/70">
                    <span>
                      {a.userId?.name || "Unknown"} — {a.action.replace(/_/g, " ")}
                    </span>
                    <span className="text-ink/40 text-xs">
                      {new Date(a.createdAt).toLocaleString()}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {tab === "users" && (
          <div className="bg-white border border-line rounded-seal overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-paper text-xs uppercase tracking-widest text-ink/40">
                <tr>
                  <th className="text-left px-4 py-3">Name</th>
                  <th className="text-left px-4 py-3">Email</th>
                  <th className="text-left px-4 py-3">Cases</th>
                  <th className="text-left px-4 py-3">Joined</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u._id} className="border-t border-line">
                    <td className="px-4 py-3">{u.name}</td>
                    <td className="px-4 py-3 text-ink/60">{u.email}</td>
                    <td className="px-4 py-3">{u.caseCount}</td>
                    <td className="px-4 py-3 text-ink/40">{new Date(u.createdAt).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === "cases" && (
          <div>
            <div className="flex gap-2 mb-4">
              <input
                placeholder="Search by case ID or title..."
                value={caseSearch}
                onChange={(e) => setCaseSearch(e.target.value)}
                className="flex-1 border border-line rounded-seal px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brass"
              />
              <button
                onClick={searchCases}
                className="bg-ink text-paper px-4 py-2 rounded-seal text-sm hover:bg-brass transition-colors"
              >
                Search
              </button>
            </div>

            <div className="bg-white border border-line rounded-seal overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-paper text-xs uppercase tracking-widest text-ink/40">
                  <tr>
                    <th className="text-left px-4 py-3">Case ID</th>
                    <th className="text-left px-4 py-3">Title</th>
                    <th className="text-left px-4 py-3">Category</th>
                    <th className="text-left px-4 py-3">Status</th>
                    <th className="text-left px-4 py-3">User</th>
                  </tr>
                </thead>
                <tbody>
                  {cases.map((c) => (
                    <tr
                      key={c._id}
                      onClick={() => openCase(c.caseId)}
                      className="border-t border-line cursor-pointer hover:bg-paper"
                    >
                      <td className="px-4 py-3 font-mono text-xs">{c.caseId}</td>
                      <td className="px-4 py-3">{c.title}</td>
                      <td className="px-4 py-3">{c.category}</td>
                      <td className="px-4 py-3">{c.status}</td>
                      <td className="px-4 py-3 text-ink/60">{c.userId?.email}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {selectedCase && (
              <div className="mt-6 bg-white border border-line rounded-seal p-6">
                <div className="flex items-center justify-between mb-4">
                  <p className="font-display text-lg">{selectedCase.case.caseId}</p>
                  <button onClick={() => setSelectedCase(null)} className="text-sm text-ink/50">
                    Close ✕
                  </button>
                </div>
                <pre className="text-xs bg-paper border border-line rounded-seal p-4 overflow-auto max-h-96">
                  {JSON.stringify(selectedCase, null, 2)}
                </pre>
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
}

function StatCard({ label, value, small }: { label: string; value: any; small?: boolean }) {
  return (
    <div className="bg-white border border-line rounded-seal p-6">
      <p className="text-xs uppercase tracking-widest text-ink/40 mb-2">{label}</p>
      <p className={small ? "text-sm" : "font-display text-3xl"}>{value}</p>
    </div>
  );
}
