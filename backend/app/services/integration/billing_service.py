"""Staff actions: start and finish a bill."""
import time

from app.services.optimisation.queue_manager import store


class BillingError(Exception):
    pass


def start(visit_id: str) -> dict:
    with store.lock:
        visit = store.visits.get(visit_id)
        if visit is None:
            raise BillingError("Unknown visit")
        counter = store.counters[visit.counter_id]
        if counter.active or not counter.waiting or counter.waiting[0] is not visit:
            raise BillingError("Counter is busy or this customer is not next")
        counter.active = counter.waiting.pop(0)
        counter.active.started_at = time.time()
        return {"visit_id": visit_id, "status": "billing"}


def complete(visit_id: str) -> dict:
    with store.lock:
        for counter in store.counters.values():
            if counter.active and counter.active.visit_id == visit_id:
                actual = round(time.time() - counter.active.started_at)
                counter.active = None
                return {"visit_id": visit_id, "status": "completed", "actual_seconds": actual}
        raise BillingError("This visit is not being billed")
