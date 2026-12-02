# AI Case Companion — Final Product Blueprint
### AI-Powered Legal Case Preparation & Lawyer-Handoff Platform (India)

**Tagline (EN):** Understand Your Case. Prepare Better. Talk to Your Lawyer with Confidence.
**Tagline (HI):** आपका केस समझें। सबूत व्यवस्थित करें। कानून और फैसले समझें। वकील के लिए तैयार हों।

---

## 1. Executive Summary

Most Indian legal-tech tools (Jureo, VakilMate, Law Sarathi, Nyaya Assist, BharatNyay) are built **for lawyers/advocates**. The gap in the market is a **citizen-first** tool: a common person uploads their case documents, and the system helps them *understand their case* — laws, precedents, strengths/weaknesses, evidence gaps — before or alongside talking to a lawyer.

The product is explicitly **not** an "AI lawyer." It is a preparation and translation layer between citizen and lawyer.

---

## 2. Problem Statement

- Citizens don't understand their own case, applicable law, or what evidence matters until they meet a lawyer — often too late.
- Lawyer consultations are short and expensive; unprepared clients waste that time.
- Existing AI legal tools assume legal literacy and are priced/positioned for professionals, not the public.
- Post-July 2024, India runs **two parallel legal regimes** (old IPC/CrPC/IEA and new BNS/BNSS/BCA), which most citizens and even basic tools don't map correctly.

---

## 3. Competitive Landscape (Summary)

| Platform | Primary User | Upload | Laws | Judgments | Strategy | Drafting |
|---|---|---|---|---|---|---|
| Jureo | Lawyers | ✅ | ✅ | ✅ | ✅ | ✅ |
| Legal AI Assistant | Lawyers | ✅ | ✅ | ✅ | ✅ | ✅ |
| Law Sarathi | Lawyers | ✅ | ✅ | ✅ Arguments | ✅ | ✅ |
| VakilMate | Advocates | ✅ | ✅ | ✅ | Case AI | ✅ |
| Nyaya Assist | Lawyers | ✅ | ✅ | ✅ | ✅ | ✅ |
| BharatNyay | Lawyers + citizens | ✅ | ✅ | ✅ | AI assistance | ✅ |
| **AI Case Companion (this product)** | **Citizens first, lawyer handoff second** | ✅ | ✅ | ✅ | ✅ Strengths/weaknesses framing | ✅ |

**Differentiation:** Consumer-first UX, Hindi/regional language support, structured "Lawyer-Ready Case File" export, and citation-verification layer (no fabricated judgments).

---

## 4. India-Specific Requirements (Non-Negotiable for MVP)

1. **Dual-Law Mapping** — Every legal engine query must resolve date-of-offence first, then map old law ↔ new law (e.g., IPC 420 ↔ BNS 318). Pre- vs post-July 2024 cases are legally distinct.
2. **Vernacular & Handwritten OCR** — FIRs, panchnamas, khasra-khatauni, and police diaries are frequently handwritten/regional. Use Google Vision API or PaddleOCR, not plain PDF text extraction.
3. **BCI / Advocates Act Compliance** — Section 29 of the Advocates Act restricts legal practice to enrolled advocates. The product must be positioned strictly as a **self-help legal information tool**, never as legal advice or representation. No "AI argues your case" language anywhere in the UI or marketing.
4. **DPDP Act 2023 Compliance** — Uploaded documents are sensitive personal data. Requires consent capture, purpose limitation, data retention limits, and a documented data-processing agreement with any AI/API vendor.
5. **WhatsApp & Audio Evidence** — Support chat export (.txt) parsing and basic audio transcription, since these are now standard evidence types in Indian litigation.

---

## 5. Legal & Trust Framework (Previously Missing)

This is what makes the product legally safer and more trustworthy — must be built in from day one, not retrofitted.

