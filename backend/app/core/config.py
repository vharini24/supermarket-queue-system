"""All adjustable numbers live here. They are placeholders until you measure real bills."""
BASE_SECONDS = 19.7         # learned from POS data (Poland, Mar-Apr 2019)
SECONDS_PER_ITEM = 2.11     # learned from the same data
MIN_REMAINING_SECONDS = 30  # an unfinished bill never counts as zero
LOW_CONFIDENCE = 0.6        # below this, do not trust the camera
LOAD_ITEMS = {"small": 5, "medium": 15, "large": 30}
COUNTER_IDS = ["counter-1", "counter-2", "counter-3"]
