import type { PitchRange } from "./spectrogram";

export interface SoundSettings extends PitchRange {
  seconds: number;
}

export async function makeSound(picture: Blob, settings: SoundSettings): Promise<Blob> {
  const body = new FormData();
  body.append("picture", picture, "picture.png");
  for (const [name, value] of Object.entries(settings)) body.append(name, String(value));

  let response: Response;
  try {
    response = await fetch("/api/sound", { method: "POST", body });
  } catch {
    throw new Error("Could not reach the server. Check your connection and try again.");
  }
  if (response.ok) return response.blob();
  const { detail } = (await response.json().catch(() => ({}))) as { detail?: unknown };
  throw new Error(typeof detail === "string" ? detail : "The server could not make the sound. Try again.");
}
