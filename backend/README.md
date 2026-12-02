# AI Case Companion — Backend (Node + Express + MongoDB)

Auth (user + separate admin), full conversational-intake case schema, voice
notes, document/analysis linkage, and an admin API with full data access.

## Local setup

```bash
cd backend
npm install
cp .env.example .env
# fill in MONGO_URI, JWT_SECRET, ADMIN_JWT_SECRET, INTERNAL_API_KEY
npm run dev
```

Server runs on http://localhost:5000 — check http://localhost:5000/health

## Create the first admin

There is no public admin signup. Run once:

```bash
node scripts/createAdmin.js "Your Name" you@example.com "a-strong-password"
```

Then log in at `POST /api/admin/login` to get an admin token.

## User endpoints

| Method | Path                          | Auth | Description |
|--------|-------------------------------|------|-------------|
| POST   | /api/auth/register            | No   | Create account |
| POST   | /api/auth/login                | No   | Log in, returns JWT |
| POST   | /api/cases                     | Yes  | Create case (Stage-A basics) |
| GET    | /api/cases                     | Yes  | List logged-in user's cases |
| GET    | /api/cases/:id                  | Yes  | Get one case |
| PATCH  | /api/cases/:id/intake            | Yes  | Incremental wizard save — any subset of intake fields |
| DELETE | /api/cases/:id                  | Yes  | Delete case + cascade-delete documents/voice notes/analysis |
| POST   | /api/cases/:caseId/voice-notes    | Yes  | Register a recorded voice note |
| GET    | /api/cases/:caseId/voice-notes    | Yes  | List a case's voice notes |

## Admin endpoints (all require an admin token from /api/admin/login)

| Method | Path                        | Description |
|--------|-----------------------------|-------------|
| GET    | /api/admin/stats             | Platform-wide usage stats — total users, cases by status/category, recent activity |
| GET    | /api/admin/users              | List all users, with case counts, search by name/email |
| GET    | /api/admin/users/:id           | One user's full detail: profile, all their cases, activity log |
| GET    | /api/admin/cases               | List all cases across all users, filter by status/category, search by caseId/title |
| GET    | /api/admin/cases/:caseId        | Full case fetch by human-readable caseId (e.g. CC-2026-000123) — includes case, documents, voice notes, analysis, activity, all in one call |

## Every case gets a human-readable ID

`caseId` (e.g. `CC-2026-000123`) is generated atomically on creation
(`utils/generateCaseId.js`) via a Counter collection — use this ID anywhere
you need to reference a case in conversation, PDFs, or admin search. It's
separate from MongoDB's internal `_id`, which all related collections
(Document, VoiceNote, CaseAnalysis) still use as their foreign key.

## Usage logging

Every meaningful action (registration, login, case created, intake updated,
voice note added, case deleted, etc.) writes an `ActivityLog` entry —
that's what powers `/api/admin/stats` and the per-user activity view.

## Deploy (Railway)

Same as before — set env vars from `.env.example` (now including
`ADMIN_JWT_SECRET` and `INTERNAL_API_KEY`), set `CORS_ORIGIN` to your
frontend URL, and run `node scripts/createAdmin.js` once against the
deployed database to create your first admin login.

## Document upload + Deep Analysis (Stage 3/4 — now wired)

| Method | Path | Description |
|--------|------|-------------|
| POST   | /api/cases/:caseId/documents | Upload one file (multipart, field `file`) + `documentType` (FIR/Legal Notice/Agreement/etc.) |
| GET    | /api/cases/:caseId/documents | List a case's documents |
| DELETE | /api/cases/:caseId/documents/:documentId | Delete one document |
| POST   | /api/cases/:id/deep-analysis  | Credit-gated. Forwards all uploaded documents to ai-service, saves the verified analysis |
| GET    | /api/cases/:id/analysis        | Fetch the saved analysis for a case |

**Credit gating (mock)**: every user starts with 1 free credit
(`User.credits`). `startDeepAnalysis` checks `credits >= 1` before calling
ai-service, and only deducts a credit on a *successful* analysis — a failed
call costs nothing. Swap this for real payment logic per the Monetization
Model in the blueprint when ready.

**File storage**: uploads currently save to local disk (`backend/uploads/`,
git-ignored) via `middleware/upload.js`. This works for local dev and
testing the pipeline end-to-end, but won't survive a Railway/Render
redeploy and isn't encrypted at rest — swap the multer storage engine for
an S3/R2 adapter before real production use (DPDP compliance).
