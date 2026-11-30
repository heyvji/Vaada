
import os
import tempfile
from pathlib import Path


class WhisperUnavailableError(RuntimeError):
    """Raised when faster-whisper / ctranslate2 cannot be loaded."""


class SpeechService:

    def __init__(self):
        self.model = None

    def load_model(self):
        if self.model is None:
            # Import lazily — ctranslate2 (faster-whisper's native dep) may not
            # be present in all environments (e.g. CPU without AVX2, slim images).
            # Raise WhisperUnavailableError so callers can degrade gracefully.
            try:
                from faster_whisper import WhisperModel
            except (ImportError, Exception) as exc:
                raise WhisperUnavailableError(
                    "Audio transcription is not available in this environment. "
                    "Please type your agreement text manually."
                ) from exc

            model_size = os.getenv("WHISPER_MODEL", "base")
            try:
                self.model = WhisperModel(model_size, device="cpu", compute_type="int8")
            except Exception as exc:
                raise WhisperUnavailableError(
                    "Audio transcription model failed to load. "
                    "Please type your agreement text manually."
                ) from exc

        return self.model

    def transcribe_audio(self, audio_data: bytes, language=None, filename=None):

        if not audio_data:
            raise ValueError("Audio file is empty")

        suffix = Path(Path(filename or "recording.wav").name).suffix.lower()
        allowed_formats = {".wav", ".mp3", ".ogg", ".m4a", ".webm", ".mp4", ".flac"}

        if suffix not in allowed_formats:
            raise ValueError("Unsupported audio format")

        temp_path = None

        try:
            with tempfile.NamedTemporaryFile(suffix=suffix, delete=False) as temp_file:
                temp_file.write(audio_data)
                temp_path = temp_file.name

            model = self.load_model()  # may raise WhisperUnavailableError

            segments, info = model.transcribe(temp_path, language=language, beam_size=5)

            transcript = " ".join(segment.text.strip() for segment in segments)

            return {
                "transcript": transcript,
                "detected_language": info.language,
                "language_probability": info.language_probability,
            }

        finally:
            if temp_path and os.path.exists(temp_path):
                os.remove(temp_path)


speech_service = SpeechService()
