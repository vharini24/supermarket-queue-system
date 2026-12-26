"""Decides which item count to trust, then predicts the time."""
from typing import Optional

from app.core import config
from app.services.prediction.rule_based import predict_seconds


def estimate_items(quantity: Optional[int], load: Optional[str], confidence: float) -> int:
    if quantity is not None and confidence >= config.LOW_CONFIDENCE:
        return quantity
    if load is None:
        return config.LOAD_ITEMS["large"]  # unknown: lean high
    items = config.LOAD_ITEMS[load]
    if confidence < config.LOW_CONFIDENCE and load != "large":
        items = config.LOAD_ITEMS["medium" if load == "small" else "large"]
    return items


def predict(quantity: Optional[int], load: Optional[str], confidence: float) -> int:
    return predict_seconds(estimate_items(quantity, load, confidence))
