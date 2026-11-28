
import { useState } from "react";
import VoiceRecorder from "../components/VoiceRecorder";
import { useVoiceRecorder } from "../hooks/useVoiceRecorder";
import { transcribeAudio } from "../services/voiceService";
import "./CreateAgreement.css";

interface Props {
  onContinue: (transcript: string) => void;
}

interface SpeechRecognitionResult {
  isFinal: boolean;
  0: { transcript: string };
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  onresult: ((event: { results: ArrayLike<SpeechRecognitionResult> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionWindow = typeof window & {
  SpeechRecognition?: new () => SpeechRecognitionLike;
  webkitSpeechRecognition?: new () => SpeechRecognitionLike;
};

function CreateAgreement({ onContinue }: Props) {
  const recorder = useVoiceRecorder();

  const [transcript, setTranscript] = useState("");
  const [loading, setLoading] = useState(false);
  const [transcriptionError, setTranscriptionError] = useState("");
  const [dictating, setDictating] = useState(false);

  const language = (() => {
    try {
      const saved = localStorage.getItem("vaada_onboarding");
      if (!saved) return "en";
      const parsed = JSON.parse(saved);
      return parsed?.language || "en";
    } catch {
      return "en";
    }
  })();

  const handleTranscribe = async () => {
    if (!recorder.audioBlob) return;

    setLoading(true);
    setTranscriptionError("");

    try {
      const result = await transcribeAudio(
        recorder.audioBlob,
        language
      );

      setTranscript(result);
    } catch (error) {
      setTranscriptionError(
        error instanceof Error
          ? error.message
          : "Unable to transcribe audio."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleVoiceEdit = () => {
    const win = window as SpeechRecognitionWindow;
    const SpeechRecognitionConstructor =
      win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRecognitionConstructor) {
      setTranscriptionError(
        "Voice editing is not supported in this browser. Please type your changes."
      );
      return;
    }

    const recognition: SpeechRecognitionLike =
      new SpeechRecognitionConstructor();

    recognition.lang =
      language === "kn" ? "kn-IN" :
      language === "hi" ? "hi-IN" : "en-IN";

    recognition.interimResults = false;

    recognition.onresult = (event) => {
      const spokenText = Array.from(event.results)
        .filter((result) => result.isFinal)
        .map((result) => result[0].transcript)
        .join(" ");

      setTranscript((previous) =>
        previous.trim()
          ? `${previous.trim()} ${spokenText}`
          : spokenText
      );
    };

    recognition.onerror = () => {
      setTranscriptionError("Voice editing failed. Please try again.");
      setDictating(false);
    };

    recognition.onend = () => setDictating(false);

    setTranscriptionError("");
    setDictating(true);
    recognition.start();
  };

  const handleContinue = () => {
    if (transcript.trim()) {
      onContinue(transcript.trim());
    }
  };

  return (
    <main className="create-agreement">
      <header className="create-header">
        <span className="vaada-brand">Vaada.</span>
        <span className="step-indicator">Create agreement</span>
      </header>

      <section className="voice-content">
        <div className="voice-heading">
          <h1>Let's make a Vaada.</h1>
          <p>
            Speak naturally. Tell us what both of you have agreed on.
          </p>
        </div>

        <VoiceRecorder
          status={recorder.status}
          duration={recorder.duration}
          audioUrl={recorder.audioUrl}
          error={recorder.error}
          onStart={recorder.startRecording}
          onPause={recorder.pauseRecording}
          onResume={recorder.resumeRecording}
          onStop={recorder.stopRecording}
          onRetry={recorder.resetRecording}
        />

        {/* {recorder.status === "stopped" && (
          <div className="transcribe-section">
            <button
              className="transcribe-button"
              onClick={handleTranscribe}
              disabled={loading}
            >
              {loading ? "Transcribing..." : "Transcribe recording"}
            </button>
          </div>
        )} */}

        {recorder.status === "stopped" && (
          <div className="transcribe-section">
            <button
              className="transcribe-button"
              onClick={handleTranscribe}
              disabled={loading}
            >
              {loading ? "Transcribing..." : "Transcribe recording"}
            </button>

            {import.meta.env.DEV && (
              <button
                className="mock-button"
                onClick={() => {
                  setTranscript(
                    "Ravi will replace the motor for ₹1,200 and deliver it by Friday."
                  );
                  setTranscriptionError("");
                }}
              >
                Use sample transcript (dev only)
              </button>
            )}
          </div>
        )}


        {transcript && (
          <section className="transcript-section">
            <div className="transcript-heading">
              <h2>Your transcript</h2>
              <span>Editable</span>
            </div>

            <textarea
              value={transcript}
              onChange={(event) => setTranscript(event.target.value)}
              placeholder="Your spoken agreement will appear here..."
              rows={6}
            />

            <button
              className="voice-edit-button"
              onClick={handleVoiceEdit}
              disabled={dictating}
            >
              {dictating ? "Listening..." : "🎙 Edit using voice"}
            </button>

            <p className="edit-hint">
              You can type corrections or dictate additional details.
            </p>

            <button
              className="continue-button"
              onClick={handleContinue}
              disabled={!transcript.trim()}
            >
              Continue to review →
            </button>
          </section>
        )}

        {transcriptionError && (
          <p className="error-message">{transcriptionError}</p>
        )}
      </section>

      <footer className="create-footer">
        Your words matter. Take your time.
      </footer>
    </main>
  );
}

export default CreateAgreement;
