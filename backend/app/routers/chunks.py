from __future__ import annotations
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..db import get_db
from ..models import Chunk, Page

router = APIRouter(tags=["chunks"])


@router.get("/chunks/{chunk_id}/bboxes")
def get_chunk_bboxes(chunk_id: int, db: Session = Depends(get_db)):
    ch = db.query(Chunk).filter(Chunk.id == chunk_id).first()
    if not ch:
        raise HTTPException(status_code=404, detail="Chunk not found")
    page_num = None
    if ch.page_id:
        page_num = db.query(Page.page_number).filter(Page.id == ch.page_id).scalar()
    return {
        "chunk_id": int(ch.id),
        "document_id": str(ch.document_id),
        "page_number": int(page_num) if page_num else None,
        "bboxes": ch.bbox or [],
    }

