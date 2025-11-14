import uuid
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field


class UploadResponse(BaseModel):
    document_id: uuid.UUID


class PageRangeItem(BaseModel):
    document_id: uuid.UUID
    from_: int | None = Field(default=None, alias="from")
    to: int | None = None


class AskRequest(BaseModel):
    chat_id: Optional[str] = None
    query: str
    document_ids: Optional[List[uuid.UUID]] = None
    tag_ids: Optional[List[int]] = None
    page_ranges: Optional[List[PageRangeItem]] = None
    k: int = 8
    with_rerank: bool = True


class CitationRef(BaseModel):
    key: int
    document_id: uuid.UUID
    page_id: int | None = None
    page_number: int | None = None
    chunk_id: int | None = None
    document_name: str | None = None
    color: str
    chunk_char_start: int
    chunk_char_end: int


class Offset(BaseModel):
    start: int
    end: int


class MachineCitation(BaseModel):
    document_id: uuid.UUID
    page: int
    chunk_id: int
    offsets: List[Offset]
    color: str | None = None


class AskAnswer(BaseModel):
    answer: str
    citations: List[MachineCitation]
    used_documents: List[uuid.UUID]
    chat_id: str


class SummariseRequest(BaseModel):
    document_ids: List[uuid.UUID]
    mode: str = "brief"  # brief|detailed
    target_tokens: int = 400


class SummaryResponse(BaseModel):
    summary: str
    citations: List[MachineCitation]


# Authentication schemas
class UserCreate(BaseModel):
    username: str
    email: str
    full_name: str | None = None
    password: str


class UserResponse(BaseModel):
    id: int
    username: str
    email: str
    full_name: str | None = None
    is_active: bool = True
    created_at: Any


class Token(BaseModel):
    access_token: str
    token_type: str


class TokenData(BaseModel):
    username: str | None = None
