from __future__ import annotations
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from uuid import UUID

from ..db import get_db
from ..routers.auth import get_current_user_clerk
from ..models import Document, Page, User

router = APIRouter(tags=["documents"])


@router.get("/document/{doc_id}")
def get_document(doc_id: UUID, current_user: User = Depends(get_current_user_clerk), db: Session = Depends(get_db)):
    doc = db.query(Document).filter(Document.id == doc_id, Document.user_id == current_user.id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    pages = (
        db.query(Page)
        .filter(Page.document_id == doc.id)
        .order_by(Page.page_number.asc())
        .all()
    )
    # update page_count if missing
    if doc.page_count is None and pages:
        doc.page_count = len(pages)
        db.commit()
    return {
        "meta": {
            "id": str(doc.id),
            "filename": doc.filename,
            "mime_type": doc.mime_type,
            "bytes": doc.bytes,
            "page_count": doc.page_count,
            "status": doc.status,
            "created_at": doc.created_at.isoformat() if doc.created_at else None,
        },
        "pages": [
            {
                "page_number": p.page_number,
                "has_text": bool(p.text and p.text.strip()),
                "has_ocr": bool(p.ocr),
            }
            for p in pages
        ],
    }


@router.get("/documents")
def list_documents(current_user: User = Depends(get_current_user_clerk), db: Session = Depends(get_db)):
    from ..models import DocumentTag, Tag
    docs = db.query(Document).filter(Document.user_id == current_user.id).order_by(Document.created_at.desc()).all()
    # collect tags per doc
    tag_rows = (
        db.query(DocumentTag.document_id, Tag.id, Tag.name)
        .join(Tag, Tag.id == DocumentTag.tag_id)
        .all()
    )
    tags_map: dict[str, list[dict]] = {}
    for did, tid, name in tag_rows:
        key = str(did)
        tags_map.setdefault(key, []).append({"id": int(tid), "name": name})
    return [
        {
            "id": str(d.id),
            "filename": d.filename,
            "page_count": d.page_count,
            "status": d.status,
            "tags": tags_map.get(str(d.id), []),
        }
        for d in docs
    ]


@router.get("/tags")
def list_tags(current_user: User = Depends(get_current_user_clerk), db: Session = Depends(get_db)):
    from sqlalchemy import func
    from ..models import Tag, DocumentTag
    rows = (
        db.query(Tag.id, Tag.name, func.count(DocumentTag.document_id))
        .filter(Tag.user_id == current_user.id)
        .outerjoin(DocumentTag, DocumentTag.tag_id == Tag.id)
        .group_by(Tag.id, Tag.name)
        .order_by(Tag.name.asc())
        .all()
    )
    return [
        {"id": int(r[0]), "name": r[1], "count": int(r[2])}
        for r in rows
    ]


@router.get("/tags/{tag_id}/documents")
def tag_documents(tag_id: int, current_user: User = Depends(get_current_user_clerk), db: Session = Depends(get_db)):
    from ..models import DocumentTag, Document
    docs = (
        db.query(Document)
        .join(DocumentTag, DocumentTag.document_id == Document.id)
        .filter(DocumentTag.tag_id == tag_id, Document.user_id == current_user.id)
        .all()
    )
    return [
        {"id": str(d.id), "filename": d.filename, "page_count": d.page_count, "status": d.status}
        for d in docs
    ]


@router.get("/document/{doc_id}/file")
def get_document_file(doc_id: UUID, current_user: User = Depends(get_current_user_clerk), db: Session = Depends(get_db)):
    doc = db.query(Document).filter(Document.id == doc_id, Document.user_id == current_user.id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    # If S3 configured, return presigned URL (future). For now, stream local file
    try:
        return FileResponse(path=doc.storage_key, media_type=doc.mime_type or 'application/octet-stream', filename=doc.filename)
    except Exception:
        raise HTTPException(status_code=404, detail="File not accessible")


@router.get("/documents/meta")
def documents_meta(ids: str, current_user: User = Depends(get_current_user_clerk), db: Session = Depends(get_db)):
    id_list = [i for i in ids.split(',') if i]
    if not id_list:
        return []
    from sqlalchemy import or_
    q = db.query(Document).filter(Document.id.in_(id_list), Document.user_id == current_user.id)
    out = []
    for d in q.all():
        out.append({
            "id": str(d.id),
            "filename": d.filename,
            "url": f"/api/document/{d.id}/file",
        })
    return out
