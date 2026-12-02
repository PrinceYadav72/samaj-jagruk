# ai-service (Stage 3/4) — FastAPI AI service

OCR + retrieval + LLM + citation-check pipeline. This is what
`POST /api/analyze` runs: upload documents → extract text → retrieve
verified laws/judgments → call the LLM → verify every citation → return
structured, sourced case analysis.

## Setup

```bash
cd ai-service
python -m venv venv
source venv/bin/activate   # or venv\Scripts\activate on Windows
pip install -r requirements.txt
cp .env.example .env
# add your real GEMINI_API_KEY (from https://aistudio.google.com)
```

You also need a corpus to retrieve from — run
`ai-model/scripts/prepare_corpus.py` first and point `CORPUS_PATH` in
`.env` at the resulting `corpus.jsonl`. Without it, retrieval returns
nothing and the LLM will correctly report that no verified law/judgment
was found, rather than making one up.

## Run locally

```bash
python main.py
```

Runs on http://localhost:8000 — check http://localhost:8000/health

Test the pipeline:
```bash
curl -X POST http://localhost:8000/api/analyze \
  -F "files=@/path/to/some-case-document.pdf"
```

## API key handling

`GEMINI_API_KEY` is read from `.env` at runtime (`services/llm.py`) — it is
never hardcoded in source. `.env` is git-ignored. When you deploy (Railway/
Render), set the same variable in that platform's environment-variables
panel instead of shipping a `.env` file.

## Deploy (Railway/Render)

1. Push this folder to GitHub (root directory = `ai-service` if it's part of a monorepo).
2. New service → deploy from repo.
3. Set env vars: `GEMINI_API_KEY`, `GEMINI_MODEL`, `CORPUS_PATH`, `EMBEDDING_MODEL_PATH`, `CORS_ORIGIN` (your Node backend's URL).
4. Note: this needs more memory than a typical free tier due to the embedding model — budget for at least a small paid instance.
5. Your Node backend calls this service's `/api/analyze` endpoint (set `AI_SERVICE_URL` in the backend's `.env`, already scaffolded there).

## Pipeline order (Deep Analysis)

```
Documents uploaded (backend, categorized by type)
        │
        ▼
Forwarded to POST /api/analyze (this service), with case_context JSON
        │
        ▼
OCR (services/ocr.py)
        │
        ▼
PII redaction (services/pii.py) — Aadhaar/PAN/phone/email/GSTIN/bank stripped
        │
        ▼
Dual-law regime hint (services/law_mapping.py) — based on incident date,
never asserted as settled fact
        │
        ▼
Retrieval (services/retrieval.py) — verified corpus only
        │
        ▼
LLM call (services/llm.py) with SYSTEM_PROMPT
        │
        ▼
Citation verification (services/citations.py) — drops anything not
actually present in the retrieved, verified results
        │
        ▼
Structured, sourced analysis returned to backend
```

The backend (Node) enforces credit-gating BEFORE calling this service —
this service has no concept of credits/payment, it just does the pipeline
work when asked.

## Why the prompt is this strict

Three product-safety rules are baked into `SYSTEM_PROMPT` and should never
be relaxed, even if it makes output feel more "helpful":

1. **No guilt/liability verdicts** — only a court decides that, and the
   model has only seen one side's documents.
2. **No fabricated citations** — every law/judgment shown must trace back to
   a real, verified source. This is the whole trust layer the product is
   built on.
3. **No outcome probabilities** — "you'll likely win" creates false
   confidence and is the fastest way to get this product into legal
   trouble.

Precedent ("similar past cases") matching is supported — see
`similar_past_cases` in the schema — but every entry must carry a real
citation + source_url, and always includes the note that outcomes depend on
the specific facts of the user's own case.
