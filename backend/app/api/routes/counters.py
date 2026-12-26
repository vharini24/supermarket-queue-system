import time

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from app.core.security import admin_only, staff_or_admin
from app.services.optimisation.queue_manager import store
from app.services.optimisation.workload import wait_seconds

router = APIRouter()


class CounterStatus(BaseModel):
    is_open: bool


@router.get("/counters", dependencies=[Depends(staff_or_admin)])
def list_counters():
    """Staff screen data."""
    with store.lock:
        now = time.time()
        return [{
            "counter_id": c.counter_id,
            "is_open": c.is_open,
            "active_visit": c.active.visit_id if c.active else None,
            "waiting": [v.visit_id for v in c.waiting],
            "wait_seconds": wait_seconds(c, now),
        } for c in store.counters.values()]


@router.patch("/counters/{counter_id}/status", dependencies=[Depends(admin_only)])
def set_status(counter_id: str, body: CounterStatus):
    with store.lock:
        if counter_id not in store.counters:
            raise HTTPException(404, "Unknown counter")
        store.counters[counter_id].is_open = body.is_open
        return {"counter_id": counter_id, "is_open": body.is_open}
