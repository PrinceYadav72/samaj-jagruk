"""
services/llm.py

Calls the LLM API using the key from environment variables — never
hardcoded. Uses Gemini by default since it's the cheapest option to start
with; swap the client if you prefer Claude or GPT (the prompt contract in
prompts/case_analysis_prompt.py is provider-agnostic).
"""

import json
import os

import google.generativeai as genai

_configured = False


def _configure():
    global _configured
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key or api_key == "your-gemini-api-key-here":
        raise RuntimeError(
            "GEMINI_API_KEY is not set. Add your real key to .env "
            "(get one at https://aistudio.google.com) — never commit it to git."
        )
    genai.configure(api_key=api_key)
    _configured = True


def call_llm(system_prompt: str, user_prompt: str, model_override: str | None = None) -> dict:
    """
    Calls Gemini with the given prompts and returns the parsed JSON response.
    Raises if the model doesn't return valid JSON — callers should treat that
    as a failed analysis, not silently pass through malformed data.

    model_override lets cheap paths (Quick Brief) force a fast/cheap model
    (e.g. gemini-1.5-flash) regardless of the GEMINI_MODEL default used for
    Deep Analysis.
    """
    if not _configured:
        _configure()

    model_name = model_override or os.getenv("GEMINI_MODEL", "gemini-1.5-pro")
    model = genai.GenerativeModel(
        model_name=model_name,
        system_instruction=system_prompt,
        generation_config={"response_mime_type": "application/json"},
    )

    response = model.generate_content(user_prompt)

    try:
        return json.loads(response.text)
    except (json.JSONDecodeError, AttributeError) as e:
        raise RuntimeError(f"LLM did not return valid JSON: {e}\nRaw response: {response}")
