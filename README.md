# AI Case Companion — Full Project

Everything in one place. See `AI-Case-Companion-Blueprint.md` for the full
product plan; each subfolder has its own README with setup + deploy steps.

## Folders

- `frontend/` — Next.js website (Vercel). Landing page, auth, guided intake
  wizard, Quick Brief, document upload, Deep Analysis display, admin dashboard.
- `backend/` — Node/Express + MongoDB (Railway). Auth, case CRUD, document
  upload, credit-gated Deep Analysis trigger, admin API.
- `ai-service/` — Python FastAPI (Railway/Render). OCR, PII redaction,
  dual-law mapping, verified retrieval, LLM calls, citation verification.
- `ai-model/` — Training scripts for your own embedding model + case
  classifier (not deployed as a service — run these locally/offline to
  produce models that `ai-service` loads).

## Setup order

1. `backend` — `npm install`, fill `.env` (MongoDB URI, JWT secrets), `npm run dev`
2. `ai-service` — `pip install -r requirements.txt`, fill `.env` (Gemini API key), `python main.py`
3. `frontend` — `npm install`, fill `.env.local` (backend URL), `npm run dev`
4. `ai-model` — only when you're ready to build your verified legal corpus
   and fine-tune the retrieval embedding model; run scripts locally, point
   `ai-service/.env`'s `CORPUS_PATH` / `EMBEDDING_MODEL_PATH` at the output.

## Test the core loop

Register → Create Case → Intake wizard → Snapshot → Quick Brief (Gemini
Flash, free) → Upload documents → Start Deep Analysis (credit-gated, full
RAG + citation verification) → view verified analysis.

Admin: `node backend/scripts/createAdmin.js "Name" email password`, then
log in at `/admin/login` on the frontend.
