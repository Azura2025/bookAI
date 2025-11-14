from __future__ import annotations
from typing import List, Optional, Tuple, Dict, Any
from sqlalchemy.orm import Session
from sqlalchemy import text

from ..models import Chunk, Document, Page
from .embeddings import Embedder
from ..utils.pages import parse_page_range
from sqlalchemy import text


def _select_chunks(db: Session, document_ids: Optional[List[str]], limit: int = 100) -> List[Chunk]:
    q = db.query(Chunk)
    if document_ids:
        q = q.filter(Chunk.document_id.in_(document_ids))
    return q.limit(limit).all()


def semantic_search(
    db: Session,
    query: str,
    document_ids: Optional[List[str]],
    top_k: int,
    embedder: Embedder,
    page_range: str | None = None,
    per_doc_ranges: Optional[List[tuple[str, int | None, int | None]]] = None,
) -> List[Chunk]:
    qvec = embedder.encode([query])[0].tolist()
    q = db.query(Chunk).join(Page, Chunk.page_id == Page.id, isouter=True)
    if document_ids:
        q = q.filter(Chunk.document_id.in_(document_ids))
    if page_range:
        contains = parse_page_range(page_range)
        if contains:
            # translate into SQL filter using OR ranges
            import re
            ranges = []
            parts = [p.strip() for p in page_range.split(',') if p.strip()]
            for part in parts:
                if '-' in part:
                    a, b = part.split('-', 1)
                    a = a.strip()
                    b = b.strip()
                    start = int(a) if a else 1
                    end = int(b) if b else 10**9
                    ranges.append((start, end))
                else:
                    n = int(part)
                    ranges.append((n, n))
            cond = None
            from sqlalchemy import or_, and_
            for lo, hi in ranges:
                c = and_(Page.page_number >= lo, Page.page_number <= hi)
                cond = c if cond is None else or_(cond, c)
            if cond is not None:
                q = q.filter(cond)
    # Per-doc page ranges
    if per_doc_ranges:
        from sqlalchemy import or_, and_
        cond = None
        for did, lo, hi in per_doc_ranges:
            c = and_(Chunk.document_id == did)
            if lo is not None:
                c = and_(c, Page.page_number >= lo)
            if hi is not None:
                c = and_(c, Page.page_number <= hi)
            cond = c if cond is None else or_(cond, c)
        if cond is not None:
            q = q.filter(cond)

    # cosine distance (<=>) ordering
    q = q.order_by(Chunk.embedding.cosine_distance(qvec)).limit(top_k)
    return q.all()


def semantic_search_for_docs(db: Session, document_ids: List[str], limit: int, embedder: Embedder, user_id: int = None) -> List[Chunk]:
    # Simple sampling: if no specific query, just pull by doc filter and limit
    q = db.query(Chunk).join(Chunk.document)
    if document_ids:
        q = q.filter(Chunk.document_id.in_(document_ids))
    if user_id:
        q = q.filter(Document.user_id == user_id)
    return q.limit(limit).all()


def mmr_diversify(query_vec, doc_vecs: List[List[float]], top_k: int = 8, lambda_mult: float = 0.5) -> List[int]:
    import numpy as np
    Q = np.array(query_vec, dtype=np.float32)
    D = np.array(doc_vecs, dtype=np.float32)
    # normalize
    def norm(a):
        n = np.linalg.norm(a, axis=-1, keepdims=True) + 1e-8
        return a / n
    Qn = norm(Q)
    Dn = norm(D)
    sims = Dn @ Qn
    selected = []
    candidate_idxs = set(range(len(doc_vecs)))
    for _ in range(min(top_k, len(doc_vecs))):
        if not selected:
            i = int(np.argmax(sims))
            selected.append(i)
            candidate_idxs.remove(i)
            continue
        max_div = -1e9
        best_i = None
        for i in candidate_idxs:
            redundancy = max([float(Dn[i] @ Dn[j]) for j in selected])
            score = lambda_mult * float(sims[i]) - (1 - lambda_mult) * redundancy
            if score > max_div:
                max_div = score
                best_i = i
        selected.append(best_i)  # type: ignore
        candidate_idxs.remove(best_i)  # type: ignore
    return selected


def search_similar(db: Session, document_ids: list[str] | None, query_vec, limit: int = 50):
    sql = text(
        """
      SELECT chunks.id, chunks.document_id, chunks.page_id, pages.page_number, chunks.section_path, chunks.text,
             1 - (chunks.embedding <#> :q) AS score
      FROM chunks
      JOIN pages ON pages.id = chunks.page_id
      WHERE (:doc_ids_is_null OR chunks.document_id = ANY(:doc_ids))
      ORDER BY chunks.embedding <#> :q
      LIMIT :lim
    """
    )
    rows = db.execute(
        sql,
        {
            "q": query_vec,
            "lim": limit,
            "doc_ids": document_ids,
            "doc_ids_is_null": document_ids is None,
        },
    ).mappings().all()
    # Load embeddings for MMR; fetch in one query
    ids = [r["id"] for r in rows]
    if not ids:
        return []
    embed_map: Dict[int, List[float]] = {}
    # Use ORM to get embeddings as Python lists
    for ch in (
        db.query(Chunk.id, Chunk.embedding)
        .filter(Chunk.id.in_(ids))
        .all()
    ):
        embed_map[int(ch[0])] = list(ch[1]) if ch[1] is not None else []
    out = []
    for r in rows:
        d = dict(r)
        d["embedding"] = embed_map.get(int(d["id"]), [])
        out.append(d)
    return out


def _cos(a: List[float], b: List[float]) -> float:
    import numpy as np
    A = np.asarray(a, dtype=np.float32)
    B = np.asarray(b, dtype=np.float32)
    denom = (np.linalg.norm(A) * np.linalg.norm(B)) + 1e-8
    return float((A @ B) / denom)


def mmr(candidates: List[Dict[str, Any]], query_vec, lambda_mult: float = 0.7, k: int = 8) -> List[Dict[str, Any]]:
    selected: List[Dict[str, Any]] = []
    rest = candidates[:]
    while rest and len(selected) < k:
        best = None
        best_score = -1e9
        for c in rest:
            sim_q = float(c.get("score", 0.0))
            sim_s = max(_cos(c.get("embedding", []), s.get("embedding", [])) for s in selected) if selected else 0.0
            score = lambda_mult * sim_q - (1 - lambda_mult) * sim_s
            if score > best_score:
                best, best_score = c, score
        selected.append(best)  # type: ignore
        rest.remove(best)  # type: ignore
    return selected
