"""
services/ocr.py

Stage-1 text extraction: handles digital (text-layer) PDFs and plain text
directly. Scanned/handwritten documents need a real OCR API (Google Vision)
plugged in — see extract_with_vision_api() below, which is a stub until you
add GOOGLE_VISION_API_KEY and wire the actual API call.
"""

import os

import fitz  # PyMuPDF


def extract_text_from_pdf(file_path: str) -> str:
    """Extracts text directly from a digital PDF's text layer."""
    text_parts = []
    with fitz.open(file_path) as doc:
        for page in doc:
            text_parts.append(page.get_text())
    return "\n".join(text_parts).strip()


def looks_like_scanned_pdf(file_path: str, min_chars_per_page: int = 20) -> bool:
    """Rough heuristic: if a text-layer extraction returns almost nothing,
    the PDF is probably scanned/image-based and needs OCR instead."""
    with fitz.open(file_path) as doc:
        if len(doc) == 0:
            return True
        avg_chars = sum(len(p.get_text()) for p in doc) / len(doc)
        return avg_chars < min_chars_per_page


def extract_with_vision_api(file_path: str) -> str:
    """
    STUB — plug in Google Vision (or PaddleOCR) here for scanned/handwritten
    documents. Requires GOOGLE_VISION_API_KEY in .env.

    Left unimplemented deliberately: OCR API wiring is a real integration
    task (auth, image preprocessing, batching for multi-page PDFs) that
    deserves its own focused pass rather than a rushed stub that silently
    produces bad text on FIRs and court orders.
    """
    raise NotImplementedError(
        "Vision OCR not wired up yet. For now, digital (non-scanned) PDFs "
        "and .txt files are supported. Add Google Vision integration here "
        "when you're ready to handle scanned/handwritten documents."
    )


def extract_text(file_path: str) -> str:
    ext = os.path.splitext(file_path)[1].lower()

    if ext == ".txt":
        with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
            return f.read().strip()

    if ext == ".pdf":
        if looks_like_scanned_pdf(file_path):
            return extract_with_vision_api(file_path)
        return extract_text_from_pdf(file_path)

    raise ValueError(f"Unsupported file type: {ext}. Use .pdf or .txt for now.")
