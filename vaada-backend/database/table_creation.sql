-- Users table
CREATE TABLE users (
    id              SERIAL PRIMARY KEY,
    name            VARCHAR(100) NOT NULL,
    email           VARCHAR(255) NOT NULL UNIQUE,
    password_hash   TEXT NOT NULL,
    language        VARCHAR(10)  DEFAULT 'en',
    created_at      TIMESTAMPTZ  DEFAULT NOW()
);

-- Agreements table (flat structure matching the service layer)
CREATE TABLE agreements (
    id              SERIAL PRIMARY KEY,
    creator_name    VARCHAR(100) NOT NULL,
    other_party_name VARCHAR(100) NOT NULL,
    description     TEXT NOT NULL,
    amount          NUMERIC(12, 2),
    deadline        DATE,
    language        VARCHAR(30) DEFAULT 'English',
    transcript      TEXT,
    status          VARCHAR(30) DEFAULT 'pending_confirmation',
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- Share tokens for invitation links
CREATE TABLE invitations (
    id            SERIAL PRIMARY KEY,
    agreement_id  INTEGER NOT NULL REFERENCES agreements(id) ON DELETE CASCADE,
    token         TEXT NOT NULL UNIQUE,
    status        VARCHAR(20) DEFAULT 'pending',
    expires_at    TIMESTAMPTZ NOT NULL,
    created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- Record who confirmed an agreement
CREATE TABLE agreement_confirmations (
    id               SERIAL PRIMARY KEY,
    agreement_id     INTEGER NOT NULL REFERENCES agreements(id) ON DELETE CASCADE,
    confirmed_by_name VARCHAR(100) NOT NULL,
    confirmed_at     TIMESTAMPTZ DEFAULT NOW()
);

-- Simple reminders attached to an agreement
CREATE TABLE reminders (
    id            SERIAL PRIMARY KEY,
    agreement_id  INTEGER NOT NULL REFERENCES agreements(id) ON DELETE CASCADE,
    scheduled_at  TIMESTAMPTZ NOT NULL,
    message       TEXT,
    status        VARCHAR(20) DEFAULT 'pending'
);
