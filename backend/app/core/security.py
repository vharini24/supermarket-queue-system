"""Demo login for two roles. Passwords come from the .env file, never from the code."""
import os
import secrets
import time

from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

TOKEN_LIFETIME_SECONDS = 8 * 60 * 60  # one shift
PASSWORD_VARIABLES = {"staff": "STAFF_PASSWORD", "admin": "ADMIN_PASSWORD"}
tokens = {}  # token -> (role, expiry time); cleared when the server restarts
bearer = HTTPBearer(auto_error=False)


def log_in(username: str, password: str) -> str:
    expected = os.environ.get(PASSWORD_VARIABLES.get(username, ""), "")
    if not expected or not secrets.compare_digest(password.encode(), expected.encode()):
        raise HTTPException(401, "Wrong username or password")
    token = secrets.token_urlsafe(32)
    tokens[token] = (username, time.time() + TOKEN_LIFETIME_SECONDS)
    return token


def require(*roles):
    """Use on a route to allow only these roles."""
    def check(credentials: HTTPAuthorizationCredentials = Depends(bearer)):
        role, expires = tokens.get(credentials.credentials if credentials else "", (None, 0))
        if time.time() >= expires:
            raise HTTPException(401, "Please log in")
        if role not in roles:
            raise HTTPException(403, "Your account is not allowed to do this")
        return role
    return check


staff_or_admin = require("staff", "admin")
admin_only = require("admin")