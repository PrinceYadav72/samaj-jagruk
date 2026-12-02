"""
train_embeddings.py

What this actually trains: NOT a full LLM from scratch (that needs
millions of dollars of compute and isn't realistic for a startup). This
fine-tunes a small, already-strong open embedding model on YOUR legal
corpus, so semantic search ("find relevant sections/judgments for this
case") gets noticeably better than using the base model out of the box.

This embedding model is what powers retrieval in the RAG pipeline:
  case facts -> [THIS MODEL] -> relevant law/judgment chunks -> LLM

Input: training_pairs.jsonl — one JSON object per line:
  {"query": "<plain-language description of a legal issue>",
   "positive": "<the corpus chunk that actually answers it>"}

You generate these pairs from real usage over time (e.g. "case facts that
led to section X being shown" -> section X's text), or bootstrap an initial
set by hand/using an LLM to draft candidate pairs from your verified corpus
(prepare_corpus.py output) and having a human review them before training.

Usage:
    pip install -r ../requirements.txt
    python train_embeddings.py --pairs training_pairs.jsonl --out ../models/legal-embedder-v1
"""

import argparse
import json

from sentence_transformers import InputExample, SentenceTransformer, losses
from sentence_transformers.evaluation import EmbeddingSimilarityEvaluator
from torch.utils.data import DataLoader


def load_pairs(path: str):
    examples = []
    with open(path, "r", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if not line:
                continue
            row = json.loads(line)
            examples.append(InputExample(texts=[row["query"], row["positive"]]))
    return examples


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--pairs", required=True, help="Path to training_pairs.jsonl")
    parser.add_argument(
        "--base_model",
        default="sentence-transformers/paraphrase-multilingual-mpnet-base-v2",
        help="Base model — multilingual by default (handles Hindi + English legal text)",
    )
    parser.add_argument("--out", default="../models/legal-embedder-v1")
    parser.add_argument("--epochs", type=int, default=4)
    parser.add_argument("--batch_size", type=int, default=16)
    args = parser.parse_args()

    print(f"Loading base model: {args.base_model}")
    model = SentenceTransformer(args.base_model)

    train_examples = load_pairs(args.pairs)
    print(f"Loaded {len(train_examples)} training pairs")

    if len(train_examples) < 50:
        print(
            "WARNING: fewer than 50 pairs. Fine-tuning on this little data risks making "
            "the model worse, not better. Collect more verified pairs before training, "
            "or skip fine-tuning and just use the base multilingual model for now."
        )

    train_dataloader = DataLoader(train_examples, shuffle=True, batch_size=args.batch_size)

    # MultipleNegativesRankingLoss: good default for query->relevant-passage retrieval
    train_loss = losses.MultipleNegativesRankingLoss(model)

    print(f"Fine-tuning for {args.epochs} epochs...")
    model.fit(
        train_objectives=[(train_dataloader, train_loss)],
        epochs=args.epochs,
        warmup_steps=int(0.1 * len(train_dataloader) * args.epochs),
        output_path=args.out,
        show_progress_bar=True,
    )

    print(f"\nSaved fine-tuned embedding model to: {args.out}")
    print("Load it later with: SentenceTransformer('" + args.out + "')")


if __name__ == "__main__":
    main()
