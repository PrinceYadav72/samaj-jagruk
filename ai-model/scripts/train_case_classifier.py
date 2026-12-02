"""
train_case_classifier.py

A small, genuinely trainable-in-house model: given a citizen's plain-language
case description, predict the case type (Property / Consumer / Family /
Criminal / Civil / Other) and flag likely legal issues. Useful for
auto-tagging a new case and routing it to the right law/judgment retrieval
before the LLM even sees it.

This uses TF-IDF + Logistic Regression, not a transformer — deliberately.
For a few thousand labeled examples (which is realistic for you to collect
early on), a classical model like this will be more reliable, faster to
train, and easier to debug than fine-tuning a transformer on too little
data. Swap in a transformer later once you have tens of thousands of
labeled examples.

Input: labeled_cases.csv with columns: description,case_type
(description = redacted, plain-language case text; case_type = the label)

Usage:
    pip install -r ../requirements.txt
    python train_case_classifier.py --data labeled_cases.csv --out ../models/case-classifier-v1.joblib
"""

import argparse

import joblib
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import classification_report
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--data", required=True, help="Path to labeled_cases.csv")
    parser.add_argument("--out", default="../models/case-classifier-v1.joblib")
    parser.add_argument("--test_size", type=float, default=0.2)
    args = parser.parse_args()

    df = pd.read_csv(args.data)
    if "description" not in df.columns or "case_type" not in df.columns:
        raise ValueError("CSV must have 'description' and 'case_type' columns")

    df = df.dropna(subset=["description", "case_type"])
    print(f"Loaded {len(df)} labeled examples across {df['case_type'].nunique()} case types")
    print(df["case_type"].value_counts())

    if len(df) < 100:
        print(
            "\nWARNING: fewer than 100 labeled examples. The model below will train, "
            "but accuracy on real cases will likely be poor until you have more labels. "
            "Consider starting with rule-based keyword tagging in production and "
            "switching to this model once you've collected enough real, reviewed cases."
        )

    X_train, X_test, y_train, y_test = train_test_split(
        df["description"], df["case_type"], test_size=args.test_size, random_state=42, stratify=df["case_type"]
    )

    pipeline = Pipeline(
        [
            ("tfidf", TfidfVectorizer(max_features=20000, ngram_range=(1, 2), sublinear_tf=True)),
            ("clf", LogisticRegression(max_iter=1000, class_weight="balanced")),
        ]
    )

    print("\nTraining...")
    pipeline.fit(X_train, y_train)

    print("\nEvaluation on held-out test set:")
    y_pred = pipeline.predict(X_test)
    print(classification_report(y_test, y_pred))

    joblib.dump(pipeline, args.out)
    print(f"\nSaved model to: {args.out}")
    print("Load it later with: joblib.load('" + args.out + "')")


if __name__ == "__main__":
    main()
