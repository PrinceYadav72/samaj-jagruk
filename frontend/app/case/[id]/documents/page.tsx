"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";

const DOCUMENT_TYPES = [
  "FIR",
  "Legal Notice",
  "Court Order",
  "Agreement",
  "Sale Deed",
  "Bank Statement",
  "WhatsApp Export",
  "Email",
  "Photo",
  "Other",
];

export default function DocumentsPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [caseDoc, setCaseDoc] = useState<any>(null);
  const [documents, setDocuments] = useState<any[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [documentType, setDocumentType] = useState(DOCUMENT_TYPES[0]);
  const [uploading, setUploading] = useState(false);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.getCase(id), api.getDocuments(id)])
      .then(([c, d]) => {
        setCaseDoc(c.case);
        setDocuments(d.documents);
      })
      .catch(() => router.push("/dashboard"))
      .finally(() => setLoading(false));
  }, [id, router]);

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;
    setError("");
    setUploading(true);
    try {
      const { document } = await api.uploadDocument(id, file, documentType);
      setDocuments((prev) => [document, ...prev]);
      setFile(null);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  }

  async function handleStartAnalysis() {
    setError("");
    setStarting(true);
    try {
      await api.startDeepAnalysis(id);
      router.push(`/case/${id}/analysis`);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setStarting(false);
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-paper flex items-center justify-center">
        <p className="text-sm text-ink/50">Loading...</p>
      </main>
    );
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
        <h1 className="font-display text-3xl mb-2">Upload your documents</h1>
        <p className="text-sm text-ink/60 mb-8">
          Tag each document by type — this makes the legal research more
          accurate. Only PDF, JPG, PNG, or TXT for now.
        </p>

        <form onSubmit={handleUpload} className="bg-white border border-line rounded-seal p-6 mb-8 space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs uppercase tracking-widest text-ink/50 mb-1">
                What is this document?
              </label>
              <select
                value={documentType}
                onChange={(e) => setDocumentType(e.target.value)}
                className="w-full border border-line rounded-seal px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brass"
              >
                {DOCUMENT_TYPES.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs uppercase tracking-widest text-ink/50 mb-1">File</label>
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,.txt"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="w-full text-sm"
              />
            </div>
          </div>
          {error && <p className="text-sm text-rust">{error}</p>}
          <button
            type="submit"
            disabled={!file || uploading}
            className="bg-ink text-paper px-5 py-2.5 rounded-seal text-sm hover:bg-brass transition-colors disabled:opacity-50"
          >
            {uploading ? "Uploading..." : "Add document"}
          </button>
        </form>

        {documents.length > 0 && (
          <div className="bg-white border border-line rounded-seal overflow-hidden mb-8">
            <table className="w-full text-sm">
              <thead className="bg-paper text-xs uppercase tracking-widest text-ink/40">
                <tr>
                  <th className="text-left px-4 py-3">File</th>
                  <th className="text-left px-4 py-3">Type</th>
                </tr>
              </thead>
              <tbody>
                {documents.map((d) => (
                  <tr key={d._id} className="border-t border-line">
                    <td className="px-4 py-3">{d.fileName}</td>
                    <td className="px-4 py-3 text-ink/60">{d.documentType}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="bg-ink text-paper rounded-seal p-6">
          <p className="text-xs uppercase tracking-widest text-brass mb-2">Deep Analysis</p>
          <p className="text-sm text-paper/80 mb-4 leading-relaxed">
            Runs OCR, verified legal research, and citation-checked analysis
            on everything you've uploaded. This uses one of your credits.
          </p>
          <button
            onClick={handleStartAnalysis}
            disabled={documents.length === 0 || starting}
            className="bg-brass text-ink px-6 py-2.5 rounded-seal text-sm font-medium hover:bg-paper transition-colors disabled:opacity-50"
          >
            {starting ? "Analyzing... this can take a minute" : "Start Deep Analysis"}
          </button>
          {documents.length === 0 && (
            <p className="text-xs text-paper/50 mt-2">Upload at least one document first.</p>
          )}
        </div>
      </section>
    </main>
  );
}
