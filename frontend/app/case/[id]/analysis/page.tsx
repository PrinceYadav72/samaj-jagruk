"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";

export default function AnalysisPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [analysis, setAnalysis] = useState<any>(null);
  const [caseDoc, setCaseDoc] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([api.getCase(id), api.getAnalysis(id)])
      .then(([c, a]) => {
        setCaseDoc(c.case);
        setAnalysis(a.analysis);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <main className="min-h-screen bg-paper flex items-center justify-center">
        <p className="text-sm text-ink/50">Loading analysis...</p>
      </main>
    );
  }

  if (error || !analysis) {
    return (
      <main className="min-h-screen bg-paper flex items-center justify-center flex-col gap-4">
        <p className="text-sm text-rust">{error || "No analysis found for this case yet."}</p>
        <Link href={`/case/${id}/documents`} className="text-sm text-brass underline underline-offset-4">
          Go upload documents
        </Link>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-paper">
      <header className="border-b border-line bg-white">
        <div className="max-w-4xl mx-auto px-6 py-5 flex items-center justify-between">
          <Link href="/dashboard" className="font-display text-lg">
            Case<span className="text-brass italic">Companion</span>
          </Link>
          <span className="text-xs text-ink/50">{caseDoc?.caseId}</span>
        </div>
      </header>

      <section className="max-w-4xl mx-auto px-6 py-12 space-y-8">
        <div>
          <p className="text-xs uppercase tracking-widest text-brass mb-2">Deep Analysis</p>
          <h1 className="font-display text-3xl mb-4">Case summary</h1>
          <p className="text-sm text-ink/80 leading-relaxed bg-white border border-line rounded-seal p-6">
            {analysis.summary}
          </p>
        </div>

        {!!analysis.timeline?.length && (
          <Section title="Timeline">
            <ul className="space-y-2">
              {analysis.timeline.map((t: any, i: number) => (
                <li key={i} className="text-sm flex gap-3">
                  <span className="text-brass font-medium w-28 shrink-0">{t.date}</span>
                  <span className="text-ink/80">{t.event}</span>
                </li>
              ))}
            </ul>
          </Section>
        )}

        {!!analysis.applicableLaw?.length && (
          <Section title="Applicable law">
            <div className="space-y-4">
              {analysis.applicableLaw.map((law: any, i: number) => (
                <div key={i} className="border border-line rounded-seal p-4">
                  <div className="flex items-center justify-between mb-2">
                    <p className="font-display text-base">
                      {law.act} — Section {law.section}
                    </p>
                    <span className="text-xs text-sage flex items-center gap-1">● Verified</span>
                  </div>
                  {law.prescribedPunishmentOrRemedy && (
                    <p className="text-sm text-ink/70 mb-2">{law.prescribedPunishmentOrRemedy}</p>
                  )}
                  {!!law.elementsWithGaps?.length && (
                    <p className="text-xs text-rust">
                      Gaps: {law.elementsWithGaps.join(", ")}
                    </p>
                  )}
                  {law.sourceUrl && (
                    <a href={law.sourceUrl} target="_blank" className="text-xs text-brass underline">
                      View source
                    </a>
                  )}
                </div>
              ))}
            </div>
          </Section>
        )}

        {!!analysis.similarPastCases?.length && (
          <Section title="Similar past cases">
            <div className="space-y-4">
              {analysis.similarPastCases.map((j: any, i: number) => (
                <div key={i} className="border border-line rounded-seal p-4">
                  <p className="font-display text-base mb-1">{j.caseName}</p>
                  <p className="text-xs text-ink/50 mb-2">
                    {j.court} · {j.date} · {j.citation}
                  </p>
                  <p className="text-sm text-ink/70 mb-2">{j.whyRelevant}</p>
                  <p className="text-xs text-ink/40 italic">{j.note}</p>
                </div>
              ))}
            </div>
          </Section>
        )}

        <div className="grid md:grid-cols-2 gap-6">
          {!!analysis.potentialStrengths?.length && (
            <Section title="Potential strengths" tone="sage">
              <ul className="space-y-2">
                {analysis.potentialStrengths.map((s: string, i: number) => (
                  <li key={i} className="text-sm text-ink/80 flex gap-2">
                    <span className="text-sage">●</span> {s}
                  </li>
                ))}
              </ul>
            </Section>
          )}
          {!!analysis.potentialWeaknesses?.length && (
            <Section title="Potential weaknesses" tone="rust">
              <ul className="space-y-2">
                {analysis.potentialWeaknesses.map((s: string, i: number) => (
                  <li key={i} className="text-sm text-ink/80 flex gap-2">
                    <span className="text-rust">●</span> {s}
                  </li>
                ))}
              </ul>
            </Section>
          )}
        </div>

        {!!analysis.evidenceGaps?.length && (
          <Section title="Evidence gaps">
            <ul className="space-y-2">
              {analysis.evidenceGaps.map((s: string, i: number) => (
                <li key={i} className="text-sm text-ink/80">⚠ {s}</li>
              ))}
            </ul>
          </Section>
        )}

        {!!analysis.possibleArguments?.length && (
          <Section title="Possible arguments">
            <div className="space-y-4">
              {analysis.possibleArguments.map((a: any, i: number) => (
                <div key={i} className="border border-line rounded-seal p-4">
                  <p className="text-sm font-medium mb-1">{a.claim}</p>
                  <p className="text-xs text-ink/60 mb-1">Evidence: {a.supportingEvidence}</p>
                  <p className="text-xs text-ink/60 mb-1">Law: {a.applicableLaw}</p>
                  <p className="text-xs text-rust">Opposition may argue: {a.possibleCounterargument}</p>
                </div>
              ))}
            </div>
          </Section>
        )}

        {!!analysis.nextStepsForTheUser?.length && (
          <Section title="Next steps">
            <ul className="space-y-2">
              {analysis.nextStepsForTheUser.map((s: string, i: number) => (
                <li key={i} className="text-sm text-ink/80">→ {s}</li>
              ))}
            </ul>
          </Section>
        )}

        <div className="bg-ink text-paper rounded-seal p-6">
          <p className="text-xs text-paper/60 italic">{analysis.disclaimer}</p>
        </div>

        <div className="text-sm text-ink/40">
          Lawyer Case Pack PDF export — coming in the next build stage.
        </div>
      </section>
    </main>
  );
}

function Section({
  title,
  children,
  tone,
}: {
  title: string;
  children: React.ReactNode;
  tone?: "sage" | "rust";
}) {
  return (
    <div className="bg-white border border-line rounded-seal p-6">
      <p className="text-xs uppercase tracking-widest text-ink/40 mb-4">{title}</p>
      {children}
    </div>
  );
}
