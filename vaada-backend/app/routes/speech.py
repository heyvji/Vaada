
import logging

from fastapi import APIRouter, UploadFile, File, HTTPException

from app.services.speech_service import speech_service

router = APIRouter(
    prefix="/speech",
    tags=["Speech"]
)

logger = logging.getLogger(__name__)


@router.post("/transcribe")
async def transcribe_audio(audio: UploadFile = File(...)):

    if not audio.content_type or not audio.content_type.startswith("audio/"):
        raise HTTPException(
            status_code=400,
            detail="Please upload a valid audio file"
        )

    audio_data = await audio.read()

    if not audio_data:
        raise HTTPException(
            status_code=400,
            detail="Audio file is empty"
        )

    try:
        result = speech_service.transcribe_audio(
            audio_data=audio_data,
            filename=audio.filename
        )

        return {
            "message": "Transcription successful",
            **result
        }

    except ValueError as e:
        raise HTTPException(
            status_code=400,
            detail=str(e)
        )

    except Exception:
        logger.exception("Speech transcription failed")

        raise HTTPException(
            status_code=500,
            detail="Audio transcription failed. Check backend terminal."
        )
