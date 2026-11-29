
import logging

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.services.ai_service import extract_agreement, AIKeyMissingError

router = APIRouter(
    prefix="/ai",
    tags=["AI"]
)

logger = logging.getLogger(__name__)


class ExtractionRequest(BaseModel):
    transcript: str = Field(min_length=1)
    language: str = "English"


@router.post("/extract")
async def extract_agreement_route(data: ExtractionRequest):
    if not data.transcript.strip():
        raise HTTPException(
            status_code=400,
            detail="Transcript cannot be empty"
        )

    try:
        result = await extract_agreement(
            transcript=data.transcript,
            language=data.language
        )

        return {
            "message": "Agreement extraction successful",
            **result
        }
    
    except AIKeyMissingError as e:
        raise HTTPException(status_code=503, detail=str(e))

    except ValueError as e:
        raise HTTPException(
            status_code=400,
            detail=str(e)
        )

    except Exception as e:
        logger.exception("Gemini agreement extraction failed")
        raise HTTPException(
            status_code=500,
            detail=f"Gemini error: {type(e).__name__}:{str(e)}."
        )
