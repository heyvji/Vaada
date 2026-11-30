
import { useState, useEffect } from "react";
import VoiceRecorder from "../components/VoiceRecorder";
import { useVoiceRecorder } from "../hooks/useVoiceRecorder";
import { transcribeAudio, TranscriptionUnavailableError } from "../services/voiceService";
import "./CreateAgreement.css";

interface Props {
  onContinue: (transcript: string) => void;
}

function CreateAgreement({ onContinue }: Props) {
  const recorder = useVoiceRecorder();
  const editRecorder = useVoiceRecorder();

  const [transcript, setTranscript] = useState("");
  const [loading, setLoading] = useState(false);
  const [transcriptionError, setTranscriptionError] = useState("");
  const [editLoading, setEditLoading] = useState(false);
  // When Whisper is unavailable the user types directly — show the manual textarea immediately.
  const [manualMode, setManualMode] = useState(false);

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
      const result = await transcribeAudio(recorder.audioBlob, language);
      setTranscript(result);
    } catch (error) {
      if (error instanceof TranscriptionUnavailableError) {
        // Whisper not available — switch to manual entry silently
        setManualMode(true);
        setTranscriptionError("");
      } else {
        setTranscriptionError(
          error instanceof Error ? error.message : "Unable to transcribe audio."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVoiceEdit = async () => {
    setTranscriptionError("");
    if (editRecorder.status === "recording") {
      editRecorder.stopRecording();
      return;
    }
    await editRecorder.startRecording();
  };

  const handleEditBlobReady = async (blob: Blob) => {
    setEditLoading(true);
    try {
      const added = await transcribeAudio(blob, language);
      if (added.trim()) {
        setTranscript((prev) =>
          prev.trim() ? `${prev.trim()} ${added.trim()}` : added.trim()
        );
      }
    } catch (error) {
      if (error instanceof TranscriptionUnavailableError) {
        setManualMode(true);
        setTranscriptionError("Voice editing unavailable — please type below.");
      } else {
        setTranscriptionError(
          error instanceof Error ? error.message : "Voice editing failed."
        );
      }
    } finally {
      setEditLoading(false);
      editRecorder.resetRecording();
    }
  };

  useEffect(() => {
    if (editRecorder.status === "stopped" && editRecorder.audioBlob) {
      handleEditBlobReady(editRecorder.audioBlob);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editRecorder.status, editRecorder.audioBlob]);

  const handleContinue = () => {
    if (transcript.trim()) onContinue(transcript.trim());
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
          <p>Speak naturally. Tell us what both of you have agreed on.</p>
        </div>

        {/* ── Voice recorder (always shown unless in pure manual mode) ── */}
        {!manualMode && (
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
        )}

        {/* ── Transcribe button (after recording) ── */}
        {!manualMode && recorder.status === "stopped" && (
          <div className="transcribe-section">
            <button
              className="transcribe-button"
              onClick={handleTranscribe}
              disabled={loading}
            >
              {loading ? "Transcribing…" : "Transcribe recording"}
            </button>

            <button
              className="mock-button"
              onClick={() => setManualMode(true)}
              type="button"
            >
              ✏️ Type instead
            </button>
          </div>
        )}

        {/* ── Manual entry fallback (shown when Whisper unavailable or user chose it) ── */}
        {manualMode && !transcript && (
          <section className="transcript-section">
            <div className="transcript-heading">
              <h2>Describe your agreement</h2>
              <span className="ai-badge ai-badge--manual">Manual</span>
            </div>
            <p className="ai-unavailable-hint">
              🎙 Voice transcription is not available right now.
              Type your agreement below — AI will still extract the details.
            </p>
            <textarea
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              placeholder="e.g. Ravi will fix the motor for ₹1,200 by Friday."
              rows={6}
              autoFocus
            />
            <button
              className="continue-button"
              onClick={handleContinue}
              disabled={!transcript.trim()}
            >
              Continue to review →
            </button>
          </section>
        )}

        {/* ── Transcript editor (after transcription or once manual text entered) ── */}
        {transcript && (
          <section className="transcript-section">
            <div className="transcript-heading">
              <h2>Your transcript</h2>
              <span>Editable</span>
            </div>

            <textarea
              value={transcript}
              onChange={(event) => setTranscript(event.target.value)}
              placeholder="Your spoken agreement will appear here…"
              rows={6}
            />

            {!manualMode && (
              <button
                className="voice-edit-button"
                onClick={handleVoiceEdit}
                disabled={editLoading}
              >
                {editLoading
                  ? "Transcribing…"
                  : editRecorder.status === "recording"
                  ? "⏹ Stop & append"
                  : "🎙 Edit using voice"}
              </button>
            )}

            {editRecorder.error && (
              <p className="error-message">{editRecorder.error}</p>
            )}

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
