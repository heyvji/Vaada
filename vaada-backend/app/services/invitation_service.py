
import os
import secrets
import hashlib
import hmac
from datetime import datetime, timedelta, timezone

from sqlalchemy.orm import Session
from sqlalchemy import text


FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:3000")


class InvitationService:

    @staticmethod
    def _hash_token(token: str) -> str:
        # Uses SHARE_TOKEN_SECRET (set in docker-compose); falls back to a
        # constant so the app starts even without the env var, though tokens
        # generated without the secret won't be verifiable across restarts.
        secret = os.getenv("SHARE_TOKEN_SECRET", "dev-only-change-me").encode("utf-8")
        return hmac.new(secret, token.encode("utf-8"), hashlib.sha256).hexdigest()

    def create_invitation(self, db: Session, agreement_id: int):
        # Verify agreement exists
        agreement_result = db.execute(
            text("SELECT id FROM agreements WHERE id = :id"),
            {"id": agreement_id}
        ).first()

        if not agreement_result:
            return None

        raw_token = secrets.token_urlsafe(32)
        token_hash = self._hash_token(raw_token)
        expires_at = datetime.now(timezone.utc) + timedelta(days=7)

        try:
            result = db.execute(
                text("""
                    INSERT INTO invitations (
                        agreement_id, token, status, expires_at
                    )
                    VALUES (
                        :agreement_id, :token, 'pending', :expires_at
                    )
                    RETURNING id, agreement_id, status, created_at, expires_at
                """),
                {
                    "agreement_id": agreement_id,
                    "token": token_hash,
                    "expires_at": expires_at
                }
            )

            invitation = dict(result.mappings().one())
            db.commit()

            invitation["confirmation_link"] = (
                f"{FRONTEND_URL}/?confirm={raw_token}"
            )

            return invitation

        except Exception:
            db.rollback()
            raise

    def get_invitation(self, db: Session, raw_token: str):
        token_hash = self._hash_token(raw_token)

        result = db.execute(
            text("""
                SELECT
                    i.id AS invitation_id,
                    i.agreement_id,
                    i.status AS invitation_status,
                    i.expires_at,
                    a.creator_name,
                    a.other_party_name,
                    a.description,
                    a.amount,
                    a.deadline,
                    a.language,
                    a.status AS agreement_status
                FROM invitations i
                JOIN agreements a ON a.id = i.agreement_id
                WHERE i.token = :token
                  AND i.status = 'pending'
                  AND i.expires_at > NOW()
            """),
            {"token": token_hash}
        )

        row = result.mappings().first()
        return dict(row) if row else None

    def respond_to_invitation(
        self,
        db: Session,
        raw_token: str,
        recipient_name: str,
        confirmed: bool
    ):
        token_hash = self._hash_token(raw_token)

        try:
            result = db.execute(
                text("""
                    SELECT id, agreement_id
                    FROM invitations
                    WHERE token = :token
                      AND status = 'pending'
                      AND expires_at > NOW()
                    FOR UPDATE
                """),
                {"token": token_hash}
            )

            invitation = result.mappings().first()

            if not invitation:
                return None

            invitation_id = invitation["id"]
            agreement_id = invitation["agreement_id"]

            if confirmed:
                db.execute(
                    text("""
                        INSERT INTO agreement_confirmations (
                            agreement_id,
                            confirmed_by_name
                        )
                        VALUES (
                            :agreement_id,
                            :name
                        )
                    """),
                    {
                        "agreement_id": agreement_id,
                        "name": recipient_name
                    }
                )

                agreement_status = "confirmed"
            else:
                agreement_status = "rejected"

            db.execute(
                text("""
                    UPDATE agreements
                    SET status = :status,
                        updated_at = NOW()
                    WHERE id = :agreement_id
                """),
                {
                    "status": agreement_status,
                    "agreement_id": agreement_id
                }
            )

            db.execute(
                text("""
                    UPDATE invitations
                    SET status = :status
                    WHERE id = :invitation_id
                """),
                {
                    "status": agreement_status,
                    "invitation_id": invitation_id
                }
            )

            db.commit()

            return {
                "agreement_id": agreement_id,
                "status": agreement_status
            }

        except Exception:
            db.rollback()
            raise


invitation_service = InvitationService()
