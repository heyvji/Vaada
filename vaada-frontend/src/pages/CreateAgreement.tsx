
import { useState, useEffect } from "react";
import VoiceRecorder from "../components/VoiceRecorder";
import { useVoiceRecorder } from "../hooks/useVoiceRecorder";
import { transcribeAudio } from "../services/voiceService";
import "./CreateAgreement.css";

interface Props {
  onContinue: (transcript: string) => void;
}

function CreateAgreement({ onContinue }: Props) {
  const recorder = useVoiceRecorder();
  // A second recorder instance used exclusively for the "Edit using voice" button.
  const editRecorder = useVoiceRecorder();

  const [transcript, setTranscript] = useState("");
  const [loading, setLoading] = useState(false);
  const [transcriptionError, setTranscriptionError] = useState("");
  const [editLoading, setEditLoading] = useState(false);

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
      setTranscriptionError(
        error instanceof Error ? error.message : "Unable to transcribe audio."
      );
    } finally {
      setLoading(false);
    }
  };

  // "Edit using voice" — records a short correction clip and appends it to the
  // existing transcript via the backend (same path as the main recording).
  const handleVoiceEdit = async () => {
    setTranscriptionError("");

    if (editRecorder.status === "recording") {
      // Second click: stop recording and transcribe
      editRecorder.stopRecording();
      return;
    }

    // First click: start recording
    await editRecorder.startRecording();
  };

  // Once the edit recorder produces a blob, transcribe and append it.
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
      setTranscriptionError(
        error instanceof Error ? error.message : "Voice editing failed. Please try again."
      );
    } finally {
      setEditLoading(false);
      editRecorder.resetRecording();
    }
  };

  // When the edit recorder transitions to "stopped" with a blob, transcribe it.
  useEffect(() => {
    if (editRecorder.status === "stopped" && editRecorder.audioBlob) {
      handleEditBlobReady(editRecorder.audioBlob);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editRecorder.status, editRecorder.audioBlob]);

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
              disabled={editLoading}
            >
              {editLoading
                ? "Transcribing..."
                : editRecorder.status === "recording"
                ? "⏹ Stop & append"
                : "🎙 Edit using voice"}
            </button>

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
