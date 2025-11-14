from __future__ import annotations
from typing import List, Tuple
import itertools

from ..models import Chunk, Page, Document
from ..schemas import CitationRef


COLORS = [
    "#FF6B6B",
    "#4D96FF",
    "#6BCB77",
    "#FFD93D",
    "#B980F0",
    "#FF8E72",
]


def build_citations(chunks: List[Chunk]) -> Tuple[List[CitationRef], list]:
    citations: List[CitationRef] = []
    refs = []
    color_cycle = itertools.cycle(COLORS)
    doc_color = {}

    for idx, ch in enumerate(chunks, start=1):
        doc_id = ch.document_id
        if doc_id not in doc_color:
            doc_color[doc_id] = next(color_cycle)
        color = doc_color[doc_id]

        page_number = ch.page.page_number if getattr(ch, 'page', None) else None
        doc_name = ch.document.filename if getattr(ch, 'document', None) else str(doc_id)

        citations.append(
            CitationRef(
                key=idx,
                document_id=doc_id,
                page_id=ch.page_id,
                page_number=page_number,
                chunk_id=ch.id,
                document_name=doc_name,
                color=color,
                chunk_char_start=0,
                chunk_char_end=min(120, len(ch.text)),
            )
        )
        refs.append(
            {
                "key": idx,
                "document_id": str(doc_id),
                "document_name": doc_name,
                "page_number": page_number,
                "chunk_id": ch.id,
                "color": color,
            }
        )
    return citations, refs
