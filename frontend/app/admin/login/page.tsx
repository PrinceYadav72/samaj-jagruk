"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { adminApi } from "@/lib/adminApi";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const data = await adminApi.login({ email, password });
      localStorage.setItem("adminToken", data.token);
      router.push("/admin/dashboard");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-ink flex items-center justify-center px-6">
      <div className="w-full max-w-sm">
        <p className="font-display text-lg text-paper text-center mb-10">
          Case<span className="text-brass italic">Companion</span>{" "}
          <span className="text-paper/40 text-sm not-italic">admin</span>
        </p>
        <div className="bg-paper border border-line rounded-seal p-8">
          <h1 className="font-display text-2xl mb-1">Admin sign-in</h1>
          <p className="text-sm text-ink/60 mb-6">Restricted access.</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs uppercase tracking-widest text-ink/50 mb-1">
                Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full border border-line rounded-seal px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brass"
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-widest text-ink/50 mb-1">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full border border-line rounded-seal px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brass"
              />
            </div>
            {error && <p className="text-sm text-rust">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-ink text-paper py-2.5 rounded-seal text-sm hover:bg-brass transition-colors disabled:opacity-60"
            >
              {loading ? "Signing in..." : "Sign in"}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
