"""The data Backend Developer 1 (or the simulator) must send."""
from typing import Literal, Optional

from pydantic import BaseModel, Field


class ArrivalEvent(BaseModel):
    event_id: str = Field(min_length=1)
    tracking_id: str = Field(min_length=1)
    estimated_quantity: Optional[int] = Field(default=None, ge=0)
    load_category: Optional[Literal["small", "medium", "large"]] = None
    confidence: float = Field(ge=0, le=1)
