"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";

export default function CaseSnapshotPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [caseDoc, setCaseDoc] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    api
      .getCase(id)
      .then(({ case: c }) => setCaseDoc(c))
      .finally(() => setLoading(false));
  }, [id]);

  async function confirmSnapshot() {
    setConfirming(true);
    try {
      await api.updateIntake(id, { userConfirmedSnapshot: true, status: "snapshot_ready" });
      router.push(`/case/${id}/brief`);
    } finally {
      setConfirming(false);
    }
  }

  if (loading || !caseDoc) {
    return (
      <main className="min-h-screen bg-paper flex items-center justify-center">
        <p className="text-sm text-ink/50">Loading...</p>
      </main>
    );
  }

  const filledFields = [
    caseDoc.narrative && "Your story",
    caseDoc.parties?.length && "Parties",
    caseDoc.evidence?.length && "Evidence checklist",
    caseDoc.claims?.userClaim && "Your claim",
    caseDoc.desiredOutcome && "Desired outcome",
  ].filter(Boolean);

  const preparationPercent = Math.min(100, Math.round((filledFields.length / 5) * 100));

  return (
    <main className="min-h-screen bg-paper">
      <header className="border-b border-line bg-white">
        <div className="max-w-3xl mx-auto px-6 py-5 flex items-center justify-between">
          <Link href="/dashboard" className="font-display text-lg">
            Case<span className="text-brass italic">Companion</span>
          </Link>
          <span className="text-xs text-ink/50">{caseDoc.caseId}</span>
        </div>
      </header>

      <section className="max-w-3xl mx-auto px-6 py-12">
        <h1 className="font-display text-3xl mb-1">Is this understanding correct?</h1>
        <p className="text-sm text-ink/60 mb-8">
          Review what I've understood before we go further. Nothing expensive runs until you confirm.
        </p>

        <div className="bg-white border border-line rounded-seal p-6 mb-6">
          <p className="text-xs uppercase tracking-widest text-ink/40 mb-2">Case Preparation</p>
          <div className="flex items-center gap-3 mb-2">
            <div className="flex-1 h-2 bg-line rounded-full overflow-hidden">
              <div className="h-2 bg-sage" style={{ width: `${preparationPercent}%` }} />
            </div>
            <span className="text-sm font-medium">{preparationPercent}%</span>
          </div>
          <p className="text-xs text-ink/50">
            This measures how complete your information is — not your chances of winning.
          </p>
        </div>

        <div className="bg-white border border-line rounded-seal p-6 space-y-4 mb-6">
          <div>
            <p className="text-xs uppercase tracking-widest text-ink/40 mb-1">Category</p>
            <p className="text-sm">{caseDoc.category} · {caseDoc.role}</p>
          </div>
          {caseDoc.narrative && (
            <div>
              <p className="text-xs uppercase tracking-widest text-ink/40 mb-1">What happened</p>
              <p className="text-sm text-ink/80">{caseDoc.narrative}</p>
            </div>
          )}
          {caseDoc.claims?.userClaim && (
            <div>
              <p className="text-xs uppercase tracking-widest text-ink/40 mb-1">Your position</p>
              <p className="text-sm text-ink/80">{caseDoc.claims.userClaim}</p>
            </div>
          )}
          {!!caseDoc.evidence?.length && (
            <div>
              <p className="text-xs uppercase tracking-widest text-ink/40 mb-1">Evidence identified</p>
              <p className="text-sm text-ink/80">
                {caseDoc.evidence.map((e: any) => e.type).join(", ")}
              </p>
            </div>
          )}
          {!!caseDoc.uncertainties?.length && (
            <div>
              <p className="text-xs uppercase tracking-widest text-rust mb-1">Marked "not sure"</p>
              <p className="text-sm text-ink/60">{caseDoc.uncertainties.join(", ")}</p>
            </div>
          )}
        </div>

        <button
          onClick={confirmSnapshot}
          disabled={confirming}
          className="bg-ink text-paper px-6 py-2.5 rounded-seal text-sm hover:bg-brass transition-colors disabled:opacity-60"
        >
          {confirming ? "Saving..." : "Yes, this is correct — generate my Quick Brief"}
        </button>
        <Link
          href={`/case/${id}/intake`}
          className="ml-4 text-sm text-ink/60 underline underline-offset-4"
        >
          Go back and edit
        </Link>
      </section>
    </main>
  );
}
