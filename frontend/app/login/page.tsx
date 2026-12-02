"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";

export default function LoginPage() {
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
      const data = await api.login({ email, password });
      localStorage.setItem("token", data.token);
      router.push("/dashboard");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-paper flex items-center justify-center px-6">
      <div className="w-full max-w-sm">
        <Link href="/" className="font-display text-lg block mb-10 text-center">
          Case<span className="text-brass italic">Companion</span>
        </Link>
        <div className="bg-white border border-line rounded-seal p-8">
          <h1 className="font-display text-2xl mb-1">Welcome back</h1>
          <p className="text-sm text-ink/60 mb-6">Log in to your case file.</p>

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
              {loading ? "Logging in..." : "Log in"}
            </button>
          </form>

          <p className="text-sm text-ink/60 mt-6 text-center">
            New here?{" "}
            <Link href="/register" className="text-brass underline underline-offset-4">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
