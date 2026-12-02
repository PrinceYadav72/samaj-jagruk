"""
services/retrieval.py

Loads the verified legal corpus (built by ai-model/scripts/prepare_corpus.py)
and the embedding model (base or fine-tuned by ai-model/scripts/train_embeddings.py),
and answers retrieval queries with the actual sourced records — never
inventing a law or judgment. This is what feeds RETRIEVED_LAWS and
RETRIEVED_JUDGMENTS into the LLM prompt.
"""

import json
import os

from sentence_transformers import SentenceTransformer, util

_model = None
_corpus = []
_corpus_embeddings = None


def _load():
    global _model, _corpus, _corpus_embeddings

    model_path = os.getenv("EMBEDDING_MODEL_PATH", "../ai-model/models/legal-embedder-v1")
    if os.path.isdir(model_path):
        _model = SentenceTransformer(model_path)
    else:
        # Fine-tuned model not built yet — fall back to a solid multilingual base model
        _model = SentenceTransformer("sentence-transformers/paraphrase-multilingual-mpnet-base-v2")

    corpus_path = os.getenv("CORPUS_PATH", "./data/corpus.jsonl")
    _corpus = []
    if os.path.exists(corpus_path):
        with open(corpus_path, "r", encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if line:
                    _corpus.append(json.loads(line))

    if _corpus:
        texts = [r["text"] for r in _corpus]
        _corpus_embeddings = _model.encode(texts, convert_to_tensor=True, show_progress_bar=False)
    else:
        _corpus_embeddings = None


def retrieve(query: str, top_k: int = 5, record_type: str | None = None) -> list[dict]:
    """
    Returns up to top_k records from the verified corpus most similar to
    `query`. Optionally filter by record_type ("act_section" | "judgment").
    Returns [] if the corpus hasn't been built yet — callers must treat an
    empty result as "nothing verified was found", never fill the gap
    themselves.
    """
    if _model is None:
        _load()

    if not _corpus or _corpus_embeddings is None:
        return []

    query_embedding = _model.encode(query, convert_to_tensor=True, show_progress_bar=False)
    scores = util.cos_sim(query_embedding, _corpus_embeddings)[0]

    ranked = sorted(
        [(float(scores[i]), record) for i, record in enumerate(_corpus)],
        key=lambda x: x[0],
        reverse=True,
    )

    if record_type:
        ranked = [r for r in ranked if r[1].get("type") == record_type]

    return [record for _, record in ranked[:top_k]]


def retrieve_laws(query: str, top_k: int = 5) -> list[dict]:
    return retrieve(query, top_k=top_k, record_type="act_section")


def retrieve_judgments(query: str, top_k: int = 5) -> list[dict]:
    return retrieve(query, top_k=top_k, record_type="judgment")
