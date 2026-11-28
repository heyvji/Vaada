
from sqlalchemy.orm import Session
from sqlalchemy import text


class NotificationService:

    def create_reminder(self, db: Session, data):

        query = text("""
            INSERT INTO reminders (
                agreement_id,
                reminder_date,
                message,
                status
            )
            VALUES (
                :agreement_id,
                :reminder_date,
                :message,
                'scheduled'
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
            ORDER BY reminder_date ASC
        """)

        result = db.execute(
            query,
            {"agreement_id": agreement_id}
        )

        return [dict(row) for row in result.mappings().all()]

    def get_due_reminders(self, db: Session):

        query = text("""
            SELECT *
            FROM reminders
            WHERE status = 'scheduled'
              AND reminder_date <= CURRENT_TIMESTAMP
            ORDER BY reminder_date ASC
        """)

        result = db.execute(query)

        return [dict(row) for row in result.mappings().all()]

    def mark_reminder_sent(self, db: Session, reminder_id: int):

        query = text("""
            UPDATE reminders
            SET status = 'sent'
            WHERE id = :reminder_id
            RETURNING *
        """)

        try:
            result = db.execute(
                query,
                {"reminder_id": reminder_id}
            )

            reminder = result.mappings().first()

            if reminder is None:
                db.rollback()
                return None

            db.commit()

            return dict(reminder)

        except Exception:
            db.rollback()
            raise


notification_service = NotificationService()
