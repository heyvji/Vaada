import os
from datetime import date
from typing import Optional

from dotenv import load_dotenv
from pydantic import BaseModel, Field

load_dotenv()

MAX_INPUT_CHARS = 5_000
MAX_OUTPUT_TOKENS = 512


class AIKeyMissingError(RuntimeError):
    """Raised when GEMINI_API_KEY is not configured."""


_client = None


def get_client():
    """Create the Gemini client on first use, never at import time."""
    global _client
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key:
        raise AIKeyMissingError(
            "GEMINI_API_KEY is not set. Add it to .env to enable AI extraction."
        )
    if _client is None:
        # Import lazily so a missing/broken google-genai package doesn't crash startup.
        from google import genai  # noqa: PLC0415
        _client = genai.Client(api_key=api_key)
    return _client


def get_model() -> str:
    return os.getenv("GEMINI_MODEL", "gemini-3.7-flash").strip()


class AgreementExtraction(BaseModel):
    creator_name: Optional[str] = None
    other_party_name: Optional[str] = None
    description: str
    amount: Optional[float] = None
    deadline: Optional[str] = Field(
        default=None,
        description="Date in YYYY-MM-DD format, or null"
    )
    language: str


SYSTEM_PROMPT = """
You are Vaada's agreement extraction assistant.

Extract details from everyday spoken agreements.

Rules:
- Extract only facts stated in the transcript.
- Never invent names, amounts, dates, or obligations.
- Use null when a field is missing or unclear.
- Amount must be a numeric value in INR.
- Convert clear dates to YYYY-MM-DD.
- Relative dates like tomorrow or Friday may be resolved using the reference date.
- If the date cannot be resolved reliably, return null.
- Keep the agreement description simple and faithful to the transcript.
- Do not convert questions or proposals into agreed terms.
- Support English, Hindi, Kannada, Hinglish, and Kanglish.
- Return the transcript's primary language.
- This is a mutual agreement record, not a legal contract.
"""


async def extract_agreement(
    transcript: str,
    language: Optional[str] = None
) -> dict:
    if not transcript or not transcript.strip():
        raise ValueError("Transcript cannot be empty")

    if len(transcript) > MAX_INPUT_CHARS:
        raise ValueError(f"Transcript exceeds the {MAX_INPUT_CHARS} character limit")

    client = get_client()  # raises AIKeyMissingError if no key

    prompt = f"""
Reference date: {date.today().isoformat()}
Transcript language: {language or "Auto-detect"}

Transcript:
{transcript}

Extract the agreement information.
Use null for missing or uncertain fields.
"""

    response = await client.aio.models.generate_content(
        model=get_model(),
        contents=prompt,
        config={
            "system_instruction": SYSTEM_PROMPT,
            "response_mime_type": "application/json",
            "response_schema": AgreementExtraction,
            "temperature": 0,
            "max_output_tokens": MAX_OUTPUT_TOKENS,
        },
    )

    if not response.text:
        raise RuntimeError("Gemini returned an empty response")

    extraction = AgreementExtraction.model_validate_json(response.text)
    return extraction.model_dump(mode="json")