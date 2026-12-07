"""Study Planner API: login, saving each student's planner, and Gemini helpers."""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from . import config
from .database import Base, engine
from .routers import ai as ai_router
from .routers import auth, data

Base.metadata.create_all(engine)

app = FastAPI(title="Study Planner API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=config.CORS_ORIGINS,
    allow_credentials=False,
    allow_methods=["GET", "POST", "PUT"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(data.router)
app.include_router(ai_router.router)


@app.get("/health")
def health():
    return {"ok": True, "ai_configured": bool(config.GEMINI_API_KEY)}