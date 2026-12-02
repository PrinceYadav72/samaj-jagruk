# AI Case Companion — Frontend (Next.js)

Landing page, auth, and a full conversational intake wizard — one question
at a time, sectioned by progress, branching by case category, voice-record
option, "I'm not sure" on uncertain fields, zero API cost (pure scripted
question engine, no LLM calls during intake). Plus a separate admin login +
dashboard.

## Local setup

```bash
cd frontend
npm install
cp .env.local.example .env.local
npm run dev
```

Visit http://localhost:3000

## Routes

- `/` — landing page
- `/login`, `/register` — user auth
- `/dashboard` — user's case list
- `/case/new` — Stage-A starter (title, category, role, state)
- `/case/[id]/intake` — the full guided wizard (question engine in `lib/questionEngine.ts`)
- `/case/[id]/snapshot` — review + confirm screen before anything paid runs
- `/admin/login`, `/admin/dashboard` — separate admin auth + full data access
  (stats, all users, all cases with full linked data)

## How the wizard works

`lib/questionEngine.ts` defines every question as data, not chat — branching
happens by reading earlier answers (e.g. `category === "property"` unlocks
property-specific follow-ups). Every answer autosaves via
`PATCH /api/cases/:id/intake` immediately (see `lib/api.ts`), so nothing is
lost if the user closes the tab midway.

Voice answers record via the browser's MediaRecorder API and register a
voice note against the case (`POST /api/cases/:caseId/voice-notes`) — actual
upload to object storage + transcription is a backend/ai-service integration
task (see the placeholder note in `app/case/[id]/intake/page.tsx`).

## What's NOT here yet (next stages)

- Document upload UI (Stage 3, credit-gated)
- Quick Brief / Deep Analysis display screens
- Real voice-note file upload to S3/R2 (currently uses a local blob URL placeholder)

## Deploy to Vercel

Same as before: set `NEXT_PUBLIC_API_URL` to your backend URL and deploy.

## Document upload + Deep Analysis (now wired)

- `/case/[id]/documents` — upload files with a category tag (FIR, Legal
  Notice, Agreement, etc.), then "Start Deep Analysis" (credit-gated on the
  backend)
- `/case/[id]/analysis` — displays the full verified analysis: timeline,
  applicable law (with source-verified badges), similar past cases, potential
  strengths/weaknesses, evidence gaps, possible arguments, next steps, and
  the mandatory disclaimer

Quick Brief page now links to `/case/[id]/documents` for "Upload documents
for Deep Analysis" instead of a placeholder.

Lawyer Case Pack PDF export is noted as the next build stage on the
analysis page — not implemented yet.
