import "@fontsource-variable/sofia-sans-extra-condensed";
import "@fontsource/barlow/400.css";
import "./style.css";
import { makeSound, type SoundSettings } from "./api";
import { drawAxes, formatTime } from "./axes";
import { Easel } from "./easel";
import { Screen } from "./screen";

type View = "picture" | "sound";

const byId = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

const easel = new Easel(byId<HTMLCanvasElement>("picture"));
const screen = new Screen(byId<HTMLCanvasElement>("spectrogram"), byId("cover"), byId("playhead"));
const text = byId<HTMLInputElement>("text");
const invert = byId<HTMLInputElement>("invert");
const make = byId<HTMLButtonElement>("make");
const play = byId<HTMLButtonElement>("play");
const position = byId<HTMLInputElement>("position");
const download = byId<HTMLAnchorElement>("download");

let view: View = "picture";
let soundScale: SoundSettings | null = null;

function pictureScale(): SoundSettings {
  const [low, high] = byId<HTMLSelectElement>("range").value.split("-").map(Number);
  return { seconds: Number(byId<HTMLSelectElement>("seconds").value), low: low!, high: high! };
}

function show(next: View): void {
  view = next;
  const isPicture = view === "picture";
  if (isPicture) screen.audio.pause();
  byId("view-picture").ariaPressed = String(isPicture);
  byId("view-sound").ariaPressed = String(!isPicture);
  for (const id of ["picture", "picture-tools"]) byId(id).hidden = !isPicture;
  for (const id of ["spectrogram", "cover", "playhead", "sound-tools"]) byId(id).hidden = isPicture;
  update();
}

function update(): void {
  byId("empty").hidden = view !== "picture" || !easel.isEmpty;
  byId<HTMLButtonElement>("undo").disabled = !easel.canUndo;
  drawAxes(byId("pitch"), byId("time"), (view === "sound" && soundScale) || pictureScale());
}

function say(message: string): void {
  byId("message").textContent = message;
}

async function attempt(action: () => Promise<void>): Promise<void> {
  say("");
  try {
    await action();
  } catch (error) {
    say(error instanceof Error ? error.message : String(error));
  }
}

async function openPicture(file: Blob): Promise<void> {
  try {
    await easel.openFile(file);
  } catch {
    throw new Error("This file is not a picture, or the browser cannot read it.");
  }
  show("picture");
}

async function openSound(file: File): Promise<void> {
  const range = { low: 0, high: 20_000 };
  const { seconds, url } = await screen.load(file, range, false);
  soundReady({ ...range, seconds }, url, file.name);
}

async function submitPicture(): Promise<void> {
  if (easel.isEmpty) throw new Error("The picture is empty, so there is nothing to hear yet.");
  make.disabled = true;
  make.textContent = "Making...";
  try {
    const scale = pictureScale();
    const sound = await makeSound(await easel.toPng(), scale);
    const { url } = await screen.load(sound, scale, true);
    soundReady(scale, url, "picture.wav");
    // The browser may refuse to start on its own, the Play button is there for that.
    await screen.audio.play().catch(() => undefined);
  } finally {
    make.disabled = false;
    make.textContent = "Make sound";
  }
}

function soundReady(scale: SoundSettings, url: string, name: string): void {
  soundScale = scale;
  download.href = url;
  download.download = name;
  byId<HTMLButtonElement>("view-sound").disabled = false;
  show("sound");
}

function openFile(file: File): void {
  void attempt(() => (file.type.startsWith("audio/") ? openSound(file) : openPicture(file)));
}

function connectFileButton(buttonId: string, inputId: string): void {
  const input = byId<HTMLInputElement>(inputId);
  byId(buttonId).addEventListener("click", () => input.click());
  input.addEventListener("change", () => {
    const file = input.files?.[0];
    if (file) openFile(file);
    input.value = "";
  });
}

easel.onChange = update;
screen.onTick = () => {
  play.textContent = screen.audio.paused ? "Play" : "Pause";
  position.value = String(screen.progress);
  const { currentTime, duration } = screen.audio;
  byId("clock").textContent = `${formatTime(currentTime)} of ${formatTime(duration || 0)}`;
};
screen.audio.addEventListener("loadedmetadata", () => screen.onTick());

connectFileButton("open-picture", "picture-file");
connectFileButton("open-sound", "sound-file");
byId("view-picture").addEventListener("click", () => show("picture"));
byId("view-sound").addEventListener("click", () => {
  show("sound");
  screen.revealAll();
});
byId("undo").addEventListener("click", () => easel.undo());
byId("clear").addEventListener("click", () => {
  text.value = "";
  easel.clear();
});
text.addEventListener("input", () => easel.setText(text.value));
invert.addEventListener("change", () => easel.setInverted(invert.checked));
byId("brush").addEventListener("input", (event) => {
  easel.brush = Number((event.target as HTMLInputElement).value);
});
byId("eraser").addEventListener("change", (event) => {
  easel.erase = (event.target as HTMLInputElement).checked;
});
for (const id of ["seconds", "range"]) byId(id).addEventListener("change", update);
byId("picture-tools").addEventListener("submit", (event) => {
  event.preventDefault();
  void attempt(submitPicture);
});
play.addEventListener("click", () => {
  if (screen.audio.paused) void attempt(() => screen.audio.play());
  else screen.audio.pause();
});
position.addEventListener("input", () => screen.seek(Number(position.value)));
document.addEventListener("dragover", (event) => event.preventDefault());
document.addEventListener("drop", (event) => {
  event.preventDefault();
  const file = event.dataTransfer?.files[0];
  if (file) openFile(file);
});

await document.fonts.load('600 100px "Sofia Sans Extra Condensed Variable"');
easel.showExample();
show("picture");
