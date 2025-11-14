from __future__ import annotations
from functools import lru_cache
from typing import List

import numpy as np

from ..config import settings


class Embedder:
    def __init__(self, model_name: str, dim: int):
        self.model_name = model_name
        self._model = None
        self.dim = dim

    def _ensure_loaded(self):
        if self._model is None:
            try:
                from sentence_transformers import SentenceTransformer

                self._model = SentenceTransformer(self.model_name)
            except Exception:
                self._model = None

    def encode(self, texts: List[str]) -> np.ndarray:
        self._ensure_loaded()
        if self._model is None:
            # Deterministic pseudo-embeddings for offline/dev
            rng = np.random.default_rng(42)
            return rng.normal(size=(len(texts), self.dim)).astype(np.float32)
        arr = self._model.encode(texts, normalize_embeddings=True)
        return np.asarray(arr, dtype=np.float32)


@lru_cache(maxsize=1)
def get_embedder() -> Embedder:
    return Embedder(settings.embedding_model, settings.embedding_dim)
