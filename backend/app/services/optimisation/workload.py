"""M6: how long until a counter is free?"""
from dataclasses import dataclass, field
from typing import List, Optional

from app.core import config


@dataclass
class Visit:
    visit_id: str
    predicted_seconds: int
    counter_id: str = ""
    started_at: Optional[float] = None


@dataclass
class Counter:
    counter_id: str
    is_open: bool = True
    active: Optional[Visit] = None                    # being billed now
    waiting: List[Visit] = field(default_factory=list)


def wait_seconds(counter: Counter, now: float) -> int:
    total = sum(v.predicted_seconds for v in counter.waiting)
    if counter.active:
        elapsed = now - counter.active.started_at
        total += max(config.MIN_REMAINING_SECONDS, round(counter.active.predicted_seconds - elapsed))
    return total
