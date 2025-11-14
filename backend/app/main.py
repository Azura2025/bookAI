from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .routers import upload, ask, summarise, documents, generation, status, chunks, auth
from .db import Base, engine


def create_app() -> FastAPI:
    app = FastAPI(title="CoralAI+ Backend", version="0.1.0")

    app.add_middleware(
        CORSMiddleware,
        allow_origins=["http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:3000"],
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        allow_headers=["*"],
    )

    app.include_router(auth.router, prefix="/api")
    app.include_router(upload.router, prefix="/api")
    app.include_router(ask.router, prefix="/api")
    app.include_router(summarise.router, prefix="/api")
    app.include_router(documents.router, prefix="/api")
    app.include_router(generation.router, prefix="/api")
    app.include_router(status.router, prefix="/api")
    app.include_router(chunks.router, prefix="/api")

    @app.get("/")
    def root():
        return {"status": "ok", "service": "coral-ai-plus"}

    return app


app = create_app()
