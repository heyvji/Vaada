
import logging

from fastapi import APIRouter, Depends, HTTPException, Header
from sqlalchemy.orm import Session
from typing import Optional

from app.database import get_db
from app.schemas.auth import SignUpRequest, SignInRequest
from app.services.auth_service import auth_service

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/auth", tags=["Auth"])


@router.post("/signup")
def signup(data: SignUpRequest, db: Session = Depends(get_db)):
    result = auth_service.sign_up(db, data)
    if result is None:
        raise HTTPException(status_code=409, detail="An account with this email already exists.")
    return {"user": result["user"], "token": result["token"]}


@router.post("/signin")
def signin(data: SignInRequest, db: Session = Depends(get_db)):
    result = auth_service.sign_in(db, data)
    if result is None:
        raise HTTPException(status_code=401, detail="Incorrect email or password.")
    return {"user": result["user"], "token": result["token"]}


@router.get("/me")
def me(
    authorization: Optional[str] = Header(default=None),
    db: Session = Depends(get_db),
):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Not authenticated.")
    token = authorization.removeprefix("Bearer ").strip()
    user = auth_service.get_user_by_token(db, token)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid or expired token.")
    return user
