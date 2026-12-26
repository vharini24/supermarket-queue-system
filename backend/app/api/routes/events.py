from fastapi import APIRouter

from app.schemas.event import ArrivalEvent
from app.services.integration.event_service import handle_arrival

router = APIRouter()


@router.post("/events/arrivals")
def arrival(event: ArrivalEvent):
    return handle_arrival(event)
