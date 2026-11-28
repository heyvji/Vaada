
import type { ReactNode } from "react";

interface Props {
  status: "idle" | "recording" | "paused" | "stopped";
  duration: number;
  audioUrl: string | null;
  error: string;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
  onRetry: () => void;
}

function formatTime(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const remaining = seconds % 60;

  return `${String(minutes).padStart(2, "0")}:${String(
    remaining
  ).padStart(2, "0")}`;
}

function VoiceRecorder({
  status,
  duration,
  audioUrl,
  error,
  onStart,
  onPause,
  onResume,
  onStop,
  onRetry,
}: Props) {
  const isRecording = status === "recording";
  const isPaused = status === "paused";
  const isStopped = status === "stopped";

  const bars: ReactNode[] = Array.from({ length: 35 }, (_, index) => (
    <span
      key={index}
      className={`wave-bar ${isRecording ? "animated" : ""}`}
      style={{
        height: `${12 + ((index * 17 + 23) % 43)}px`,
        animationDelay: `${index * 0.035}s`,
      }}
    />
  ));

  return (
    <div className="voice-recorder">
      <div className="recording-status">
        <span
          className={`status-dot ${
            isRecording ? "live" : isPaused ? "paused" : ""
          }`}
        />
        {isRecording
          ? "Recording your agreement"
          : isPaused
          ? "Recording paused"
          : isStopped
          ? "Recording complete"
          : "Ready to record"}
      </div>

      <div className="waveform">{bars}</div>

      <div className="recording-time">
        {formatTime(duration)}
      </div>

      <button
        className={`microphone-button ${
          isRecording ? "recording" : ""
        }`}
        onClick={
          status === "idle"
            ? onStart
            : isRecording
            ? onPause
            : isPaused
            ? onResume
            : onRetry
        }
        type="button"
        aria-label={
          status === "idle"
            ? "Start recording"
            : isRecording
            ? "Pause recording"
            : isPaused
            ? "Resume recording"
            : "Record again"
        }
      >
        {status === "idle" && "🎙"}
        {isRecording && "Ⅱ"}
        {isPaused && "▶"}
        {isStopped && "↻"}
      </button>

      <p className="mic-hint">
        {status === "idle"
          ? "Tap to start speaking"
          : isRecording
          ? "Tap to pause"
          : isPaused
          ? "Tap to resume"
          : "Tap to record again"}
      </p>

      {(isRecording || isPaused) && (
        <button className="stop-button" onClick={onStop}>
          Stop recording
        </button>
      )}

      {isStopped && audioUrl && (
        <div className="audio-preview">
          <p>Listen to your recording</p>
          <audio controls src={audioUrl} />
          <button className="retry-button" onClick={onRetry}>
            Record again
          </button>
        </div>
      )}

      {error && <p className="error-message">{error}</p>}
    </div>
  );
}

export default VoiceRecorder;
