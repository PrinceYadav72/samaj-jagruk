"""
services/pii.py

Self-contained copy of the PII redaction logic (kept in sync with
ai-model/scripts/redact_pii.py, which is the source of truth for the
training-data pipeline). Duplicated here rather than imported across
packages so ai-service can be deployed independently without depending on
ai-model's presence at runtime.

Called on every extracted document text BEFORE it goes into retrieval or
the LLM prompt — this is rule #1 of the Deep Analysis pipeline: redact
first, process second.
"""

import re

PATTERNS = {
    "AADHAAR": re.compile(r"\b\d{4}\s?\d{4}\s?\d{4}\b"),
    "PAN": re.compile(r"\b[A-Z]{5}[0-9]{4}[A-Z]\b"),
    "PHONE": re.compile(r"\b(?:\+91[\-\s]?)?[6-9]\d{9}\b"),
    "EMAIL": re.compile(r"\b[\w.+-]+@[\w-]+\.[\w.-]+\b"),
    "GSTIN": re.compile(r"\b\d{2}[A-Z]{5}\d{4}[A-Z]\d[Z][A-Z\d]\b"),
    "BANK_ACCOUNT": re.compile(r"\b\d{9,18}\b"),
}


def redact(text: str) -> tuple[str, dict]:
    counts = {}
    for label, pattern in PATTERNS.items():
        matches = pattern.findall(text)
        if matches:
            counts[label] = len(matches)
            text = pattern.sub(f"[REDACTED_{label}]", text)
    return text, counts
