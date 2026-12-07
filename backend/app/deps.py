from fastapi import Depends, Header, HTTPException, Request
from sqlalchemy.orm import Session

from . import ai, config
from .database import get_db
from .models import User
from .ratelimit import RateLimiter
from .security import decode_token

_ai_limiter = RateLimiter(config.AI_PER_MINUTE, config.AI_PER_DAY)
_auth_limiter = RateLimiter(per_minute=10, per_day=10_000)


def get_generator() -> ai.Generator:
    return ai.Gemini()


def get_ai_limiter() -> RateLimiter:
    return _ai_limiter


def get_auth_limiter() -> RateLimiter:
    return _auth_limiter


def visitor(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for", "")
    if forwarded:
        return forwarded.split(",")[-1].strip()
    return request.client.host if request.client else "unknown"


def check_limit(request: Request, limiter: RateLimiter) -> None:
    reason = limiter.allow(visitor(request))
    if reason:
        raise HTTPException(429, reason)


def get_current_user(authorization: str | None = Header(default=None), db: Session = Depends(get_db)) -> User:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(401, "Please log in")
    user_id = decode_token(authorization[7:].strip())
    user = db.get(User, user_id) if user_id is not None else None
    if user is None:
        raise HTTPException(401, "Your login has expired. Please log in again.")
    return user
