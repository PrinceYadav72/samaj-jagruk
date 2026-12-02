# AI Case Companion — Model Training Code

## Honest scope, first

"Apna AI model train karenge" ka realistic matlab yahan **fine-tuning
small, focused models** hai — not training an LLM from scratch. Training a
GPT-scale model needs millions of dollars of compute and huge datasets;
that's not what any legal-tech startup does, including the big ones you
listed earlier (Jureo, Law Sarathi, etc.) — they all sit on top of an
existing LLM (Gemini/GPT/Claude) via API and add their own retrieval +
verification layer around it.

What's genuinely worth training in-house, and what's in this folder:

| Model | Why train it yourself | Script |
|---|---|---|
| Legal embedding model | Generic embeddings are mediocre at Indian legal semantic search (Hindi + English, BNS/IPC terminology). Fine-tuning on your verified corpus meaningfully improves retrieval. | `train_embeddings.py` |
| Case-type classifier | Fast, cheap, explainable auto-tagging of a new case (Property/Consumer/Family/etc.) without calling an LLM for every request. | `train_case_classifier.py` |

The actual case *understanding* (summary, strengths/weaknesses, arguments)
should keep using an LLM API (Gemini/Claude/GPT) — that part is not
something to train from scratch; your job is the retrieval + verification
layer around it, which is exactly what these scripts build toward.

## Pipeline order

```
1. Collect raw text + source metadata   (see prepare_corpus.py docstring
                                           for what sources are safe to use)
2. redact_pii.py                        → strip PII before anything touches
                                           training data or logs
3. prepare_corpus.py                    → structured, sourced corpus.jsonl
4. train_embeddings.py                  → fine-tuned retrieval model
5. train_case_classifier.py             → case-type auto-tagger
```

## Sensitive info — how this handles it

- `redact_pii.py` strips Aadhaar, PAN, phone, email, GSTIN, bank account,
  and passport patterns from any text before it's stored, embedded, or
  used for training. Run it on **every** raw file, including your own
  collected legal corpus and any case documents (even for internal
  testing).
- `prepare_corpus.py` refuses to include any record without a traceable
  `source_url` — this is what your citation-verification layer checks
  against later, so unsourced text shouldn't enter the corpus at all.
- Trained models (`models/*.joblib`, `models/legal-embedder-v1/`) and
  `training_pairs.jsonl` / `labeled_cases.csv` are listed in `.gitignore`
  — don't commit real user case data to GitHub, even privately. Keep
  training data in your cloud storage (S3/R2) with access controls, not
  in the repo.

## Where data collection should actually come from

Safe, authoritative sources for the legal corpus:
- India Code (indiacode.nic.in) — Central Acts, BNS/BNSS/BSA text
- Supreme Court of India official website — judgments
- High Court websites — judgments
- e-Courts / NJDG — case status data (where APIs are public)

Avoid scraping paywalled/copyrighted databases (Manupatra, SCC Online,
commercial commentary) — see the copyright note at the top of
`prepare_corpus.py`.

## Setup

```bash
cd ai-model
python -m venv venv
source venv/bin/activate   # or venv\Scripts\activate on Windows
pip install -r requirements.txt
```

## What's NOT in this folder (later work)

- The actual RAG serving code (retriever + LLM call + citation check) —
  that lives in the `ai-service/` FastAPI project (Stage 3/4 of the main
  plan), which will *load* the models trained here, not train them.
- A labeled dataset — you have to build `labeled_cases.csv` and
  `training_pairs.jsonl` yourself from real, reviewed cases. There's no
  shortcut here; a model trained on too little or unreviewed data will
  actively hurt the product (see the WARNING prints in both training
  scripts).
