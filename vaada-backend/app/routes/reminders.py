
import logging
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.database import get_db
from app.services.notification_service import notification_service

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/reminders",
    tags=["Reminders"]
)


class ReminderRequest(BaseModel):
    agreement_id: int = Field(gt=0)
    reminder_date: datetime
    message: str = Field(min_length=1)


@router.post("/")
async def create_reminder(
    data: ReminderRequest,
    db: Session = Depends(get_db)
):
    try:
        reminder = notification_service.create_reminder(db, data)
    except Exception as exc:
        logger.exception("Failed to create reminder")
        raise HTTPException(
            status_code=500,
            detail="Failed to create reminder"
        ) from exc

    if reminder is None:
        raise HTTPException(
            status_code=404,
            detail="Agreement not found"
        )

    return {
        "message": "Reminder created successfully",
        "agreement_id": data.agreement_id,
        "status": reminder["status"],
        "reminder": reminder
    }


@router.get("/{agreement_id}")
async def get_reminders(
    agreement_id: int,
    db: Session = Depends(get_db)
):
    try:
        reminders = notification_service.get_reminders(db, agreement_id)
    except Exception as exc:
        logger.exception("Failed to fetch reminders")
        raise HTTPException(
            status_code=500,
            detail="Failed to fetch reminders"
        ) from exc

    return {
        "agreement_id": agreement_id,
        "reminders": reminders
    }
