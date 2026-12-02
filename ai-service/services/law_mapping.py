"""
services/law_mapping.py

Rule #2: dual-law handling. India's criminal law framework transitioned
from IPC/CrPC/Indian Evidence Act to BNS/BNSS/BSA on 1 July 2024. Which
regime applies depends on the OFFENCE DATE (and transitional provisions),
NOT simply "old law = new law" substitution.

This module never asserts a single confident answer — it surfaces the
mapping as a HINT for retrieval and for the LLM prompt, and the prompt
itself (case_analysis_prompt.py) is instructed to present it with the
"verify applicability" caveat, never as settled fact.
"""

from datetime import datetime

TRANSITION_DATE = datetime(2024, 7, 1)

# A starting set of well-known, commonly-cited mappings — expand this table
# as your verified corpus grows. Each entry should eventually be backed by
# an actual source_url from prepare_corpus.py's corpus, not just this table.
IPC_TO_BNS = {
    "302": {"new_section": "103", "new_act": "BNS", "note": "Murder"},
    "376": {"new_section": "64", "new_act": "BNS", "note": "Rape"},
    "420": {"new_section": "318", "new_act": "BNS", "note": "Cheating"},
    "406": {"new_section": "316", "new_act": "BNS", "note": "Criminal breach of trust"},
    "498A": {"new_section": "85", "new_act": "BNS", "note": "Cruelty by husband/relatives"},
    "323": {"new_section": "115", "new_act": "BNS", "note": "Voluntarily causing hurt"},
    "354": {"new_section": "74", "new_act": "BNS", "note": "Assault on woman with intent to outrage modesty"},
}

CRPC_TO_BNSS = {
    "154": {"new_section": "173", "new_act": "BNSS", "note": "Information in cognizable cases (FIR)"},
    "161": {"new_section": "180", "new_act": "BNSS", "note": "Examination of witnesses by police"},
    "164": {"new_section": "183", "new_act": "BNSS", "note": "Recording of confessions and statements"},
}

IEA_TO_BSA = {
    "27": {"new_section": "23", "new_act": "BSA", "note": "Discovery of fact from information given by accused"},
    "65B": {"new_section": "63", "new_act": "BSA", "note": "Admissibility of electronic evidence"},
}


def determine_law_regime(incident_date_str: str | None) -> str:
    """
    Returns 'pre_july_2024', 'post_july_2024', or 'unclear'. Never guess
    confidently from an ambiguous date — 'unclear' is a valid, honest answer.
    """
    if not incident_date_str:
        return "unclear"

    for fmt in ("%Y-%m-%d", "%d-%m-%Y", "%d/%m/%Y", "%B %Y", "%Y"):
        try:
            parsed = datetime.strptime(incident_date_str.strip(), fmt)
            return "pre_july_2024" if parsed < TRANSITION_DATE else "post_july_2024"
        except ValueError:
            continue

    return "unclear"


def get_mapping_hint(old_section: str, old_act: str) -> dict | None:
    table = {"IPC": IPC_TO_BNS, "CRPC": CRPC_TO_BNSS, "IEA": IEA_TO_BSA}.get(old_act.upper())
    if not table:
        return None
    return table.get(old_section)


def build_law_regime_context(incident_date_str: str | None) -> str:
    """
    Produces a short text block to append to the LLM prompt, giving it the
    regime hint WITHOUT asserting a specific section mapping as fact — the
    LLM must still only cite sections that appear in RETRIEVED_LAWS.
    """
    regime = determine_law_regime(incident_date_str)

    if regime == "pre_july_2024":
        return (
            f"LAW_REGIME_HINT: The incident date ({incident_date_str}) is before 1 July 2024. "
            "The old framework (IPC/CrPC/Indian Evidence Act) likely applies, but confirm this "
            "against the retrieved law text and any transitional provisions — do not assume "
            "without checking RETRIEVED_LAWS."
        )
    if regime == "post_july_2024":
        return (
            f"LAW_REGIME_HINT: The incident date ({incident_date_str}) is on or after 1 July 2024. "
            "The new framework (BNS/BNSS/BSA) likely applies, but confirm this against the "
            "retrieved law text — do not assume without checking RETRIEVED_LAWS."
        )
    return (
        "LAW_REGIME_HINT: The incident date is unclear or not provided. Do not assume which "
        "legal framework (old IPC/CrPC/IEA vs new BNS/BNSS/BSA) applies — flag this as "
        "something the user needs to clarify before relying on any specific section."
    )
