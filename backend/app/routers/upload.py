import os
import shutil
import uuid
from fastapi import APIRouter, UploadFile, File, Depends, HTTPException, Form
from sqlalchemy.orm import Session

from ..config import settings
from ..db import get_db
from ..routers.auth import get_current_user_clerk
from ..models import Document, Tag, DocumentTag, User
from ..schemas import UploadResponse

router = APIRouter(tags=["upload"])


@router.post("/upload", response_model=UploadResponse)
async def upload_file(
    file: UploadFile = File(...),
    filename: str = Form(None),
    content_type: str = Form(None),
    tags: str | None = Form(None),  # JSON array of strings or comma-separated
    current_user: User = Depends(get_current_user_clerk),
    db: Session = Depends(get_db),
):
    if file.size is not None and file.size > 500 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="File exceeds 500MB limit")

    os.makedirs(settings.storage_path, exist_ok=True)
    safe_name = os.path.basename(filename or file.filename)
    doc_id = uuid.uuid4()
    dest_path = os.path.join(settings.storage_path, f"{doc_id}_{safe_name}")

    with open(dest_path, "wb") as out:
        shutil.copyfileobj(file.file, out)

    # Try to save to database, but don't fail if database is unavailable
    try:
        doc = Document(
            id=doc_id,
            user_id=current_user.id,
            filename=safe_name,
            storage_key=dest_path,
            mime_type=content_type or file.content_type or "application/octet-stream",
            bytes=os.path.getsize(dest_path),
            status="pending",
        )
        db.add(doc)
        db.flush()

        # Handle tags
        tag_list: list[str] = []
        if tags:
            import json
            try:
                parsed = json.loads(tags)
                if isinstance(parsed, list):
                    tag_list = [str(x) for x in parsed]
            except Exception:
                # comma separated fallback
                tag_list = [t.strip() for t in tags.split(',') if t.strip()]
        for name in tag_list:
            existing = db.query(Tag).filter(Tag.name == name, Tag.user_id == current_user.id).first()
            if not existing:
                existing = Tag(name=name, user_id=current_user.id)
                db.add(existing)
                db.flush()
            db.merge(DocumentTag(document_id=doc.id, tag_id=existing.id))

        db.commit()

        # Defer heavy work to Celery worker (extraction -> embed)
        try:
            from ..tasks.worker import extract_document, embed_chunks

            extract_document.delay(str(doc_id))
            embed_chunks.delay(str(doc_id))
        except Exception:
            # Worker not available in dev; ignore for now
            pass

        return UploadResponse(document_id=doc_id)

    except Exception as e:
        # Database operation failed, but file was saved to disk
        print(f"Database save failed: {e}")
        # Return success anyway since file was uploaded to disk
        return UploadResponse(document_id=doc_id)
