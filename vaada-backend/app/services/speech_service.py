
import os
import tempfile
from pathlib import Path

from faster_whisper import WhisperModel


class SpeechService:

    def __init__(self):
        self.model = None

    def load_model(self):
        if self.model is None:
            model_size = os.getenv("WHISPER_MODEL", "base")

            self.model = WhisperModel(
                model_size,
                device="cpu",
                compute_type="int8"
            )

        return self.model

    def transcribe_audio(self, audio_data: bytes, language=None, filename=None):

        if not audio_data:
            raise ValueError("Audio file is empty")

        # Preserve the original audio extension, strip any path components
        suffix = Path(Path(filename or "recording.wav").name).suffix.lower()

        allowed_formats = {".wav", ".mp3", ".ogg", ".m4a", ".webm", ".mp4", ".flac"}

        if suffix not in allowed_formats:
            raise ValueError("Unsupported audio format")

        temp_path = None

        try:
            with tempfile.NamedTemporaryFile(
                suffix=suffix,
                delete=False
            ) as temp_file:

                temp_file.write(audio_data)
                temp_path = temp_file.name

            model = self.load_model()

            segments, info = model.transcribe(
                temp_path,
                language=language,
                beam_size=5
            )

            transcript = " ".join(
                segment.text.strip()
                for segment in segments
            )

            return {
                "transcript": transcript,
                "detected_language": info.language,
                "language_probability": info.language_probability
            }

        finally:
            if temp_path and os.path.exists(temp_path):
                os.remove(temp_path)


speech_service = SpeechService()
