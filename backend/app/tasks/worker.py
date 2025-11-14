import os
import uuid
from celery import Celery
from sqlalchemy.orm import Session

from ..config import settings
from ..db import SessionLocal
from ..models import Document, Page, Chunk
from ..services.embeddings import get_embedder
from ..services.chunker import chunk_page_text, LineBBox


celery_app = Celery("coral_worker", broker=settings.redis_url, backend=settings.redis_url)


@celery_app.task(name="extract_document")
def extract_document(document_id: str):
    # High-level pipeline: extract -> chunk -> embed -> store
    doc_uuid = uuid.UUID(document_id)
    db: Session = SessionLocal()
    try:
        doc = db.query(Document).filter(Document.id == doc_uuid).first()
        if not doc:
            return
        pages = extract_with_bboxes(doc.storage_key)
        # persist pages
        page_rows: list[Page] = []
        for p in pages:
            row = Page(document_id=doc.id, page_number=p["page_number"], text=p.get("text", ""), ocr=False)
            db.add(row)
            page_rows.append(row)
        db.flush()

        # chunk only; embeddings in separate task
        chunk_rows: list[Chunk] = []
        for p, row in zip(pages, page_rows):
            lines = [LineBBox(text=ln["text"], bbox=tuple(ln["bbox"])) for ln in p.get("lines", [])]
            chunks = chunk_page_text(p.get("text", ""), lines)
            for ch in chunks:
                c = Chunk(
                    document_id=doc.id,
                    page_id=row.id,
                    chunk_index=ch["chunk_index"],
                    text=ch["text"],
                    token_count=ch["token_count"],
                    bbox=ch["bbox"],
                    section_path=ch["section_path"],
                )
                db.add(c)
                chunk_rows.append(c)
        db.flush()
        db.commit()
    finally:
        db.close()


def extract_with_bboxes(path: str) -> list[dict]:
    # Extract per-page text and per-line bboxes using pdfminer.six
    pages: list[dict] = []
    ext = os.path.splitext(path.lower())[1]
    if ext == ".pdf":
        try:
            from pdfminer.high_level import extract_pages
            from pdfminer.layout import LTTextContainer, LTTextLine

            for page_number, layout in enumerate(extract_pages(path), start=1):
                lines: list[dict] = []
                full_text_parts: list[str] = []
                for element in layout:
                    if isinstance(element, LTTextContainer):
                        for line in element:
                            if isinstance(line, LTTextLine):
                                txt = line.get_text()
                                bbox = (line.x0, line.y0, line.x1, line.y1)
                                lines.append({"text": txt, "bbox": bbox})
                                full_text_parts.append(txt)
                text_joined = "".join(full_text_parts)
                if len(text_joined.strip()) < 10:
                    # OCR for scanned/low-text pages
                    try:
                        from pdf2image import convert_from_path
                        import pytesseract
                        imgs = convert_from_path(path, first_page=page_number, last_page=page_number)
                        if imgs:
                            ocr_text = pytesseract.image_to_string(imgs[0])
                            if ocr_text and len(ocr_text.strip()) > 0:
                                text_joined = ocr_text
                                lines = []
                    except Exception:
                        pass
                pages.append({
                    "page_number": page_number,
                    "text": text_joined,
                    "lines": lines,
                })
        except Exception:
            pages = [{"page_number": 1, "text": "", "lines": []}]
    else:
        # Generic extractor via unstructured
        try:
            from unstructured.partition.auto import partition
            elements = partition(filename=path)
            # Group by page_number if present
            page_map: dict[int, list[str]] = {}
            for el in elements:
                txt = str(el)
                pg = getattr(getattr(el, "metadata", None), "page_number", None) or 1
                page_map.setdefault(int(pg), []).append(txt)
            if not page_map:
                page_map[1] = [" "]
            for pg, texts in sorted(page_map.items()):
                pages.append({"page_number": int(pg), "text": "\n".join(texts), "lines": []})
        except Exception:
            try:
                with open(path, "r", encoding="utf-8", errors="ignore") as f:
                    pages = [{"page_number": 1, "text": f.read(), "lines": []}]
            except Exception:
                pages = [{"page_number": 1, "text": "", "lines": []}]
    return pages


