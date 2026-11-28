
import logging

from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.database import get_db
from app.services.invitation_service import invitation_service

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/invitations",
    tags=["Invitations"]
)


class InvitationCreate(BaseModel):
    agreement_id: int


class ConfirmationRequest(BaseModel):
    token: str = Field(min_length=1)
    confirmed: bool
    recipient_name: str = Field(min_length=1, max_length=100)


@router.post("/")
async def create_invitation(
    data: InvitationCreate,
    db: Session = Depends(get_db)
):
    try:
        invitation = invitation_service.create_invitation(
            db, data.agreement_id
        )

        if not invitation:
            raise HTTPException(
                status_code=404,
                detail="Agreement not found"
            )

        return {
            "message": "Invitation created successfully",
            "invitation": invitation
        }

    except HTTPException:
        raise

    except Exception:
        logger.exception("Failed to create invitation")
        raise HTTPException(
            status_code=500,
            detail="Failed to create invitation"
        )


@router.get("/{token}")
async def get_invitation(
    token: str,
    db: Session = Depends(get_db)
):
    invitation = invitation_service.get_invitation(db, token)

    if not invitation:
        raise HTTPException(
            status_code=404,
            detail="Invitation not found, expired, or already used"
        )

    return invitation


@router.post("/confirm")
async def confirm_agreement(
    data: ConfirmationRequest,
    db: Session = Depends(get_db)
):
    try:
        result = invitation_service.respond_to_invitation(
            db=db,
            raw_token=data.token,
            recipient_name=data.recipient_name,
            confirmed=data.confirmed
        )

        if not result:
            raise HTTPException(
                status_code=404,
                detail="Invitation is invalid, expired, or already used"
            )

        return {
            "message": "Response recorded successfully",
            **result
        }

    except HTTPException:
        raise

    except Exception:
        logger.exception("Failed to record invitation response")
        raise HTTPException(
            status_code=500,
            detail="Failed to record response"
        )
