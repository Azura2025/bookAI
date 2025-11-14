# DocAssist — Full‑Stack AI Document Assistant

**DocAssist** is a modern, full-stack AI document assistant inspired by CoralAI. It provides powerful document analysis capabilities with a clean, intuitive interface for uploading documents, chatting with them, generating summaries, and navigating results with citations.

## ✨ Key Features

- **Multi-format document support**: PDF, Word, PowerPoint, audio, and video files
- **AI-powered chat**: Ask questions and get answers with inline citations
- **Document summarization**: Generate brief or detailed summaries with citations
- **Modern UI**: Clean, responsive interface built with React and Material-UI
- **Real-time processing**: Background document processing with progress tracking
- **Citation navigation**: Click citations to jump directly to referenced content

## Quick Start (Docker)

Requirements: Docker + Docker Compose.

1. Copy `.env.example` to `.env` and adjust as needed.
2. Run: `docker compose up --build`
3. API available at `http://localhost:8000` (docs at `/docs`).
4. Frontend available at `http://localhost:5173`.

## Architecture

- Backend: FastAPI app with modular routers and Celery tasks for heavy workloads.
- Storage: Postgres + pgvector for text chunks and embeddings; MinIO/S3 for file objects; Redis for Celery broker.
- Embeddings: SentenceTransformers (configurable). LLM interface pluggable (local Llama/Mistral or external OpenAI/Gemini).
- Frontend: React (Vite) with routes for chat, viewer with highlights, summaries, flashcards/tutor, mind maps, presentations, and audio player.

## API Endpoints

- `POST /api/upload` — upload files (up to 500MB). Background extraction/OCR/transcription and embedding.
- `POST /api/ask` — QA over selected docs/tags with inline citations and conversation memory.
- `POST /api/summarise` — summarise documents/collections with adjustable depth and citations.

## Services Overview (MVP choices)

- Vector DB: Postgres + pgvector (good up to ~50M chunks).
- Extractors: pypdf + pdfminer.six; unstructured for DOCX/PPTX/HTML; pytesseract for scanned; ffmpeg + WhisperX for A/V with diarization.
- Embeddings: BAAI/bge-m3 (local) by default; optionally OpenAI text-embedding-3-large.
- Rerank: Cohere Rerank v3 or local bge-reranker-base.
- LLM: GPT-4o (cloud) or local llama-3.1-8b via Ollama.
- Generators: PowerPoint (python-pptx), mind map JSON/SVG, flashcards + spaced repetition, TTS (Coqui/Piper/Polly).

## Development

### Backend Development
```bash
cd backend
# Install dependencies
pip install -r requirements.txt
# Run database migrations
alembic upgrade head
# Start development server
uvicorn app.main:app --reload
```
API will be available at `http://localhost:8000` (docs at `/docs`)

### Frontend Development
```bash
cd frontend
# Install dependencies
npm install
# Copy environment file
cp .env.example .env
# Start development server
npm run dev
```
Frontend will be available at `http://localhost:5173`

### Full Stack Development
```bash
# Terminal 1: Start backend
cd backend && uvicorn app.main:app --reload

# Terminal 2: Start frontend
cd frontend && npm run dev
```

Or use Docker Compose for the complete stack:
```bash
docker compose up --build
```

### Environment and API keys

- Copy `.env.example` to `.env` and set at least:
  - `OPENAI_API_KEY` (for LLM = gpt-4o)
  - Optional: `COHERE_API_KEY` (Rerank v3), `HF_TOKEN` (WhisperX diarization)
- Compose reads `.env` for all services; local dev reads via pydantic settings.

### Database and migrations

- Configure `.env` or `backend/alembic.ini` connection.
- Create schema: `cd backend && alembic upgrade head`.
- Generate new migration: `alembic revision -m "desc"` then `alembic upgrade head`.

## Deployment

- Docker Compose for local and single‑host; Kubernetes manifests can be derived from compose.
- Enterprise: All services can run without sending data to third‑party APIs.

## Security & Privacy

- JWT auth (hooks ready; plug preferred provider). TLS recommended at ingress. Object storage encryption supported by MinIO/S3. Data retention/deletion policies to be configured per deployment.

## Frontend (DocAssist UI)

- **Stack**: React 18 + TypeScript, Vite, Material-UI, Zustand for state management
- **Features**:
  - Clean, modern interface with light/dark theme support
  - Responsive design for desktop and mobile
  - Real-time document upload with progress tracking
  - 3-panel chat interface (documents, conversation, controls)
  - PDF viewer with zoom and navigation
  - Citation badges with document/page references
  - Document library with filtering and search
- **Screens**: Landing page, authentication, dashboard, chat, document viewer, summary generator, settings

## Quick Test (Smoke)

Run stack:

- `cp .env.example .env` and set `OPENAI_API_KEY` (or temporarily test with `with_rerank=false` to avoid model downloads)
- `docker compose up --build`
- In another shell: `docker compose exec api alembic upgrade head`

Upload a PDF (500MB max):

- `curl -F "file=@/path/to/sample.pdf" -F "filename=sample.pdf" -F "content_type=application/pdf" http://localhost:8000/api/upload`

Wait for extract+embed (worker). Then list documents:

- `curl http://localhost:8000/api/documents`

Ask a question (no rerank for speed):

- `curl -X POST http://localhost:8000/api/ask -H 'Content-Type: application/json' -d '{"query":"What is this about?","document_ids":["<doc-uuid>"],"k":3,"with_rerank":false}'`

Get document metadata:

- `curl http://localhost:8000/api/document/<doc-uuid>`

Fetch highlights (after chunks exist):

- `curl http://localhost:8000/api/chunks/<chunk-id>/bboxes`

Summarise:

- `curl -X POST http://localhost:8000/api/summarise -H 'Content-Type: application/json' -d '{"document_ids":["<doc-uuid>"],"mode":"brief","target_tokens":300}'`

Flashcards (and export CSV):

- `curl -X POST http://localhost:8000/api/flashcards -H 'Content-Type: application/json' -d '{"document_ids":["<doc-uuid>"],"count":10,"scheme":"qa"}'`
- `curl -OJ "http://localhost:8000/api/flashcards/export?document_ids=<doc-uuid>&count=20&scheme=qa"`

Slides (demo template):

- `curl -X POST http://localhost:8000/api/slides -H 'Content-Type: application/json' -d '{"document_ids":["<doc-uuid>"],"theme":"clean"}'`

Transcribe (WhisperX, returns job id):

- `curl -X POST http://localhost:8000/api/transcribe -H 'Content-Type: application/json' -d '{"document_id":"<doc-uuid>","diarize":true}'`
- `curl http://localhost:8000/api/status/<job-id>`
