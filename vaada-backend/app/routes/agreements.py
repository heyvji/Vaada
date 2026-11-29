
import logging

from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.agreement import AgreementCreate, AgreementUpdate
from app.services.agreement_service import agreement_service

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/agreements",
    tags=["Agreements"]
)


@router.get("/")
async def get_agreements(
    db: Session = Depends(get_db)
):
    agreements = agreement_service.get_all_agreements(db)

    return {
        "agreements": agreements,
        "total": len(agreements)
    }


@router.post("/")
async def create_agreement(
    data: AgreementCreate,
    db: Session = Depends(get_db)
):
    try:
        agreement = agreement_service.create_agreement(db, data)

        return {
            "message": "Agreement created successfully",
            "agreement": agreement,
            "status": agreement["status"]
        }

    except Exception:
        logger.exception("Failed to create agreement")
        raise HTTPException(
            status_code=500,
            detail="Failed to create agreement"
        )


@router.get("/{agreement_id}")
async def get_agreement(
    agreement_id: int,
    db: Session = Depends(get_db)
):
    agreement = agreement_service.get_agreement(db, agreement_id)

    if not agreement:
        raise HTTPException(
            status_code=404,
            detail="Agreement not found"
        )

    return agreement


@router.patch("/{agreement_id}")
async def update_agreement(
    agreement_id: int,
    data: AgreementUpdate,
    db: Session = Depends(get_db)
):
    try:
        agreement = agreement_service.update_agreement(
            db,
            agreement_id,
            data
        )

        if not agreement:
            raise HTTPException(
                status_code=404,
                detail="Agreement not found"
            )

        return {
            "message": "Agreement updated successfully",
            "agreement": agreement
        }

    except HTTPException:
        raise

    except Exception:
        logger.exception("Failed to update agreement")
        raise HTTPException(
            status_code=500,
            detail="Failed to update agreement"
        )
