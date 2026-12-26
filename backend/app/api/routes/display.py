from fastapi import APIRouter

from app.services.optimisation.queue_manager import store

router = APIRouter()


@router.get("/display")
def display():
    """Customer screen: no estimates and no internal ids."""
    return store.display
