"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import { getQuestionsForAnswers, SECTIONS, type Question } from "@/lib/questionEngine";
import { setNested, getNested } from "@/lib/setNested";

export default function IntakeWizardPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [caseDoc, setCaseDoc] = useState<any>(null);
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [currentValue, setCurrentValue] = useState<any>("");
  const [unsure, setUnsure] = useState(false);
  const [saving, setSaving] = useState(false);
  const [recording, setRecording] = useState(false);
  const [loading, setLoading] = useState(true);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);

  useEffect(() => {
    api
      .getCase(id)
      .then(({ case: c }) => {
        setCaseDoc(c);
        setAnswers({ category: c.category, role: c.role, jurisdiction: c.jurisdiction });
      })
      .catch(() => router.push("/dashboard"))
      .finally(() => setLoading(false));
  }, [id, router]);

  const questions = useMemo(() => getQuestionsForAnswers(answers), [answers]);
  const question: Question | undefined = questions[currentIndex];
  const progressPercent = Math.round((currentIndex / Math.max(questions.length, 1)) * 100);

  async function saveAnswer(question: Question, value: any) {
    const patch = setNested({}, question.key, value === "" ? undefined : value);
    setAnswers((prev) => setNested(prev, question.key, value));
    setSaving(true);
    try {
      await api.updateIntake(id, {
        ...patch,
        intakeProgressPercent: Math.round(((currentIndex + 1) / questions.length) * 100),
      });
    } catch {
      // Non-fatal — keep the wizard moving even if a single autosave fails;
      // the user can review everything at the end before final confirmation.
    } finally {
      setSaving(false);
    }
  }

  async function handleNext() {
    if (!question) return;

    let valueToSave = currentValue;
    if (unsure) {
      valueToSave = null;
      await api
        .updateIntake(id, { uncertainties: [...(caseDoc?.uncertainties || []), question.key] })
        .catch(() => {});
    }

    await saveAnswer(question, valueToSave);
    setCurrentValue("");
    setUnsure(false);

    if (currentIndex + 1 >= questions.length) {
      await api.updateIntake(id, { intakeCompleted: true, status: "snapshot_ready" }).catch(() => {});
      router.push(`/case/${id}/snapshot`);
    } else {
      setCurrentIndex((i) => i + 1);
    }
  }

  function handleBack() {
    if (currentIndex > 0) setCurrentIndex((i) => i - 1);
  }

  async function toggleRecording() {
    if (recording) {
      mediaRecorderRef.current?.stop();
      setRecording(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (e) => chunks.push(e.data);
      recorder.onstop = async () => {
        const blob = new Blob(chunks, { type: "audio/webm" });
        // NOTE: wire this to your object-storage upload (R2/S3 signed URL) —
        // for now this just registers a placeholder so the flow is complete
        // end-to-end; transcription happens server-side via ai-service.
        const fakeUrl = URL.createObjectURL(blob);
        await api
          .addVoiceNote(id, { storageUrl: fakeUrl, language: "hi", linkedQuestionKey: question?.key })
          .catch(() => {});
      };
      recorder.start();
      mediaRecorderRef.current = recorder;
      setRecording(true);
    } catch {
      alert("Could not access microphone.");
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-paper flex items-center justify-center">
        <p className="text-sm text-ink/50">Loading your case...</p>
      </main>
    );
  }

  if (!question) {
    return (
      <main className="min-h-screen bg-paper flex items-center justify-center">
        <p className="text-sm text-ink/50">All questions answered.</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-paper">
      <header className="border-b border-line bg-white">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link href="/dashboard" className="font-display text-lg">
            Case<span className="text-brass italic">Companion</span>
          </Link>
          <span className="text-xs text-ink/50">
            {caseDoc?.caseId} {saving && "· saving..."}
          </span>
        </div>
        <div className="h-1 bg-line">
          <div className="h-1 bg-brass transition-all" style={{ width: `${progressPercent}%` }} />
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-6 py-10 grid md:grid-cols-[220px_1fr] gap-10">
        {/* Sidebar sections */}
        <aside className="hidden md:block">
          <ul className="space-y-3 text-sm">
            {SECTIONS.map((s) => {
              const isCurrent = question.section === s;
              const isPast =
                SECTIONS.indexOf(s) < SECTIONS.indexOf(question.section) ||
                (isCurrent && false);
              return (
                <li
                  key={s}
                  className={`flex items-center gap-2 ${
                    isCurrent ? "text-ink font-medium" : "text-ink/40"
                  }`}
                >
                  <span>{isPast ? "✓" : isCurrent ? "○" : "○"}</span>
                  {s}
                </li>
              );
            })}
          </ul>
        </aside>

        {/* Question panel */}
        <div>
          <p className="text-xs uppercase tracking-widest text-brass mb-4">{question.section}</p>
          <h1 className="font-display text-2xl md:text-3xl leading-snug mb-8 max-w-lg">
            {question.prompt}
          </h1>

          <QuestionInput
            question={question}
            value={currentValue}
            onChange={setCurrentValue}
            disabled={unsure}
          />

          <div className="flex items-center gap-4 mt-6">
            <button
              onClick={toggleRecording}
              type="button"
              className={`text-sm border rounded-seal px-4 py-2 transition-colors ${
                recording ? "border-rust text-rust" : "border-line text-ink/60 hover:border-brass"
              }`}
            >
              {recording ? "● Stop recording" : "🎤 Answer by voice"}
            </button>

            {question.allowUnsure && (
              <label className="flex items-center gap-2 text-sm text-ink/60">
                <input
                  type="checkbox"
                  checked={unsure}
                  onChange={(e) => setUnsure(e.target.checked)}
                />
                I'm not sure
              </label>
            )}
          </div>

          <div className="flex items-center gap-3 mt-10">
            <button
              onClick={handleBack}
              disabled={currentIndex === 0}
              type="button"
              className="text-sm text-ink/50 hover:text-ink disabled:opacity-30"
            >
              ← Back
            </button>
            <button
              onClick={handleNext}
              type="button"
              className="bg-ink text-paper px-6 py-2.5 rounded-seal text-sm hover:bg-brass transition-colors"
            >
              {currentIndex + 1 >= questions.length ? "Finish & review" : "Continue"}
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}

function QuestionInput({
  question,
  value,
  onChange,
  disabled,
}: {
  question: Question;
  value: any;
  onChange: (v: any) => void;
  disabled: boolean;
}) {
  const baseClass =
    "w-full border border-line rounded-seal px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-brass disabled:bg-line/30 max-w-lg";

  if (question.type === "select") {
    return (
      <select disabled={disabled} className={baseClass} value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">Select...</option>
        {question.options?.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    );
  }

  if (question.type === "textarea") {
    return (
      <textarea
        disabled={disabled}
        rows={5}
        className={baseClass}
        placeholder="Type your answer..."
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    );
  }

  if (question.type === "date") {
    return (
      <input
        disabled={disabled}
        type="text"
        placeholder="e.g. March 2023, or an approximate date"
        className={baseClass}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    );
  }

  if (question.type === "evidence_list") {
    const selected: string[] = Array.isArray(value) ? value : [];
    return (
      <div className="grid grid-cols-2 gap-2 max-w-lg">
        {question.options?.map((opt) => {
          const isChecked = selected.some((s: any) => s.type === opt);
          return (
            <label key={opt} className="flex items-center gap-2 text-sm border border-line rounded-seal px-3 py-2">
              <input
                type="checkbox"
                checked={isChecked}
                onChange={(e) => {
                  if (e.target.checked) {
                    onChange([...selected, { type: opt, available: true }]);
                  } else {
                    onChange(selected.filter((s: any) => s.type !== opt));
                  }
                }}
              />
              {opt}
            </label>
          );
        })}
      </div>
    );
  }

  if (question.type === "party_list") {
    const parties: any[] = Array.isArray(value) && value.length ? value : [{ name: "", relationshipToUser: "" }];
    return (
      <div className="space-y-3 max-w-lg">
        {parties.map((p, i) => (
          <div key={i} className="grid grid-cols-2 gap-2">
            <input
              placeholder="Name (optional)"
              className={baseClass}
              value={p.name || ""}
              onChange={(e) => {
                const next = [...parties];
                next[i] = { ...next[i], name: e.target.value };
                onChange(next);
              }}
            />
            <input
              placeholder="Relationship to you"
              className={baseClass}
              value={p.relationshipToUser || ""}
              onChange={(e) => {
                const next = [...parties];
                next[i] = { ...next[i], relationshipToUser: e.target.value };
                onChange(next);
              }}
            />
          </div>
        ))}
        <button
          type="button"
          onClick={() => onChange([...parties, { name: "", relationshipToUser: "" }])}
          className="text-xs text-brass underline underline-offset-4"
        >
          + Add another party
        </button>
      </div>
    );
  }

  return (
    <input
      disabled={disabled}
      type="text"
      className={baseClass}
      placeholder="Type your answer..."
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}
