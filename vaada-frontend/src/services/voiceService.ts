
export async function transcribeAudio(
  audioBlob: Blob,
  language: string
): Promise<string> {
  const formData = new FormData();

  formData.append("audio", audioBlob, "agreement-audio.webm");
  formData.append("language", language);

  const response = await fetch("/api/voice/transcribe", {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    throw new Error("Transcription failed. Please try again.");
  }

  const data = await response.json();

  if (typeof data.transcript !== "string") {
    throw new Error("Invalid transcription response.");
  }

  return data.transcript;
}
