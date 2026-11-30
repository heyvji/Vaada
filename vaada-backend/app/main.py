import logging
import os

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app.database import engine
from app.routes import speech, ai, agreements, invitations, reminders, auth

logger = logging.getLogger(__name__)


def run_migrations():
    """
    Idempotent startup migration.
    Uses IF NOT EXISTS / ADD COLUMN IF NOT EXISTS so it is safe to run on
    every start — whether the volume is brand-new or carried over from a
    previous build that had a different schema.
    """
    ddl = [
        # ── users ──────────────────────────────────────────────────────────
        """
        CREATE TABLE IF NOT EXISTS users (
            id            SERIAL PRIMARY KEY,
            name          VARCHAR(100) NOT NULL,
            email         VARCHAR(255) NOT NULL,
            password_hash TEXT NOT NULL,
            language      VARCHAR(10) DEFAULT 'en',
            created_at    TIMESTAMPTZ DEFAULT NOW()
        )
        """,
        # Add columns that may be missing on old volumes
        "ALTER TABLE users ADD COLUMN IF NOT EXISTS email         VARCHAR(255) NOT NULL DEFAULT ''",
        "ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash TEXT         NOT NULL DEFAULT ''",
        "ALTER TABLE users ADD COLUMN IF NOT EXISTS language      VARCHAR(10)           DEFAULT 'en'",
        "ALTER TABLE users ADD COLUMN IF NOT EXISTS created_at    TIMESTAMPTZ           DEFAULT NOW()",
        # Ensure the unique constraint exists (safe to run if already present via DO block)
        """
        DO $$
        BEGIN
          IF NOT EXISTS (
            SELECT 1 FROM pg_constraint
            WHERE conname = 'users_email_key' AND conrelid = 'users'::regclass
          ) THEN
            ALTER TABLE users ADD CONSTRAINT users_email_key UNIQUE (email);
          END IF;
        EXCEPTION WHEN others THEN NULL;
        END$$
        """,

        # ── agreements ─────────────────────────────────────────────────────
        """
        CREATE TABLE IF NOT EXISTS agreements (
            id               SERIAL PRIMARY KEY,
            creator_name     VARCHAR(100) NOT NULL,
            other_party_name VARCHAR(100) NOT NULL,
            description      TEXT NOT NULL,
            amount           NUMERIC(12,2),
            deadline         DATE,
            language         VARCHAR(30) DEFAULT 'English',
            transcript       TEXT,
            status           VARCHAR(30) DEFAULT 'pending_confirmation',
            created_at       TIMESTAMPTZ DEFAULT NOW(),
            updated_at       TIMESTAMPTZ DEFAULT NOW()
        )
        """,

        # ── invitations ────────────────────────────────────────────────────
        """
        CREATE TABLE IF NOT EXISTS invitations (
            id           SERIAL PRIMARY KEY,
            agreement_id INTEGER NOT NULL REFERENCES agreements(id) ON DELETE CASCADE,
            token        TEXT NOT NULL UNIQUE,
            status       VARCHAR(20) DEFAULT 'pending',
            expires_at   TIMESTAMPTZ NOT NULL,
            created_at   TIMESTAMPTZ DEFAULT NOW()
        )
        """,

        # ── agreement_confirmations ────────────────────────────────────────
        """
        CREATE TABLE IF NOT EXISTS agreement_confirmations (
            id                SERIAL PRIMARY KEY,
            agreement_id      INTEGER NOT NULL REFERENCES agreements(id) ON DELETE CASCADE,
            confirmed_by_name VARCHAR(100) NOT NULL,
            confirmed_at      TIMESTAMPTZ DEFAULT NOW()
        )
        """,

        # ── reminders ──────────────────────────────────────────────────────
        """
        CREATE TABLE IF NOT EXISTS reminders (
            id           SERIAL PRIMARY KEY,
            agreement_id INTEGER NOT NULL REFERENCES agreements(id) ON DELETE CASCADE,
            scheduled_at TIMESTAMPTZ NOT NULL,
            message      TEXT,
            status       VARCHAR(20) DEFAULT 'pending'
        )
        """,
    ]

    with engine.begin() as conn:
        for statement in ddl:
            conn.execute(text(statement))

    logger.info("Database migrations applied successfully.")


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


run_migrations()

app.include_router(auth.router)
app.include_router(speech.router)
app.include_router(ai.router)
app.include_router(agreements.router)
app.include_router(invitations.router)
app.include_router(reminders.router)
