from __future__ import annotations
from typing import List, Dict, Any
from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session
import uuid
import os

from ..db import get_db
from ..config import settings
from ..models import Document, Chunk, Page

router = APIRouter(tags=["generation"])


class FlashcardsRequest(BaseModel):
    document_ids: List[uuid.UUID]
    count: int = 20
    scheme: str = "qa"  # qa|cloze


@router.post("/flashcards")
def flashcards(req: FlashcardsRequest, db: Session = Depends(get_db)):
    # deterministic selection by chunk id
    chunks = (
        db.query(Chunk)
        .filter(Chunk.document_id.in_(req.document_ids))
        .order_by(Chunk.id.asc())
        .limit(req.count)
        .all()
    )
    cards = []
    for ch in chunks:
        page = db.query(Page).filter(Page.id == ch.page_id).first() if ch.page_id else None
        txt = ch.text.strip()
        if req.scheme == "cloze":
            words = txt.split()
            hide = [w for w in words[:5]]
            front = txt
            for w in hide:
                front = front.replace(w, "____", 1)
            back = "; ".join(hide)
        else:
            front = f"What is the main idea of: {txt[:140]}?"
            back = txt[:400]
        cards.append({
            "front": front,
            "back": back,
            "source": {"document_id": str(ch.document_id), "page": page.page_number if page else 1},
        })
    return {"cards": cards}


@router.get("/flashcards/export")
def flashcards_export(document_ids: str, count: int = 50, scheme: str = "qa", db: Session = Depends(get_db)):
    # document_ids as comma-separated UUIDs for convenience
    ids = [x for x in document_ids.split(',') if x]
    chunks = (
        db.query(Chunk)
        .filter(Chunk.document_id.in_(ids))
        .order_by(Chunk.id.asc())
        .limit(count)
        .all()
    )
    import io, csv
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(["Front", "Back", "DocumentID", "Page"])
    for ch in chunks:
        page = db.query(Page).filter(Page.id == ch.page_id).first() if ch.page_id else None
        txt = ch.text.strip()
        if scheme == "cloze":
            words = txt.split()
            hide = [w for w in words[:5]]
            front = txt
            for w in hide:
                front = front.replace(w, "____", 1)
            back = "; ".join(hide)
        else:
            front = f"What is the main idea of: {txt[:140]}?"
            back = txt[:400]
        writer.writerow([front, back, str(ch.document_id), page.page_number if page else 1])
    from starlette.responses import Response
    return Response(content=buf.getvalue(), media_type='text/csv', headers={'Content-Disposition': 'attachment; filename="flashcards.csv"'})


class SlidesRequest(BaseModel):
    document_ids: List[uuid.UUID]
    theme: str = "clean"  # clean|dark
    outline: List[str] | None = None


@router.post("/slides")
def slides(req: SlidesRequest, db: Session = Depends(get_db)):
    # Build a basic PPTX from top chunks
    from pptx import Presentation
    from pptx.util import Inches, Pt
    prs = Presentation()
    title_slide_layout = prs.slide_layouts[0]
    slide = prs.slides.add_slide(title_slide_layout)
    slide.shapes.title.text = "Auto Slides"
    slide.placeholders[1].text = ", ".join([str(x) for x in req.document_ids])

    chunks = (
        db.query(Chunk)
        .filter(Chunk.document_id.in_(req.document_ids))
        .order_by(Chunk.id.asc())
        .limit(20)
        .all()
    )
    for ch in chunks:
        layout = prs.slide_layouts[1]
        s = prs.slides.add_slide(layout)
        s.shapes.title.text = (ch.section_path or "Topic")[:60]
        s.placeholders[1].text = ch.text[:800]

    os.makedirs(settings.storage_path, exist_ok=True)
    out_key = os.path.join(settings.storage_path, f"slides_{uuid.uuid4()}.pptx")
    prs.save(out_key)
    return {"pptx_storage_key": out_key, "preview_images": []}


class TranscribeRequest(BaseModel):
    document_id: uuid.UUID
    diarize: bool = False


@router.post("/transcribe")
def transcribe(req: TranscribeRequest, db: Session = Depends(get_db)):
    # Enqueue Celery task; return initial empty result and let SSE /status stream progress
    from ..tasks.worker import transcribe_task, celery_app
    doc = db.query(Document).filter(Document.id == req.document_id).first()
    if not doc:
        return {"segments": [], "srt_key": None, "vtt_key": None}
    async_res = transcribe_task.delay(str(doc.id), req.diarize)
    # the task will write artifacts and set result; client can poll /status/{job_id}
    return {"segments": [], "srt_key": None, "vtt_key": None, "job_id": async_res.id}
