from app.services.optimisation.allocation import choose_counter
from app.services.optimisation.workload import Counter, Visit


def busy(name, seconds, started_at):
    return Counter(name, active=Visit(name, seconds, name, started_at))


def test_picks_earliest_free_not_first_started():
    counters = [busy("counter-1", 900, 0), busy("counter-2", 360, 180)]
    assert choose_counter(counters, now=300).counter_id == "counter-2"


def test_queue_is_included():
    short_bill = busy("counter-3", 120, 0)
    short_bill.waiting.append(Visit("w", 480))
    counters = [short_bill, busy("counter-2", 180, 0)]
    assert choose_counter(counters, now=0).counter_id == "counter-2"


def test_closed_counters_are_skipped():
    assert choose_counter([Counter("counter-1", is_open=False)], now=0) is None