@celery_app.task(name="embed_chunks")
def embed_chunks(document_id: str):
    db: Session = SessionLocal()
    try:
        from sqlalchemy import select
        doc_uuid = uuid.UUID(document_id)
        embedder = get_embedder()
        chunks = (
            db.query(Chunk)
            .filter(Chunk.document_id == doc_uuid, Chunk.embedding == None)  # noqa: E711
            .order_by(Chunk.id.asc())
            .all()
        )
        batch = [c.text for c in chunks]
        if not batch:
            return
        embs = embedder.encode(batch)
        for i, c in enumerate(chunks):
            c.embedding = embs[i].tolist()
        db.commit()
    finally:
        db.close()


@celery_app.task(name="transcribe")
def transcribe_task(document_id: str, diarize: bool = False):
    # WhisperX pipeline with graceful fallback
    db: Session = SessionLocal()
    try:
        doc_uuid = uuid.UUID(document_id)
        doc = db.query(Document).filter(Document.id == doc_uuid).first()
        if not doc:
            return {"segments": [], "srt_key": None, "vtt_key": None}
        audio_path = doc.storage_key
        segments = []
        srt_key = None
        vtt_key = None
        try:
            import torch
            import whisperx  # type: ignore
            device = "cuda" if torch.cuda.is_available() else "cpu"
            model = whisperx.load_model("medium", device)
            audio = whisperx.load_audio(audio_path)
            result = model.transcribe(audio)
            if diarize:
                diarize_model = whisperx.DiarizationPipeline(use_auth_token=None, device=device)
                diarize_segments = diarize_model(audio_path)
                result = whisperx.assign_word_speakers(diarize_segments, result)
            # convert to segments
            for seg in result.get("segments", []):
                segments.append({
                    "start": float(seg.get("start", 0.0)),
                    "end": float(seg.get("end", 0.0)),
                    "speaker": seg.get("speaker", "S1"),
                    "text": seg.get("text", ""),
                })
            # write SRT / VTT
            import os
            os.makedirs(settings.storage_path, exist_ok=True)
            base = os.path.splitext(os.path.basename(doc.filename))[0]
            srt_key = os.path.join(settings.storage_path, f"{base}.srt")
            vtt_key = os.path.join(settings.storage_path, f"{base}.vtt")
            with open(srt_key, "w", encoding="utf-8") as f:
                for i, s in enumerate(segments, start=1):
                    f.write(f"{i}\n")
                    def fmt(t):
                        import math
                        h = int(t // 3600)
                        m = int((t % 3600) // 60)
                        ssec = int(t % 60)
                        ms = int((t - int(t)) * 1000)
                        return f"{h:02d}:{m:02d}:{ssec:02d},{ms:03d}"
                    f.write(f"{fmt(s['start'])} --> {fmt(s['end'])}\n")
                    f.write(s["text"].strip() + "\n\n")
            with open(vtt_key, "w", encoding="utf-8") as f:
                f.write("WEBVTT\n\n")
                for s in segments:
                    def fmtv(t):
                        h = int(t // 3600)
                        m = int((t % 3600) // 60)
                        ssec = int(t % 60)
                        ms = int((t - int(t)) * 1000)
                        return f"{h:02d}:{m:02d}:{ssec:02d}.{ms:03d}"
                    f.write(f"{fmtv(s['start'])} --> {fmtv(s['end'])}\n")
                    f.write(s["text"].strip() + "\n\n")
        except Exception:
            # fallback deterministic segment
            segments = [{"start": 0.0, "end": 5.0, "speaker": "S1", "text": "Transcription pending."}]
        return {"segments": segments, "srt_key": srt_key, "vtt_key": vtt_key}
    finally:
        db.close()


@celery_app.task(name="generate_slides")
def generate_slides(job_id: str):
    # Deterministic template placeholder
    return {"pptx_storage_key": None, "preview_images": []}


@celery_app.task(name="generate_flashcards")
def generate_flashcards(job_id: str):
    # Deterministic placeholder
    return {"cards": []}
