"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";

type Case = {
  _id: string;
  title: string;
  caseType: string;
  role: string;
  status: string;
};

export default function DashboardPage() {
  const router = useRouter();
  const [cases, setCases] = useState<Case[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      router.push("/login");
      return;
    }
    api
      .getCases()
      .then((data) => setCases(data.cases || []))
      .catch(() => setCases([]))
      .finally(() => setLoading(false));
  }, [router]);

  return (
    <main className="min-h-screen bg-paper">
      <header className="border-b border-line bg-white">
        <div className="max-w-5xl mx-auto px-6 py-5 flex items-center justify-between">
          <Link href="/" className="font-display text-lg">
            Case<span className="text-brass italic">Companion</span>
          </Link>
          <button
            onClick={() => {
              localStorage.removeItem("token");
              router.push("/login");
            }}
            className="text-sm text-ink/60 hover:text-brass"
          >
            Log out
          </button>
        </div>
      </header>

      <section className="max-w-5xl mx-auto px-6 py-12">
        <div className="flex items-center justify-between mb-8">
          <h1 className="font-display text-3xl">My cases</h1>
          <Link
            href="/case/new"
            className="bg-ink text-paper px-5 py-2.5 rounded-seal text-sm hover:bg-brass transition-colors"
          >
            + New case
          </Link>
        </div>

        {loading ? (
          <p className="text-sm text-ink/50">Loading your cases...</p>
        ) : cases.length === 0 ? (
          <div className="border border-dashed border-line rounded-seal p-12 text-center">
            <p className="font-display text-lg mb-2">No cases yet</p>
            <p className="text-sm text-ink/60 mb-6">
              Create your first case and upload your documents to get started.
            </p>
            <Link
              href="/case/new"
              className="inline-block bg-ink text-paper px-5 py-2.5 rounded-seal text-sm hover:bg-brass transition-colors"
            >
              Create a case
            </Link>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-5">
            {cases.map((c) => (
              <div
                key={c._id}
                className="bg-white border border-line rounded-seal p-6 hover:border-brass transition-colors"
              >
                <p className="text-xs uppercase tracking-widest text-ink/40 mb-2">
                  {c.caseType}
                </p>
                <p className="font-display text-lg mb-1">{c.title}</p>
                <p className="text-sm text-ink/60 mb-4">Role: {c.role}</p>
                <span className="text-xs text-sage">{c.status || "In progress"}</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
