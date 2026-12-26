"""Pretends to be the camera and staff. Start the server first (freshly), then run this."""
import getpass
import json
import time
import urllib.request

API = "http://127.0.0.1:8000/api/v1"
RUN = int(time.time())  # keeps event ids unique between runs
TOKEN = ""


def call(method, path, body=None):
    request = urllib.request.Request(API + path, method=method,
                                     data=json.dumps(body).encode() if body else None,
                                     headers={"Content-Type": "application/json",
                                              "Authorization": f"Bearer {TOKEN}"})
    with urllib.request.urlopen(request) as response:
        return json.load(response)


def arrive(number, items):
    result = call("POST", "/events/arrivals", {
        "event_id": f"evt-{RUN}-{number}", "tracking_id": f"track-{number}",
        "estimated_quantity": items, "confidence": 0.9})
    print(f"Customer {number} ({items} items) -> {result['counter_id']} | "
          f"waits {result['wait_seconds']} s, billing takes {result['predicted_seconds']} s")
    return result["visit_id"]


TOKEN = call("POST", "/auth/login", {
    "username": "admin", "password": getpass.getpass("Admin password: ")})["access_token"]
call("PATCH", "/counters/counter-3/status", {"is_open": False})
first = arrive(1, 114)   # about 10 minutes
second = arrive(2, 30)   # about 3 minutes
call("POST", f"/billing/{first}/start")
call("POST", f"/billing/{second}/start")
arrive(3, 10)            # should go to counter-2, although counter-1 started first
print("Customer screen:", call("GET", "/display"))

print("\nCounter status:")
for counter in call("GET", "/counters"):
    name = counter["counter_id"]
    if not counter["is_open"]:
        print(f"  {name}: CLOSED")
    else:
        print(f"  {name}: open, current bill {counter['active_visit']}, "
              f"waiting {counter['waiting']}, free in about {counter['wait_seconds']} s")
