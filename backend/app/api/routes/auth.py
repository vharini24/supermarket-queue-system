from fastapi import APIRouter
from pydantic import BaseModel

from app.core.security import log_in

router = APIRouter()


class Login(BaseModel):
    username: str
    password: str


@router.post("/auth/login")
def login(body: Login):
    return {"access_token": log_in(body.username, body.password), "role": body.username}