"""
prepare_corpus.py

Turns a folder of raw legal text files into a structured JSONL corpus that
your citation-verification layer can actually use later.

IMPORTANT — read before collecting data "jagah jagah se":
- Central Acts (BNS, BNSS, BSA, CPC, Constitution, Limitation Act, etc.) are
  government works — safe to use.
- Supreme Court / High Court judgments are, per Indian copyright law and SC
  practice, generally usable for legal research/analysis purposes — but
  ALWAYS keep the source citation attached (see below), never strip it.
- Do NOT scrape and reuse copyrighted commentary, textbooks, or paywalled
  case-law databases (Manupatra, SCC Online, etc.) — that content belongs to
  those publishers, and stripping their formatting doesn't make it yours.
  Use official sources (India Code, Supreme Court website, e-Courts, High
  Court websites) or genuinely open datasets instead.
- Every record below REQUIRES a source field. The point of this corpus is to
  power citation verification — an entry with no traceable source is not
  usable in the product, so don't bother collecting it.

Expected input: a folder of .txt files, one document per file, with a
matching .meta.json file per document holding the source metadata, e.g.:

  ipc_420.txt
  ipc_420.meta.json   ->  {"type": "act_section", "act": "IPC", "section": "420",
                            "source_url": "https://...", "verified": true}

Output: corpus.jsonl — one JSON object per line, PII-redacted, ready for
embedding fine-tuning (train_embeddings.py) or retrieval indexing.
"""

import json
import os
import sys
from pathlib import Path

sys.path.append(os.path.dirname(__file__))
from redact_pii import redact  # noqa: E402


def build_corpus(input_dir: str, output_path: str) -> int:
    input_dir = Path(input_dir)
    records = []

    for txt_path in sorted(input_dir.glob("*.txt")):
        meta_path = txt_path.with_suffix("").with_suffix(".meta.json")
        if not meta_path.exists():
            print(f"SKIP {txt_path.name}: no matching .meta.json (source metadata required)")
            continue

        with open(txt_path, "r", encoding="utf-8", errors="ignore") as f:
            raw_text = f.read().strip()
        with open(meta_path, "r", encoding="utf-8") as f:
            meta = json.load(f)

        if not meta.get("source_url"):
            print(f"SKIP {txt_path.name}: meta.json missing source_url — cannot verify later")
            continue

        clean_text, pii_found = redact(raw_text)
        if pii_found:
            print(f"  redacted PII in {txt_path.name}: {pii_found}")

        records.append(
            {
                "id": txt_path.stem,
                "text": clean_text,
                "type": meta.get("type", "unknown"),  # act_section | judgment | other
                "act": meta.get("act"),
                "section": meta.get("section"),
                "court": meta.get("court"),
                "case_name": meta.get("case_name"),
                "date": meta.get("date"),
                "citation": meta.get("citation"),
                "source_url": meta["source_url"],
                "verified": bool(meta.get("verified", False)),
            }
        )

    with open(output_path, "w", encoding="utf-8") as f:
        for r in records:
            f.write(json.dumps(r, ensure_ascii=False) + "\n")

    print(f"\nWrote {len(records)} records to {output_path}")
    return len(records)


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser(description="Build a sourced legal corpus (JSONL) from raw text + metadata.")
    parser.add_argument("input_dir", help="Folder containing .txt + .meta.json pairs")
    parser.add_argument("output", help="Path to write corpus.jsonl")
    args = parser.parse_args()

    build_corpus(args.input_dir, args.output)
