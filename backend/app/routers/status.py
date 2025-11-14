from __future__ import annotations
from fastapi import APIRouter
from starlette.responses import StreamingResponse
from sse_starlette.sse import EventSourceResponse
import json

from ..tasks.worker import celery_app

router = APIRouter(tags=["status"])


@router.get("/status/{job_id}")
def get_status(job_id: str):
    res = celery_app.AsyncResult(job_id)
    return {"id": job_id, "state": res.state, "info": res.info if isinstance(res.info, dict) else None}


@router.get("/status/{job_id}/events")
async def sse_status(job_id: str):
    async def event_generator():
        import asyncio
        while True:
            res = celery_app.AsyncResult(job_id)
            payload = {"id": job_id, "state": res.state}
            if isinstance(res.info, dict):
                payload["info"] = res.info
            yield {"event": "status", "data": json.dumps(payload)}
            if res.state in ("SUCCESS", "FAILURE", "REVOKED"):
                break
            await asyncio.sleep(1.0)
    return EventSourceResponse(event_generator())

