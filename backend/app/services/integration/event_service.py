"""M7: connects an arrival event to M5 and M6."""
import time

from app.schemas.event import ArrivalEvent
from app.services.optimisation.allocation import choose_counter
from app.services.optimisation.queue_manager import store
from app.services.optimisation.workload import Visit, wait_seconds
from app.services.prediction.prediction_service import predict


def handle_arrival(event: ArrivalEvent) -> dict:
    with store.lock:
        if event.event_id in store.processed_events:
            return store.processed_events[event.event_id]

        seconds = predict(event.estimated_quantity, event.load_category, event.confidence)
        now = time.time()
        counter = choose_counter(store.counters.values(), now)
        if counter is None:
            store.show("no_capacity")
            return {"status": "no_capacity"}  # not saved, so it can be retried

        visit = Visit(f"visit-{len(store.visits) + 1:03d}", seconds, counter.counter_id)
        result = {
            "status": "assigned",
            "visit_id": visit.visit_id,
            "counter_id": counter.counter_id,
            "predicted_seconds": seconds,
            "wait_seconds": wait_seconds(counter, now),
        }
        counter.waiting.append(visit)
        store.visits[visit.visit_id] = visit
        store.processed_events[event.event_id] = result
        store.show("assigned", counter.counter_id)
        return result
