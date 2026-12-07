"""Settings, read from environment variables (and a local .env file)."""
import os
import secrets

from dotenv import load_dotenv

load_dotenv()

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")
CORS_ORIGINS = [o.strip() for o in os.getenv("CORS_ORIGINS", "http://localhost:5174").split(",") if o.strip()]

# If SECRET_KEY is not set, a random one is made on each start, so everyone is logged out after a restart.
SECRET_KEY = os.getenv("SECRET_KEY") or secrets.token_urlsafe(32)
TOKEN_DAYS = 7

DATABASE_URL = os.getenv("DATABASE_URL") or "sqlite:///./study_planner.db"
# Hosts like Render give "postgres://" or "postgresql://"; SQLAlchemy needs the psycopg 3 driver name.
for _prefix in ("postgres://", "postgresql://"):
    if DATABASE_URL.startswith(_prefix):
        DATABASE_URL = "postgresql+psycopg://" + DATABASE_URL[len(_prefix):]
        break

MAX_DATA_BYTES = 1_000_000  # the most one user can store


def _int(name: str, default: int) -> int:
    try:
        return max(1, int(os.getenv(name, default)))
    except ValueError:
        return default


AI_PER_MINUTE = _int("AI_PER_MINUTE", 6)
AI_PER_DAY = _int("AI_PER_DAY", 300)