"""
services/citations.py

The trust layer: checks every law/judgment the LLM cited in its response
against what was actually retrieved from the verified corpus. Anything the
LLM mentions that wasn't in the retrieved context gets dropped — the LLM
is never trusted to cite from its own memory.
"""


def _matches_any(claimed: dict, verified_records: list[dict], key_fields: list[str]) -> bool:
    for record in verified_records:
        if all(str(claimed.get(f, "")).strip().lower() == str(record.get(f, "")).strip().lower()
               for f in key_fields if claimed.get(f)):
            return True
    return False


def verify_citations(analysis: dict, retrieved_laws: list[dict], retrieved_judgments: list[dict]) -> dict:
    """
    Filters analysis["applicable_law"] and analysis["similar_past_cases"] to
    only entries that match a record actually present in the retrieved,
    verified corpus results. Mutates and returns the analysis dict.
    """
    verified_laws = []
    for law in analysis.get("applicable_law", []):
        if _matches_any(law, retrieved_laws, ["act", "section"]):
            law["source_verified"] = True
            verified_laws.append(law)
        else:
            # Unverifiable — drop rather than show as authoritative
            print(f"DROPPED unverified law citation: {law.get('act')} {law.get('section')}")
    analysis["applicable_law"] = verified_laws

    verified_judgments = []
    for judgment in analysis.get("similar_past_cases", []):
        if _matches_any(judgment, retrieved_judgments, ["case_name", "citation"]):
            verified_judgments.append(judgment)
        else:
            print(f"DROPPED unverified judgment citation: {judgment.get('case_name')}")
    analysis["similar_past_cases"] = verified_judgments

    return analysis
