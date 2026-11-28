import logging

from fastapi import FastAPI
from fastapi import HTTPException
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