from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..db import get_db
from ..routers.auth import get_current_user_clerk
from ..schemas import SummariseRequest, SummaryResponse, MachineCitation, Offset
from ..services.embeddings import get_embedder
from ..services.search import semantic_search_for_docs
from ..services.llm import get_llm, build_summary_prompt, extract_citation_spans
from ..models import Page, User

router = APIRouter(tags=["summaries"])


@router.post("/summarise", response_model=SummaryResponse)
def summarise(req: SummariseRequest, current_user: User = Depends(get_current_user_clerk), db: Session = Depends(get_db)):
    embedder = get_embedder()
    # Get relevant chunks for summarization
    chunks = semantic_search_for_docs(db, req.document_ids, limit=32, embedder=embedder, user_id=current_user.id)

    # Build passages for LLM
    passages = []
    for ch in chunks[:16]:  # Use top 16 chunks
        page = db.query(Page).filter(Page.id == ch.page_id).first() if ch.page_id else None
        passages.append({"chunk_id": ch.id, "page_number": page.page_number if page else None, "text": ch.text})

    # Generate summary with LLM
    prompt = build_summary_prompt(passages, req.mode, req.target_tokens)
    llm = get_llm()
    raw_summary = llm.generate(prompt)

    # Fallback if LLM fails
    if not raw_summary:
        raw_summary = f"{req.mode.capitalize()} summary synthesized from {len(chunks)} passages."
        spans = []
    else:
        spans = extract_citation_spans(raw_summary)

    # Group citation spans by chunk_id
    offsets_map: dict[int, list[Offset]] = {}
    for cid, start, end in spans:
        offsets_map.setdefault(int(cid), []).append(Offset(start=int(start), end=int(end)))

    # Build machine citations with document_id + page
    palette = ["#FF6B6B", "#4D96FF", "#6BCB77", "#FFD93D", "#B980F0", "#FF8E72", "#00B8A9", "#F6416C"]
    doc_color: dict[str, str] = {}
    machine_citations: list[MachineCitation] = []

    for ch in chunks[:8]:  # Use top 8 for citations
        offs = offsets_map.get(int(ch.id))
        if not offs:
            # Provide default citation if no specific spans found
            offs = [Offset(start=0, end=min(200, len(ch.text)))]

        page = db.query(Page).filter(Page.id == ch.page_id).first() if ch.page_id else None
        did = str(ch.document_id)
        if did not in doc_color:
            doc_color[did] = palette[len(doc_color) % len(palette)]

        machine_citations.append(
            MachineCitation(
                document_id=ch.document_id,
                page=page.page_number if page else 1,
                chunk_id=int(ch.id),
                offsets=offs,
                color=doc_color[did],
            )
        )

    return SummaryResponse(summary=raw_summary, citations=machine_citations)
