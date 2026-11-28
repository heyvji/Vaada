
from pydantic import BaseModel, Field, ConfigDict
from typing import Optional
from datetime import datetime


class UserCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)

    phone: str = Field(
        ...,
        min_length=10,
        max_length=15
    )

    language: str = "English"


class UserLogin(BaseModel):
    phone: str = Field(..., min_length=10, max_length=15)

    otp: str = Field(
        ...,
        min_length=4,
        max_length=8
    )


class UserResponse(BaseModel):
    id: int
    name: str
    phone: str
    language: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: Optional[UserResponse] = None
