
const API_BASE = import.meta.env.VITE_API_URL ?? "";

/** Map a MIME type (possibly with codec params) to a safe filename extension. */
function extensionForMime(mimeType: string): string {
  if (mimeType.startsWith("audio/mp4") || mimeType.startsWith("audio/x-m4a")) {
    return ".m4a";
  }
  if (mimeType.startsWith("video/mp4")) {
    return ".mp4";
  }
  if (mimeType.startsWith("audio/ogg") || mimeType.startsWith("video/ogg")) {
    return ".ogg";
  }
  if (mimeType.startsWith("audio/mpeg")) {
    return ".mp3";
  }
  // Default — covers audio/webm, video/webm, and unknown types
  return ".webm";
}

export async function transcribeAudio(
  audioBlob: Blob,
  language: string
): Promise<string> {
  // Derive the right extension from the blob's actual MIME type so the
  // backend extension check always matches.
  const ext = extensionForMime(audioBlob.type);
  const filename = `agreement-audio${ext}`;

  // Use the base MIME type without codec parameters so the backend's
  // content-type check passes (browsers append e.g. ";codecs=opus").
  const baseMime = audioBlob.type.split(";")[0].trim() || "audio/webm";
  const cleanBlob = new Blob([audioBlob], { type: baseMime });

  const formData = new FormData();
  formData.append("audio", cleanBlob, filename);
  formData.append("language", language);

  const response = await fetch(`${API_BASE}/api/speech/transcribe`, {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    const err = await response.json().catch(() => null);
    const detail = err?.detail ?? "Transcription failed. Please try again.";
    throw new Error(typeof detail === "string" ? detail : JSON.stringify(detail));
  }

  const data = await response.json();

  if (typeof data.transcript !== "string") {
    throw new Error("Invalid transcription response.");
  }

  return data.transcript;
}
