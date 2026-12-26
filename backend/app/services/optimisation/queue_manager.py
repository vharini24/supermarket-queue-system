"""Keeps the current state in memory. PostgreSQL will replace this in the next step."""
import threading

from app.core import config
from app.services.optimisation.workload import Counter


class Store:
    def __init__(self):
        self.lock = threading.Lock()  # one change at a time
        self.reset()

    def reset(self):
        self.counters = {i: Counter(i) for i in config.COUNTER_IDS}
        self.visits = {}
        self.processed_events = {}    # event_id -> result, to ignore duplicates
        self.display = {"state": "ready", "counter": None, "version": 0}

    def show(self, state, counter_id=None):
        label = counter_id.replace("counter-", "Counter ") if counter_id else None
        self.display = {"state": state, "counter": label, "version": self.display["version"] + 1}


store = Store()
