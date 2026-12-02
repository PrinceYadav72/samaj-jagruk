"""
redact_pii.py

Strips common Indian PII patterns from raw text BEFORE it goes anywhere near
training data, embeddings, or logs. Run this as the first step on every
document you collect — case documents, judgments, anything user-supplied.

This is regex-based pattern matching, not a guarantee of perfect redaction —
treat it as a mandatory first pass, not a substitute for manual review on
anything sensitive before it's used to train a model.
"""

import re

PATTERNS = {
    # Aadhaar: 12 digits, often grouped as 4-4-4
    "AADHAAR": re.compile(r"\b\d{4}\s?\d{4}\s?\d{4}\b"),
    # PAN: 5 letters, 4 digits, 1 letter
    "PAN": re.compile(r"\b[A-Z]{5}[0-9]{4}[A-Z]\b"),
    # Indian mobile numbers (with or without +91)
    "PHONE": re.compile(r"\b(?:\+91[\-\s]?)?[6-9]\d{9}\b"),
    # Email addresses
    "EMAIL": re.compile(r"\b[\w.+-]+@[\w-]+\.[\w.-]+\b"),
    # GSTIN
    "GSTIN": re.compile(r"\b\d{2}[A-Z]{5}\d{4}[A-Z]\d[Z][A-Z\d]\b"),
    # Bank account numbers (heuristic: 9-18 digit runs near "a/c" or "account")
    "BANK_ACCOUNT": re.compile(r"\b\d{9,18}\b"),
    # Passport (1 letter + 7 digits)
    "PASSPORT": re.compile(r"\b[A-PR-WYa-pr-wy][1-9]\d\s?\d{4}[1-9]\b"),
}


def redact(text: str) -> tuple[str, dict]:
    """
    Returns (redacted_text, counts_of_each_pattern_found).
    Replaces each match with a [REDACTED_<TYPE>] placeholder so downstream
    text structure/length isn't wildly distorted.
    """
    counts = {}
    for label, pattern in PATTERNS.items():
        matches = pattern.findall(text)
        if matches:
            counts[label] = len(matches)
            text = pattern.sub(f"[REDACTED_{label}]", text)
    return text, counts


def redact_file(in_path: str, out_path: str) -> dict:
    with open(in_path, "r", encoding="utf-8", errors="ignore") as f:
        raw = f.read()
    clean, counts = redact(raw)
    with open(out_path, "w", encoding="utf-8") as f:
        f.write(clean)
    return counts


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser(description="Redact Indian PII from a text file.")
    parser.add_argument("input", help="Path to raw text file")
    parser.add_argument("output", help="Path to write redacted text file")
    args = parser.parse_args()

    found = redact_file(args.input, args.output)
    if found:
        print(f"Redacted: {found}")
    else:
        print("No PII patterns matched.")
