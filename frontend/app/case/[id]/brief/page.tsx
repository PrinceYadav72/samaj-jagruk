"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";

export default function QuickBriefPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [caseDoc, setCaseDoc] = useState<any>(null);
  const [brief, setBrief] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .getCase(id)
      .then(({ case: c }) => {
        setCaseDoc(c);
        if (c.quickBrief?.data) {
          setBrief(c.quickBrief.data);
          setLoading(false);
        } else {
          runGeneration();
        }
      })
      .catch(() => router.push("/dashboard"))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function runGeneration() {
    setGenerating(true);
    setError("");
    try {
      const { quickBrief } = await api.generateQuickBrief(id);
      setBrief(quickBrief.data);
    } catch (err: any) {
      setError(err.message || "Could not generate the brief. Please try again.");
    } finally {
      setGenerating(false);
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-paper">
      <header className="border-b border-line bg-white">
        <div className="max-w-3xl mx-auto px-6 py-5 flex items-center justify-between">
          <Link href="/dashboard" className="font-display text-lg">
            Case<span className="text-brass italic">Companion</span>
          </Link>
          <span className="text-xs text-ink/50">{caseDoc?.caseId}</span>
        </div>
      </header>

      <section className="max-w-3xl mx-auto px-6 py-12">
        <h1 className="font-display text-3xl mb-2">Your Quick Brief</h1>
        <p className="text-sm text-ink/60 mb-8">
          A plain-language summary from what you've told us so far — no documents used yet.
        </p>

        {(loading || generating) && (
          <div className="bg-white border border-line rounded-seal p-10 text-center">
            <p className="text-sm text-ink/50">Generating your brief...</p>
          </div>
        )}

        {error && !generating && (
          <div className="bg-white border border-rust/40 rounded-seal p-6 mb-6">
            <p className="text-sm text-rust mb-3">{error}</p>
            <button
              onClick={runGeneration}
              className="text-sm bg-ink text-paper px-4 py-2 rounded-seal hover:bg-brass transition-colors"
            >
              Try again
            </button>
          </div>
        )}

        {brief && !generating && (
          <div className="space-y-6">
            <div className="bg-ink text-paper rounded-seal p-6">
              <p className="text-xs uppercase tracking-widest text-brass mb-2">Summary</p>
              <p className="font-display text-lg leading-relaxed">{brief.one_line_summary}</p>
            </div>

            <BriefSection label="Case area" content={brief.case_area} />
            <BriefSection label="Your position" content={brief.your_position_summary} />
            <BriefSection label="Known opposing position" content={brief.known_opposing_position} />
            <BriefSection label="Timeline" content={brief.timeline_summary} />

            {!!brief.evidence_you_have?.length && (
              <BriefListSection label="Evidence you have" items={brief.evidence_you_have} tone="sage" />
            )}
            {!!brief.evidence_likely_needed?.length && (
              <BriefListSection label="Evidence likely needed" items={brief.evidence_likely_needed} tone="rust" />
            )}
            {!!brief.open_questions?.length && (
              <BriefListSection label="Open questions" items={brief.open_questions} tone="ink" />
            )}

            <BriefSection label="Suggested next step" content={brief.suggested_next_step} />

            <div className="bg-white border border-line rounded-seal p-4">
              <p className="text-xs text-ink/50 italic">{brief.disclaimer}</p>
            </div>

            <div className="flex items-center gap-4 pt-2">
              <Link
                href={`/case/${id}/intake`}
                className="text-sm text-ink/60 underline underline-offset-4"
              >
                Edit my answers
              </Link>
              <span className="text-sm text-ink/30">·</span>
              <Link href={`/case/${id}/documents`} className="text-sm text-brass underline underline-offset-4">
                Upload documents for Deep Analysis
              </Link>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}

function BriefSection({ label, content }: { label: string; content?: string }) {
  if (!content) return null;
  return (
    <div className="bg-white border border-line rounded-seal p-6">
      <p className="text-xs uppercase tracking-widest text-ink/40 mb-2">{label}</p>
      <p className="text-sm text-ink/80 leading-relaxed">{content}</p>
    </div>
  );
}

function BriefListSection({
  label,
  items,
  tone,
}: {
  label: string;
  items: string[];
  tone: "sage" | "rust" | "ink";
}) {
  const dotClass = tone === "sage" ? "bg-sage" : tone === "rust" ? "bg-rust" : "bg-ink/40";
  return (
    <div className="bg-white border border-line rounded-seal p-6">
      <p className="text-xs uppercase tracking-widest text-ink/40 mb-3">{label}</p>
      <ul className="space-y-2">
        {items.map((item, i) => (
          <li key={i} className="flex items-start gap-2 text-sm text-ink/80">
            <span className={`w-1.5 h-1.5 rounded-full mt-1.5 ${dotClass}`} />
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}
