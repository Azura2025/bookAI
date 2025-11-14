import uuid
from fastapi import APIRouter, Depends, Request, HTTPException
from sqlalchemy.orm import Session

from ..db import get_db
from ..routers.auth import get_current_user_clerk
from ..schemas import AskRequest, AskAnswer
from ..services.embeddings import get_embedder
from ..services.search import semantic_search, mmr_diversify, search_similar, mmr as mmr_candidates
from ..services.rerank import cross_encoder_rerank
from ..services.llm import get_llm, build_prompt, extract_citation_spans
from ..models import Chunk, Page, Document, Chat, Message, DocumentTag, User
from ..schemas import MachineCitation, Offset

router = APIRouter(tags=["qa"])


@router.post("/ask", response_model=AskAnswer)
def ask(req: AskRequest, current_user: User = Depends(get_current_user_clerk), db: Session = Depends(get_db)):
    embedder = get_embedder()
    # Resolve chat
    chat_id = req.chat_id
    chat = None
    if chat_id:
        chat = db.query(Chat).filter(Chat.id == chat_id).first()
        # Ensure the chat belongs to the current user
        if chat and chat.user_id != current_user.id:
            raise HTTPException(status_code=403, detail="Access denied to this chat")
    if chat is None:
        import uuid as _uuid
        chat = Chat(id=_uuid.uuid4(), user_id=current_user.id)
        db.add(chat)
        db.flush()
        chat_id = str(chat.id)

    # Save user message
    user_msg = Message(chat_id=chat.id, role="user", content=req.query, context={
        "document_ids": [str(x) for x in (req.document_ids or [])],
        "page_ranges": req.page_ranges and [pr.model_dump(by_alias=True) for pr in req.page_ranges] or None,
        "k": req.k,
    })
    db.add(user_msg)
    db.flush()

    # Resolve document set from tags if provided
    doc_ids = set(str(d) for d in (req.document_ids or []))
    if req.tag_ids:
        tag_docs = (
            db.query(DocumentTag.document_id)
            .filter(DocumentTag.tag_id.in_(req.tag_ids))
            .all()
        )
        for (did,) in tag_docs:
            doc_ids.add(str(did))

    # Per-document page ranges
    per_doc_ranges = None
    if req.page_ranges:
        per_doc_ranges = [(str(pr.document_id), pr.from_, pr.to) for pr in req.page_ranges]

    # Build history-aware query (weak follow-up boost)
    recent_msgs = (
        db.query(Message)
        .filter(Message.chat_id == chat.id)
        .order_by(Message.id.desc())
        .limit(6)
        .all()
    )
    hist_text = "\n".join(m.content for m in reversed(recent_msgs)) if recent_msgs else ""

    # 1) Retrieve candidates (top 50) using SQL for speed
    qvec = embedder.encode([ (hist_text + "\n" if hist_text else "") + req.query ])[0].tolist()
    initial_rows = search_similar(db, list(doc_ids) if doc_ids else None, qvec, limit=50)
    # Filter by page_ranges if provided
    if req.page_ranges:
        def in_ranges(row) -> bool:
            for pr in req.page_ranges or []:
                if str(row.get("document_id")) == str(pr.document_id):
                    lo = pr.from_ if pr.from_ is not None else -10**9
                    hi = pr.to if pr.to is not None else 10**9
                    pn = int(row.get("page_number") or 0)
                    if lo <= pn <= hi:
                        return True
            return True if not req.page_ranges else False
        initial_rows = [r for r in initial_rows if in_ranges(r)]

    # Include previous retrieval context as candidates with high base score
    last_assist = (
        db.query(Message)
        .filter(Message.chat_id == chat.id, Message.role == 'assistant')
        .order_by(Message.id.desc())
        .first()
    )
    if last_assist and last_assist.context and last_assist.context.get("retrieved_chunk_ids"):
        chunk_ids = last_assist.context.get("retrieved_chunk_ids")
        if isinstance(chunk_ids, list) and chunk_ids:
            extras = (
                db.query(Chunk, Page.page_number)
                .join(Page, Chunk.page_id == Page.id, isouter=True)
                .filter(Chunk.id.in_(chunk_ids))
                .all()
            )
            for ch, pg in extras:
                initial_rows.append({
                    "id": int(ch.id),
                    "document_id": ch.document_id,
                    "page_id": ch.page_id,
                    "page_number": pg or 1,
                    "section_path": ch.section_path,
                    "text": ch.text,
                    "score": 0.999,
                    "embedding": ch.embedding or [],
                })

    # 2) MMR diversify using candidate dicts with score and embeddings
    mmr_list = mmr_candidates(initial_rows, qvec, lambda_mult=0.7, k=min(16, max(8, req.k * 2))) if initial_rows else []

    # 3) Cross-encoder rerank to top 8
    passages = [r["text"] for r in mmr_list]
    order = cross_encoder_rerank(req.query, passages, top_k=max(1, req.k)) if req.with_rerank else list(range(min(len(passages), max(1, req.k))))
    top_rows = [mmr_list[i] for i in order]

    # Load ORM chunks for selected rows
    top_ids = [r["id"] for r in top_rows]
    top = (
        db.query(Chunk)
        .filter(Chunk.id.in_(top_ids))
        .all()
    )

    # 4) Build strict citation schema mapping to chunk ids and char offsets
    # 4) LLM prompt and generation (with inline [chunk_id] markers)
    passages = []
    for ch in top:
        page = db.query(Page).filter(Page.id == ch.page_id).first() if ch.page_id else None
        passages.append({"chunk_id": ch.id, "page_number": page.page_number if page else None, "text": ch.text})
    prompt = build_prompt(req.query, passages)
    llm = get_llm()
    raw = llm.generate(prompt)
    # Fallback: synthesize if empty
    if not raw:
        parts = []
        spans = []
        cursor = 0
        for ch in top:
            snippet = ch.text[:200].strip()
            piece = f"{snippet} [{ch.id}]"
            start = cursor + max(0, len(piece) - (len(piece) - len(snippet) - 1))
            parts.append(piece)
            cursor += len(piece) + 1
        raw = "\n".join(parts)
    spans = extract_citation_spans(raw)

    # Group occurrences by chunk_id -> offsets list
    offsets_map: dict[int, list[Offset]] = {}
    for cid, start, end in spans:
        offsets_map.setdefault(int(cid), []).append(Offset(start=int(start), end=int(end)))

    # Assign a color per document, and build machine citations with document_id + page
    palette = ["#FF6B6B", "#4D96FF", "#6BCB77", "#FFD93D", "#B980F0", "#FF8E72", "#00B8A9", "#F6416C"]
    doc_color: dict[str, str] = {}
    machine_citations: list[MachineCitation] = []
    for ch in top:
        offs = offsets_map.get(int(ch.id))
        if not offs:
            continue
        page_num = 1
        if ch.page_id:
            pn = db.query(Page.page_number).filter(Page.id == ch.page_id).scalar()
            if pn:
                page_num = int(pn)
        did = str(ch.document_id)
        if did not in doc_color:
            doc_color[did] = palette[len(doc_color) % len(palette)]
        machine_citations.append(
            MachineCitation(
                document_id=ch.document_id,
                page=page_num,
                chunk_id=int(ch.id),
                offsets=offs,
                color=doc_color[did],
            )
        )
    # Save assistant message and retrieval context
    used_documents = list({c.document_id for c in top})
    assist_msg = Message(chat_id=chat.id, role="assistant", content=raw, context={
        "retrieved_chunk_ids": [int(c.id) for c in top],
        "document_ids": used_documents,
        "page_ranges": req.page_ranges and [pr.model_dump() for pr in req.page_ranges] or None,
        "citations": [mc.model_dump() for mc in machine_citations],
    })
    db.add(assist_msg)
    db.commit()

    return AskAnswer(answer=raw, citations=machine_citations, used_documents=used_documents, chat_id=str(chat.id))



