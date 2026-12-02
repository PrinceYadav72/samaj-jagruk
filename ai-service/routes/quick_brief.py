"""
routes/quick_brief.py

The cheap path: POST the case's intake JSON (already collected by the
wizard, zero cost so far) -> one Gemini Flash call -> structured brief.
No OCR, no vector retrieval, no citation-verification pass — that's the
whole point of this being the "free-tier killer feature".
"""

import os

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from prompts.quick_brief_prompt import QUICK_BRIEF_SYSTEM_PROMPT, build_quick_brief_prompt
from services import llm

router = APIRouter()


class QuickBriefRequest(BaseModel):
    case_intake: dict


@router.post("/quick-brief")
async def generate_quick_brief(payload: QuickBriefRequest):
    if not payload.case_intake:
        raise HTTPException(status_code=400, detail="case_intake is required")

    user_prompt = build_quick_brief_prompt(payload.case_intake)
    flash_model = os.getenv("GEMINI_FLASH_MODEL", "gemini-1.5-flash")

    try:
        brief = llm.call_llm(QUICK_BRIEF_SYSTEM_PROMPT, user_prompt, model_override=flash_model)
    except RuntimeError as e:
        raise HTTPException(status_code=502, detail=str(e))

    # Belt-and-braces disclaimer, same pattern as the deep-analysis route
    brief["disclaimer"] = (
        "This is a quick summary based only on what you've entered so far — it is not legal "
        "advice and does not reflect verified law or precedent. For sourced legal research, "
        "use Deep Analysis. Please consult a licensed advocate before taking any action."
    )

    return {"quick_brief": brief}
