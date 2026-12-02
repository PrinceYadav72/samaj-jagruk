"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";

const CATEGORIES = [
  { value: "property", label: "Property" },
  { value: "criminal", label: "Criminal" },
  { value: "cheque_bounce", label: "Cheque Bounce" },
  { value: "consumer", label: "Consumer" },
  { value: "family", label: "Family" },
  { value: "contract", label: "Contract" },
  { value: "other", label: "Other" },
];

const ROLES = ["Plaintiff", "Defendant", "Complainant", "Accused", "Petitioner", "Respondent"];

export default function NewCasePage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0].value);
  const [role, setRole] = useState(ROLES[0]);
  const [state, setState] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const { case: created } = await api.createCase({ title, category, role, state });
      router.push(`/case/${created._id}/intake`);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-paper">
      <header className="border-b border-line bg-white">
        <div className="max-w-2xl mx-auto px-6 py-5">
          <Link href="/dashboard" className="font-display text-lg">
            Case<span className="text-brass italic">Companion</span>
          </Link>
        </div>
      </header>

      <section className="max-w-2xl mx-auto px-6 py-12">
        <h1 className="font-display text-3xl mb-2">Let's start your case</h1>
        <p className="text-sm text-ink/60 mb-8">
          A few basics, then I'll ask you the rest one question at a time —
          just like a police report or magistrate would, so nothing important gets missed.
        </p>

        <form onSubmit={handleSubmit} className="bg-white border border-line rounded-seal p-8 space-y-5">
          <div>
            <label className="block text-xs uppercase tracking-widest text-ink/50 mb-1">
              Give this case a short title
            </label>
            <input
              required
              placeholder="e.g. Property dispute — Sector 12"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full border border-line rounded-seal px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brass"
            />
          </div>

          <div>
            <label className="block text-xs uppercase tracking-widest text-ink/50 mb-1">
              What's this case about?
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full border border-line rounded-seal px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brass"
            >
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs uppercase tracking-widest text-ink/50 mb-1">
              Your role
            </label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full border border-line rounded-seal px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brass"
            >
              {ROLES.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs uppercase tracking-widest text-ink/50 mb-1">
              State
            </label>
            <input
              required
              placeholder="e.g. Uttar Pradesh"
              value={state}
              onChange={(e) => setState(e.target.value)}
              className="w-full border border-line rounded-seal px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brass"
            />
          </div>

          {error && <p className="text-sm text-rust">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="bg-ink text-paper px-6 py-2.5 rounded-seal text-sm hover:bg-brass transition-colors disabled:opacity-60"
          >
            {loading ? "Starting..." : "Start guided intake"}
          </button>
        </form>
      </section>
    </main>
  );
}
