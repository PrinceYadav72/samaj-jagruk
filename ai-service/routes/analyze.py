"""
routes/analyze.py

The Deep Analysis pipeline, in full:

  documents -> OCR -> PII redaction -> dual-law regime hint
  -> retrieval (verified corpus only) -> LLM -> citation verification
  -> structured, sourced case analysis

Every one of the 5 rules from the product blueprint is enforced here:
1. PII Sanitization        -> pii.redact() before anything else touches the text
2. Dual-Law Mapping        -> law_mapping.build_law_regime_context()
3. Document Categorization -> document type tag flows into case_facts (see backend's
                               documentController.js, which forwards each file already
                               tagged FIR / Legal Notice / Agreement / etc.)
4. Citation Verification   -> citations.verify_citations() (already built)
5. Credit-gating           -> enforced by the CALLER (backend), not here —
                              this service doesn't know about credits, the
                              Node backend checks before it ever calls this route
"""

import json
import os
import shutil
import tempfile

from fastapi import APIRouter, File, Form, HTTPException, UploadFile

from prompts.case_analysis_prompt import SYSTEM_PROMPT, build_user_prompt
from services import citations, law_mapping, llm, ocr, pii, retrieval

router = APIRouter()

ALLOWED_EXTENSIONS = {".pdf", ".txt"}


@router.post("/analyze")
async def analyze_case(
    files: list[UploadFile] = File(...),
    case_context: str = Form("{}"),
):
    if not files:
        raise HTTPException(status_code=400, detail="Upload at least one document")

    try:
        context = json.loads(case_context)
    except json.JSONDecodeError:
        context = {}

    extracted_sections = []
    total_pii_redacted = {}

    for upload in files:
        ext = os.path.splitext(upload.filename)[1].lower()
        if ext not in ALLOWED_EXTENSIONS:
            raise HTTPException(
                status_code=400,
                detail=f"Unsupported file type: {upload.filename}. Only .pdf and .txt for now.",
            )

        with tempfile.NamedTemporaryFile(delete=False, suffix=ext) as tmp:
            shutil.copyfileobj(upload.file, tmp)
            tmp_path = tmp.name

        try:
            raw_text = ocr.extract_text(tmp_path)
        except NotImplementedError as e:
            raise HTTPException(status_code=422, detail=str(e))
        finally:
            os.unlink(tmp_path)

        # Rule #1 — redact PII before this text goes anywhere near retrieval or the LLM
        clean_text, pii_found = pii.redact(raw_text)
        for label, count in pii_found.items():
            total_pii_redacted[label] = total_pii_redacted.get(label, 0) + count

        # Rule #3 — labelled per-document section, so the LLM (and a human
        # reviewer) always knows which uploaded file a fact came from
        extracted_sections.append(f"--- {upload.filename} ---\n{clean_text}")

    case_facts = "\n\n".join(extracted_sections)

    # Add intake narrative/claims context if the backend sent it — gives the
    # LLM the user's own account alongside the raw documents
    if context.get("narrative"):
        case_facts = f"USER'S OWN ACCOUNT:\n{context['narrative']}\n\n{case_facts}"
    if context.get("claims"):
        case_facts += f"\n\nSTATED CLAIMS:\n{json.dumps(context['claims'])}"

    if not case_facts.strip():
        raise HTTPException(status_code=422, detail="No text could be extracted from the uploaded documents")

    # Rule #2 — dual-law regime hint, never asserted as settled fact
    incident_date = context.get("incidentDate")
    law_regime_context = law_mapping.build_law_regime_context(incident_date)

    # Retrieval: only from the verified corpus, never from the LLM's own memory
    retrieved_laws = retrieval.retrieve_laws(case_facts, top_k=5)
    retrieved_judgments = retrieval.retrieve_judgments(case_facts, top_k=5)

    user_prompt = build_user_prompt(case_facts, retrieved_laws, retrieved_judgments, law_regime_context)

    try:
        analysis = llm.call_llm(SYSTEM_PROMPT, user_prompt)
    except RuntimeError as e:
        raise HTTPException(status_code=502, detail=str(e))

    # Rule #4 — citation verification: the LLM's citations are never trusted on their own
    laws_before = len(analysis.get("applicable_law", []))
    judgments_before = len(analysis.get("similar_past_cases", []))
    analysis = citations.verify_citations(analysis, retrieved_laws, retrieved_judgments)
    dropped_count = (laws_before - len(analysis.get("applicable_law", []))) + (
        judgments_before - len(analysis.get("similar_past_cases", []))
    )

    required_disclaimer = (
        "This is AI-generated legal information for case preparation only. "
        "It is not legal advice and does not determine guilt, liability, or case outcome. "
        "Please consult a licensed advocate before taking any action."
    )
    analysis["disclaimer"] = required_disclaimer

    return {
        "analysis": analysis,
        "pipeline_meta": {
            "pii_redacted": total_pii_redacted,
            "law_regime_hint": law_mapping.determine_law_regime(incident_date),
            "citations_dropped_unverified": dropped_count,
            "documents_processed": len(files),
        },
    }
