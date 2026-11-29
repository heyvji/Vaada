
from sqlalchemy.orm import Session
from sqlalchemy import text


class NotificationService:

    def create_reminder(self, db: Session, data):

        query = text("""
            INSERT INTO reminders (
                agreement_id,
                scheduled_at,
                message,
                status
            )
            VALUES (
                :agreement_id,
                :reminder_date,
                :message,
                'pending'
            )
            RETURNING *
        """)

        values = {
            "agreement_id": data.agreement_id,
            "reminder_date": data.reminder_date,
            "message": data.message
        }

        try:
            agreement = db.execute(
                text("SELECT id FROM agreements WHERE id = :agreement_id"),
                {"agreement_id": data.agreement_id}
            ).first()

            if agreement is None:
                db.rollback()
                return None

            result = db.execute(query, values)
            reminder = result.mappings().one()

            db.commit()

            return dict(reminder)

        except Exception:
            db.rollback()
            raise

    def get_reminders(self, db: Session, agreement_id: int):

        query = text("""
            SELECT *
            FROM reminders
            WHERE agreement_id = :agreement_id
            ORDER BY scheduled_at ASC
        """)

        result = db.execute(
            query,
            {"agreement_id": agreement_id}
        )

        return [dict(row) for row in result.mappings().all()]


notification_service = NotificationService()
