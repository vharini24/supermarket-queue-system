"""M6: pick the open counter with the least work left."""
from typing import Iterable, Optional

from app.services.optimisation.workload import Counter, wait_seconds


def choose_counter(counters: Iterable[Counter], now: float) -> Optional[Counter]:
    eligible = [c for c in counters if c.is_open]
    if not eligible:
        return None
    # ties: shorter queue first, then counter id
    return min(eligible, key=lambda c: (wait_seconds(c, now), len(c.waiting), c.counter_id))
