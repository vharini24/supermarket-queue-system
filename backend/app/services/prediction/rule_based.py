"""M5: billing time = base time + items x seconds per item."""
from app.core import config


def predict_seconds(items: int) -> int:
    return round(config.BASE_SECONDS + items * config.SECONDS_PER_ITEM)
