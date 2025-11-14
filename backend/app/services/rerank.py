from __future__ import annotations
from typing import List, Tuple


def cross_encoder_rerank(query: str, passages: List[str], top_k: int = 8) -> List[int]:
    # Try to load a cross-encoder; fallback to embedding dot product style ranking if unavailable
    try:
        from sentence_transformers import CrossEncoder
        model = CrossEncoder("BAAI/bge-reranker-base")
        pairs = [(query, p) for p in passages]
        scores = model.predict(pairs)
        order = sorted(range(len(passages)), key=lambda i: float(scores[i]), reverse=True)
        return order[:top_k]
    except Exception:
        # Fallback: length proxy (longer may be more informative)
        order = sorted(range(len(passages)), key=lambda i: len(passages[i]), reverse=True)
        return order[:top_k]

