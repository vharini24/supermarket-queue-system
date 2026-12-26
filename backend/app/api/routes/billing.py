from fastapi import APIRouter, Depends, HTTPException

from app.core.security import staff_or_admin
from app.services.integration import billing_service

router = APIRouter()


@router.post("/billing/{visit_id}/{action}", dependencies=[Depends(staff_or_admin)])
def billing(visit_id: str, action: str):
    actions = {"start": billing_service.start, "complete": billing_service.complete}
    if action not in actions:
        raise HTTPException(404, "Unknown action")
    try:
        return actions[action](visit_id)
    except billing_service.BillingError as error:
        raise HTTPException(409, str(error))
