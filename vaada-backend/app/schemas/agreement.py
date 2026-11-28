
from pydantic import BaseModel, Field, ConfigDict
from typing import Optional
from datetime import datetime, date
from enum import Enum


class AgreementStatus(str, Enum):
    PENDING_CONFIRMATION = "pending_confirmation"
    CONFIRMED = "confirmed"
    REJECTED = "rejected"
    COMPLETED = "completed"
    CANCELLED = "cancelled"


class AgreementBase(BaseModel):
    creator_name: str = Field(..., min_length=1, max_length=100)
    other_party_name: str = Field(..., min_length=1, max_length=100)

    description: str = Field(..., min_length=1)

    amount: Optional[float] = Field(default=None, ge=0)

    deadline: Optional[date] = None

    language: str = Field(default="English", max_length=30)


class AgreementCreate(AgreementBase):
    transcript: Optional[str] = None


class AgreementUpdate(BaseModel):
    description: Optional[str] = None
    amount: Optional[float] = Field(default=None, ge=0)
    deadline: Optional[date] = None
    language: Optional[str] = None


class AgreementResponse(AgreementBase):
    id: int
    status: AgreementStatus
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class AgreementListResponse(BaseModel):
    agreements: list[AgreementResponse]
    total: int
