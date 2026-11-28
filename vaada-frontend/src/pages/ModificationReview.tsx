
import { useEffect, useState } from "react";

import type { Agreement } from "../types/agreement";
import {
  getAgreementById,
  sendRevisedAgreement,
  rejectModification,
} from "../services/agreementService";
import type { StoredAgreement } from "../services/agreementService";
import { transcribeAudio } from "../services/voiceService";
import { useVoiceRecorder } from "../hooks/useVoiceRecorder";
import VoiceRecorder from "../components/VoiceRecorder";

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
}

type SpeechRecognitionWindow = typeof window & {
  SpeechRecognition?: new () => SpeechRecognitionLike;
  webkitSpeechRecognition?: new () => SpeechRecognitionLike;
};

import "./ModificationReview.css";

interface Props {
  agreementId: string;
  onComplete?: (agreementId: string) => void;
}

function ModificationReview({
  agreementId,
  onComplete,
}: Props) {
  const [record, setRecord] = useState<StoredAgreement | null>(null);
  const [draft, setDraft] = useState<Agreement | null>(null);

  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);

  const [voiceNotes, setVoiceNotes] = useState("");
  const [error, setError] = useState("");
  const [voiceError, setVoiceError] = useState("");
  const [dictating, setDictating] = useState(false);

  const recorder = useVoiceRecorder();

  // Read the selected language safely.
  const getLanguage = () => {
    try {
      const savedData = localStorage.getItem("vaada_onboarding");

      if (!savedData) return "en";

      const parsed = JSON.parse(savedData);

      return parsed?.language || "en";
    } catch {
      return "en";
    }
  };

  const language = getLanguage();

  useEffect(() => {
    let active = true;

    async function loadAgreement() {
      try {
        setLoading(true);
        setError("");

        const result = await getAgreementById(agreementId);

        if (!active) return;

        if (!result) {
          setError("Agreement not found.");
          return;
        }

        setRecord(result);
        setDraft({ ...result.agreement });
      } catch {
        if (active) {
          setError("Unable to load agreement.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadAgreement();

    return () => {
      active = false;
    };
  }, [agreementId]);

  const updateField = <K extends keyof Agreement>(
    field: K,
    value: Agreement[K]
  ) => {
    setDraft((previous) =>
      previous ? { ...previous, [field]: value } : previous
    );
  };

  // Transcribe the recorded audio using the existing voice service.
  const handleVoiceTranscription = async () => {
    if (!recorder.audioBlob) {
      setVoiceError("Please record your changes first.");
      return;
    }

    try {
      setProcessing(true);
      setVoiceError("");

      const transcript = await transcribeAudio(
        recorder.audioBlob,
        language
      );

      setVoiceNotes((previous) =>
        previous.trim()
          ? `${previous.trim()} ${transcript}`
          : transcript
      );
    } catch (err) {
      setVoiceError(
        err instanceof Error
          ? err.message
          : "Voice transcription failed."
      );
    } finally {
      setProcessing(false);
    }
  };

  // Optional browser speech-to-text dictation.
  const handleVoiceEdit = () => {
    const win = window as SpeechRecognitionWindow;
    const SpeechRecognitionConstructor =
      win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRecognitionConstructor) {
      setVoiceError(
        "Voice dictation is not supported in this browser. Please type your changes."
      );
      return;
    }

    const recognition = new SpeechRecognitionConstructor();

    recognition.lang =
      language === "kn"
        ? "kn-IN"
        : language === "hi"
        ? "hi-IN"
        : "en-IN";

    recognition.interimResults = false;

    recognition.onresult = (event: { results: ArrayLike<SpeechRecognitionResult> }) => {
      const spokenText = Array.from(event.results)
        .filter((result) => result.isFinal)
        .map((result) => result[0].transcript)
        .join(" ");

      if (spokenText) {
        setVoiceNotes((previous) =>
          previous.trim()
            ? `${previous.trim()} ${spokenText}`
            : spokenText
        );
      }
    };

    recognition.onerror = () => {
      setVoiceError("Voice dictation failed. Please try again.");
      setDictating(false);
    };

    recognition.onend = () => setDictating(false);

    setVoiceError("");
    setDictating(true);

    try {
      recognition.start();
    } catch {
      setDictating(false);
      setVoiceError("Unable to start voice dictation.");
    }
  };

  const handleSend = async () => {
    if (!draft || processing) return;

    if (!window.confirm("Send this revised agreement for confirmation?")) {
      return;
    }

    try {
      setProcessing(true);
      setError("");

      await sendRevisedAgreement(agreementId, draft);

      onComplete?.(agreementId);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to send the revised agreement."
      );
    } finally {
      setProcessing(false);
    }
  };

  const handleReject = async () => {
    if (processing) return;

    if (!window.confirm("Are you sure you want to reject this modification request?")) {
      return;
    }

    try {
      setProcessing(true);
      setError("");

      await rejectModification(agreementId);

      onComplete?.(agreementId);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to reject the modification request."
      );
    } finally {
      setProcessing(false);
    }
  };

  if (loading) {
    return (
      <main className="modification-page">
        <p className="modification-loading">
          Loading agreement...
        </p>
      </main>
    );
  }

  if (error && (!record || !draft)) {
    return (
      <main className="modification-page">
        <p className="modification-error">{error}</p>
      </main>
    );
  }

  if (!record || !draft) return null;

  if (record.status !== "modification_requested") {
    return (
      <main className="modification-page">
        <header className="modification-header">
          <p className="modification-eyebrow">VAADA</p>
          <h1>No pending modification</h1>
          <p>
            This agreement does not currently have a pending
            modification request.
          </p>
        </header>
      </main>
    );
  }

  return (
    <main className="modification-page">
      <header className="modification-header">
        <p className="modification-eyebrow">
          VAADA · MODIFICATION REVIEW
        </p>

        <h1>Review requested changes</h1>

        <p>
          Read the second party's request, update the agreement,
          and review everything before sending it back.
        </p>
      </header>

      <section className="modification-request">
        <span className="modification-section-label">
          SECOND PARTY'S REQUEST
        </span>

        <h2>Requested changes</h2>

        <p>
          {record.modification_request ||
            "No request details available."}
        </p>
      </section>

      <section className="modification-voice">
        <span className="modification-section-label">
          VOICE INPUT
        </span>

        <h2>Speak your changes</h2>

        <p>
          Record your response. You can transcribe it and use the
          text as a reference while editing the fields below.
        </p>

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

        {recorder.status === "stopped" && (
          <button
            type="button"
            className="modification-secondary-button"
            onClick={handleVoiceTranscription}
            disabled={processing || !recorder.audioBlob}
          >
            {processing ? "Transcribing..." : "Transcribe recording"}
          </button>
        )}

        <label htmlFor="modification-voice-notes">
          Voice transcription / change notes
        </label>

        <textarea
          id="modification-voice-notes"
          className="modification-textarea"
          rows={4}
          value={voiceNotes}
          onChange={(e) => setVoiceNotes(e.target.value)}
          placeholder="Your transcription will appear here. You can also type your change notes."
        />

        <button
          type="button"
          className="modification-secondary-button"
          onClick={handleVoiceEdit}
          disabled={dictating || processing}
        >
          {dictating ? "Listening..." : "🎙 Dictate changes"}
        </button>

        {voiceError && (
          <p className="modification-error">{voiceError}</p>
        )}
      </section>

      <section className="modification-editor">
        <span className="modification-section-label">
          AGREEMENT EDITOR
        </span>

        <h2>Update agreement details</h2>

        <p>
          Make the requested changes manually. Check each field
          before sending the revised agreement.
        </p>

        <label htmlFor="mod-title">Agreement title</label>
        <input
          id="mod-title"
          value={draft.title}
          onChange={(e) => updateField("title", e.target.value)}
        />

        <label htmlFor="mod-person">Person involved</label>
        <input
          id="mod-person"
          value={draft.personInvolved}
          onChange={(e) =>
            updateField("personInvolved", e.target.value)
          }
        />

        <label htmlFor="mod-work">Work description</label>
        <textarea
          id="mod-work"
          value={draft.workDescription}
          onChange={(e) =>
            updateField("workDescription", e.target.value)
          }
        />

        <label htmlFor="mod-price">Price</label>
        <input
          id="mod-price"
          type="number"
          min="0"
          value={draft.price ?? ""}
          onChange={(e) =>
            updateField(
              "price",
              e.target.value === "" ? null : Number(e.target.value)
            )
          }
        />

        <label htmlFor="mod-currency">Currency</label>
        <input
          id="mod-currency"
          value={draft.currency}
          onChange={(e) =>
            updateField("currency", e.target.value)
          }
        />

        <label htmlFor="mod-deadline">Deadline</label>
        <input
          id="mod-deadline"
          value={draft.deadline}
          onChange={(e) =>
            updateField("deadline", e.target.value)
          }
        />

        <label htmlFor="mod-conditions">
          Conditions (one per line)
        </label>

        <textarea
          id="mod-conditions"
          value={draft.conditions.join("\n")}
          onChange={(e) =>
            updateField(
              "conditions",
              e.target.value
                .split("\n")
                .map((item) => item.trim())
                .filter(Boolean)
            )
          }
        />
      </section>

      {error && (
        <p className="modification-error">{error}</p>
      )}

      <section className="modification-actions">
        <button
          type="button"
          className="modification-send-button"
          onClick={handleSend}
          disabled={processing}
        >
          {processing
            ? "Saving..."
            : "Send revised agreement"}
        </button>

        <button
          type="button"
          className="modification-reject-button"
          onClick={handleReject}
          disabled={processing}
        >
          Reject modification request
        </button>
      </section>

      <p className="modification-notice">
        The revised agreement will need confirmation from the
        second party before it becomes confirmed.
      </p>
    </main>
  );
}

export default ModificationReview;
