
import logging

from pathlib import Path

from fastapi import APIRouter, UploadFile, File, HTTPException

from app.services.speech_service import speech_service, WhisperUnavailableError

router = APIRouter(
    prefix="/speech",
    tags=["Speech"]
)

logger = logging.getLogger(__name__)


@router.post("/transcribe")
async def transcribe_audio(audio: UploadFile = File(...)):

    ALLOWED_EXTENSIONS = {".wav", ".mp3", ".ogg", ".m4a", ".webm", ".mp4", ".flac"}
    # Accept base MIME types; strip codec params (e.g. "audio/webm;codecs=opus")
    # before checking, since browsers legitimately append them.
    ALLOWED_CONTENT_TYPE_PREFIXES = (
        "audio/wav", "audio/mpeg", "audio/ogg", "audio/mp4",
        "audio/webm", "audio/flac", "audio/x-m4a", "video/mp4", "video/webm",
    )

    ext = Path(audio.filename or "").suffix.lower()
    content_type = (audio.content_type or "").split(";")[0].strip().lower()

    if ext not in ALLOWED_EXTENSIONS or not content_type.startswith(ALLOWED_CONTENT_TYPE_PREFIXES):
        raise HTTPException(
            status_code=400,
            detail="Please upload a valid audio file"
        )

    MAX_SIZE = 25 * 1024 * 1024  # 25 MB

    audio_data = await audio.read(MAX_SIZE + 1)

    if not audio_data:
        raise HTTPException(
            status_code=400,
            detail="Audio file is empty"
        )

    if len(audio_data) > MAX_SIZE:
        raise HTTPException(
            status_code=413,
            detail="Audio file exceeds the 25 MB limit"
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

    except WhisperUnavailableError as e:
        raise HTTPException(status_code=503, detail=str(e))

    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    except Exception:
        logger.exception("Speech transcription failed")
        raise HTTPException(
            status_code=500,
            detail="Audio transcription failed. Please check the backend logs."
        )