- **Mandatory disclaimer** on every case output: *"This is AI-generated legal information, not legal advice. Please consult a licensed advocate before taking any action."*
- **Citation Verification Layer**: every law/judgment reference must resolve to a real source (Indian Kanoon, SCC, official gazette). If unverifiable → hidden, never shown as "AI Interpretation" without a source.
- **No outcome guarantees**: never use words like "you will win," "strong case," "guaranteed" — only "potential strength," "possible argument."
- **Terms of Service** must explicitly state: no attorney-client relationship is created; platform is an information/preparation tool.
- **Data deletion/export rights** for users (DPDP-mandated) — user can delete their case and all associated documents anytime.
- **Human-in-the-loop notice**: Supreme Court's 2026 draft AI-in-Courts regulations emphasize human primacy — reflect this in UI copy ("Lawyer verifies all AI analysis").

---

## 6. Product Feature Set

### Phase 1 — MVP
- User registration & case creation (case type, user's role)
- Document upload (PDF/image) + OCR (including Hindi/regional handwriting)
- AI case summary: facts, parties, timeline, legal issues
- Dual-law mapping engine (old ↔ new)
- Relevant laws & sections lookup
- Relevant judgment search (verified sources only)
- Strengths / weaknesses / evidence-gap analysis
- Downloadable "Lawyer Case Report" PDF

### Phase 2
- Argument Builder (claim → evidence → law → precedent → counterargument)
- Drafting assistant (notice reply, affidavit outline, petition draft)
- Hindi + English UI and output
- Case chat (Q&A grounded in uploaded case only)
- Document comparison / contradiction detection

### Phase 3
- Verified lawyer directory / handoff (not a "marketplace" — avoid BCI issues; positioned as referral, not brokerage)
- Hearing/deadline tracker
- Court-data integrations (where publicly available APIs exist, e.g. eCourts)
- Multi-case dashboard for repeat users

---

## 7. Technical Architecture

```
FRONTEND (Next.js 14 / React) — Vercel
        │
        ▼
   API Gateway
        │
 ┌──────┴───────┐
 ▼               ▼
Node.js API   Python AI API (FastAPI)
(auth, cases,   (OCR, RAG, LLM,
 metadata)       citation check)
 │                    │
 ▼                    ▼
Supabase/Mongo    Vector DB (Pinecone/Qdrant/PgVector)
 │                    │
 ▼                    ▼
Cloudflare R2 /   Legal Corpus (BNS, BNSS, IPC, CrPC,
AWS S3 (docs)      CPC, SC/HC judgments)
```

### Why not pure Vercel monolith
Vercel serverless functions have a 10–60 second execution cap. OCR, chunking, and RAG pipelines routinely exceed this — they will timeout. Split as follows:

| Component | Tech | Host | Why |
|---|---|---|---|
| Frontend | Next.js/React | Vercel | Fast UI, SSR, native Vercel fit |
| Core API/DB | Node.js (Express) / Supabase | Vercel/Supabase | Auth, case metadata, sessions |
| AI/OCR pipeline | Python (FastAPI + LangChain) | Railway/Render/Modal | Long-running jobs, no timeout limit |
| Vector DB | Pinecone/Qdrant/PgVector | Managed cloud | Fast retrieval for laws/judgments |
| File storage | AWS S3 / Cloudflare R2 | Cloudflare/AWS | Encrypted document storage |

### AI Pipeline
```
Documents → OCR → Chunking → Metadata extraction → Embeddings
→ Vector DB → Retriever → LLM → Citation Verification → Structured Output
```

### Trust Layer
```
AI Response → Citation Checker → Source Found → Verified ✅
                                 → Source Missing → Do Not Show ⚠️
```

---

## 8. Data Model (High-Level)

- **User**: id, name, phone/email, language pref, consent timestamp (DPDP)
- **Case**: id, user_id, case_type, user_role, court, stage, created_at
- **Document**: id, case_id, file_url, ocr_text, doc_type, extracted_dates
- **CaseAnalysis**: id, case_id, facts, timeline, issues, law_refs[], judgment_refs[], strengths[], weaknesses[]
- **EvidenceItem**: id, case_id, status (available/missing), type
- **Argument**: id, case_id, claim, evidence_refs[], law_ref, judgment_ref, counter_argument
- **LawyerCasePack**: id, case_id, generated_pdf_url, generated_at

---

## 9. Monetization Model (Previously Missing)

- **Freemium**: 1 free case with basic summary + law lookup.
- **Pay-per-case-pack**: ₹199–₹499 for full case intelligence + Lawyer Case Report PDF (one-time, no subscription needed for occasional users).
- **Subscription** (for repeat users / small law firms wanting a client-intake tool): monthly plan for unlimited cases.
- **Lawyer referral** (Phase 3, carefully structured to avoid BCI fee-sharing issues — flat listing fee from lawyers, not case-outcome-linked commission).
- Avoid pure ad-supported model — sensitive legal data + ads is a trust and compliance risk.

---

## 10. Cost Estimate (MVP, Rough)

| Item | Est. Monthly Cost (₹) |
|---|---|
| Vercel (frontend) | Free–2,000 |
| Railway/Render (Python AI service) | 1,500–4,000 |
| Vector DB (Qdrant Cloud/Pinecone starter) | 0–3,000 |
| OCR API (Google Vision, pay-per-use) | 2,000–8,000 (usage-based) |
| LLM API costs (Claude/GPT, pay-per-use) | 5,000–20,000 (usage-based) |
| Storage (S3/R2) | 500–1,500 |
| Domain + misc | 500 |

*Actual LLM/OCR cost scales directly with case volume — budget as variable, not fixed.*

---

## 11. Team Needed for MVP

- 1 Full-stack dev (Next.js + Node.js)
- 1 Python/AI dev (FastAPI, RAG, OCR integration)
- 1 Legal researcher/advisor (to validate law mapping, judgment relevance, and compliance copy — **non-negotiable**, since incorrect legal output is the single biggest risk)
- Part-time UI/UX (can be same as full-stack dev initially)

---

## 12. Rough Timeline

| Phase | Duration |
|---|---|
| Repo setup, auth, case CRUD | Week 1–2 |
| OCR pipeline (text + Hindi/scanned) | Week 2–3 |
| Legal corpus + vector index (BNS/BNSS/CPC + key SC judgments) | Week 3–5 |
| Case understanding + law/judgment engine | Week 5–7 |
| Strengths/weaknesses + evidence gap logic | Week 7–8 |
| Citation verification layer | Week 8–9 |
| Lawyer Case Report PDF export | Week 9–10 |
| Legal review of all output copy + disclaimers | Week 10–11 |
| Beta testing with real (anonymized) cases | Week 11–12 |

*~3 months to a legally-reviewed MVP, assuming 2–3 person team.*

---

## 13. Risks

- **Legal risk**: wrong law/section mapping could mislead a citizen — mitigated by citation verification + mandatory lawyer-review disclaimer.
- **Regulatory risk**: BCI or DPDP action if positioning drifts toward "legal advice" or "AI lawyer" — mitigated by strict UI/marketing language control.
- **Data sensitivity**: FIRs, agreements, personal disputes are highly sensitive — mitigated by encryption at rest, DPDP consent flow, and clear deletion rights.
- **LLM hallucination**: fabricated judgments — mitigated by hard rule: no citation shown without verified source match.

---

## 14. Success Metrics (MVP)

- % of uploaded cases that generate a complete case summary without manual correction
- % of law/judgment citations that pass verification (target: 100% shown, i.e., zero unverified citations displayed)
- Case-to-lawyer-handoff conversion rate
- User-reported clarity ("did this help you understand your case?") via post-report survey
- Repeat usage rate (multi-case users)

---

## 15. Final Positioning Statement

**Not:** "AI jo case ladega."
**Is:** Citizen → AI Case Preparation → Verified Legal Research → Structured Case Intelligence → Lawyer.

AI is the preparation and intelligence layer. Final legal advice and representation always stays with a human, licensed advocate.
