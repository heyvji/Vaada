
import os
import bcrypt
import jwt
from datetime import datetime, timedelta, timezone

from sqlalchemy.orm import Session
from sqlalchemy import text

from app.schemas.auth import SignUpRequest, SignInRequest

JWT_SECRET = os.getenv("JWT_SECRET", "dev-jwt-secret-change-in-prod")
JWT_ALGORITHM = "HS256"
JWT_EXPIRE_DAYS = 30


def _hash_password(plain: str) -> str:
    return bcrypt.hashpw(plain.encode(), bcrypt.gensalt(12)).decode()


def _check_password(plain: str, hashed: str) -> bool:
    return bcrypt.checkpw(plain.encode(), hashed.encode())


def _make_token(user_id: int) -> str:
    payload = {
        "sub": str(user_id),
        "exp": datetime.now(timezone.utc) + timedelta(days=JWT_EXPIRE_DAYS),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


def _verify_token(token: str) -> int | None:
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        return int(payload["sub"])
    except jwt.PyJWTError:
        return None


class AuthService:

    def sign_up(self, db: Session, data: SignUpRequest) -> dict | None:
        """Create a new user. Returns None if email already exists."""
        existing = db.execute(
            text("SELECT id FROM users WHERE email = :email"),
            {"email": data.email.lower()},
        ).first()

        if existing:
            return None

        pw_hash = _hash_password(data.password)

        result = db.execute(
            text("""
                INSERT INTO users (name, email, password_hash, language)
                VALUES (:name, :email, :pw_hash, :language)
                RETURNING id, name, email, language, created_at
            """),
            {
                "name": data.name.strip(),
                "email": data.email.lower(),
                "pw_hash": pw_hash,
                "language": data.language,
            },
        )
        user = dict(result.mappings().one())
        db.commit()

        token = _make_token(user["id"])
        return {"user": user, "token": token}

    def sign_in(self, db: Session, data: SignInRequest) -> dict | None:
        """Verify credentials. Returns None if invalid."""
        result = db.execute(
            text("SELECT id, name, email, language, password_hash FROM users WHERE email = :email"),
            {"email": data.email.lower()},
        ).mappings().first()

        if not result:
            return None

        row = dict(result)
        if not _check_password(data.password, row["password_hash"]):
            return None

        user = {k: row[k] for k in ("id", "name", "email", "language")}
        token = _make_token(user["id"])
        return {"user": user, "token": token}

    def get_user_by_token(self, db: Session, token: str) -> dict | None:
        """Decode JWT and fetch user row."""
        user_id = _verify_token(token)
        if not user_id:
            return None

        result = db.execute(
            text("SELECT id, name, email, language FROM users WHERE id = :id"),
            {"id": user_id},
        ).mappings().first()

        return dict(result) if result else None


auth_service = AuthService()
