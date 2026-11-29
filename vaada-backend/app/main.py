import logging
import os

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app.database import engine
from app.routes import speech, ai, agreements, invitations, reminders

logger = logging.getLogger(__name__)

app = FastAPI(
    title="Vaada API",
    description="Voice-first agreement recording API",
    version="1.0.0"
)

# Allow the React frontend (served by nginx on port 3000) to call the API.
# In production the frontend proxies via /api/ so the origin is the same host,
# but during local dev (vite on 5173) we also need CORS.
_allowed_origins = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ORIGINS",
        "http://localhost:3000,http://localhost:5173"
    ).split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=_allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def root():
    return {"message": "Vaada API is running"}


@app.get("/health")
def health_check():
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
    except SQLAlchemyError as exc:
        logger.exception("Database health check failed")
        raise HTTPException(
            status_code=503,
            detail={"status": "unhealthy", "database": "unavailable"}
        ) from exc

    return {"status": "healthy", "database": "connected"}


app.include_router(speech.router)
app.include_router(ai.router)
app.include_router(agreements.router)
app.include_router(invitations.router)
app.include_router(reminders.router)
