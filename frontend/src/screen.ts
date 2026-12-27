import { PALETTE } from "./palette";
import { analyse, type PitchRange } from "./spectrogram";

const COLUMNS = 1200;
const SAMPLE_RATE = 44_100;

/** Plays a sound and draws its spectrogram. What you see is computed from the audio, never from the picture. */
export class Screen {
  readonly audio = new Audio();
  onTick: () => void = () => undefined;

  private readonly context: CanvasRenderingContext2D;
  /** How much has been heard so far, 0 to 1. The rest stays dark. */
  private revealed = 1;
  private url = "";

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly cover: HTMLElement,
    private readonly playhead: HTMLElement,
  ) {
    this.context = canvas.getContext("2d")!;
    this.audio.addEventListener("play", () => this.tick());
    for (const name of ["pause", "seeked", "ended"]) this.audio.addEventListener(name, () => this.update());
    canvas.addEventListener("pointerdown", (event) => {
      this.seek(event.offsetX / canvas.clientWidth);
    });
  }

  get progress(): number {
    return this.audio.duration ? this.audio.currentTime / this.audio.duration : 0;
  }

  /** Returns the length in seconds and the address of the loaded sound. */
  async load(sound: Blob, range: PitchRange, hidden: boolean): Promise<{ seconds: number; url: string }> {
    const buffer = await decode(sound);
    const { columns, rows, pixels } = analyse(buffer.getChannelData(0), buffer.sampleRate, range, COLUMNS);
    this.canvas.width = columns;
    this.canvas.height = rows;
    const colors = Uint32Array.from(pixels, (value) => PALETTE[value]!);
    this.context.putImageData(new ImageData(new Uint8ClampedArray(colors.buffer), columns, rows), 0, 0);

    URL.revokeObjectURL(this.url);
    this.url = URL.createObjectURL(sound);
    this.audio.src = this.url;
    this.revealed = hidden ? 0 : 1;
    this.update();
    return { seconds: buffer.duration, url: this.url };
  }

  seek(progress: number): void {
    if (!this.audio.duration) return;
    this.audio.currentTime = progress * this.audio.duration;
    this.update();
  }

  revealAll(): void {
    this.revealed = 1;
    this.update();
  }

  private tick(): void {
    this.update();
    if (!this.audio.paused) requestAnimationFrame(() => this.tick());
  }

  private update(): void {
    this.revealed = Math.max(this.revealed, this.audio.ended ? 1 : this.progress);
    this.cover.style.transform = `scaleX(${1 - this.revealed})`;
    this.playhead.style.left = `${this.progress * 100}%`;
    this.onTick();
  }
}

async function decode(sound: Blob): Promise<AudioBuffer> {
  try {
    return await new OfflineAudioContext(1, 1, SAMPLE_RATE).decodeAudioData(await sound.arrayBuffer());
  } catch {
    throw new Error("This file is not a sound, or the browser cannot read it.");
  }
}
