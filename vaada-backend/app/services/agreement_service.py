from sqlalchemy.orm import Session
from sqlalchemy import text, update, table, column

from app.schemas.agreement import AgreementCreate, AgreementUpdate


class AgreementService:

    def create_agreement(self, db: Session, data: AgreementCreate):

        query = text("""
            INSERT INTO agreements (
                creator_name,
                other_party_name,
                description,
                amount,
                deadline,
                language,
                transcript,
                status
            )
            VALUES (
                :creator_name,
                :other_party_name,
                :description,
                :amount,
                :deadline,
                :language,
                :transcript,
                'pending_confirmation'
            )
            RETURNING *
        """)

        values = data.model_dump()

        try:
            result = db.execute(query, values)
            agreement = result.mappings().one()

            db.commit()

            return dict(agreement)

        except Exception:
            db.rollback()
            raise

    def get_agreement(self, db: Session, agreement_id: int):

        query = text("""
            SELECT *
            FROM agreements
            WHERE id = :agreement_id
        """)

        result = db.execute(
            query,
            {"agreement_id": agreement_id}
        )

        agreement = result.mappings().first()

        return dict(agreement) if agreement else None

    def get_all_agreements(self, db: Session):

        query = text("""
            SELECT *
            FROM agreements
            ORDER BY created_at DESC
        """)

        result = db.execute(query)

        return [dict(row) for row in result.mappings().all()]

    def update_agreement(
        self,
        db: Session,
        agreement_id: int,
        data: AgreementUpdate
    ):

        values = data.model_dump(exclude_unset=True)

        if not values:
            return self.get_agreement(db, agreement_id)

        allowed_fields = {
            "description",
            "amount",
            "deadline",
            "language"
        }

        if not set(values).issubset(allowed_fields):
            raise ValueError("Invalid agreement update fields")

        agreements_table = table(
            "agreements",
            *[column(f) for f in allowed_fields],
            column("id")
        )

        query = (
            update(agreements_table)
            .where(agreements_table.c.id == agreement_id)
            .values(**values)
            .returning(text("*"))
        )

        try:
            result = db.execute(query)
            agreement = result.mappings().first()

            if agreement is None:
                db.rollback()
                return None

            db.commit()

            return dict(agreement)

        except Exception:
            db.rollback()
            raise


agreement_service = AgreementService()