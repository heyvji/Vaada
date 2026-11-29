
import os
from datetime import date
from typing import Optional

from dotenv import load_dotenv
from google import genai
from pydantic import BaseModel, Field

load_dotenv()

API_KEY = os.getenv("GEMINI_API_KEY")
MODEL = os.getenv("GEMINI_MODEL", "gemini-3.8-flash").strip()
MAX_INPUT_CHARS = 5_000
MAX_OUTPUT_TOKENS = 512
if not API_KEY:
    raise RuntimeError("GEMINI_API_KEY is missing from .env")

client = genai.Client(api_key=API_KEY)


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

    reference_date = date.today().isoformat()

    prompt = f"""
Reference date: {reference_date}
Transcript language: {language or "Auto-detect"}

Transcript:
{transcript}

Extract the agreement information.
Use null for missing or uncertain fields.
"""

    response = await client.aio.models.generate_content(
        model=MODEL,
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
