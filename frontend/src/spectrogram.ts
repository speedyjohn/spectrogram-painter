import { FFT } from "./fft";

const WINDOW = 2048;
const RANGE_DB = 50;

export interface PitchRange {
  low: number;
  high: number;
}

export interface Spectrogram {
  columns: number;
  rows: number;
  /** Brightness 0-255, row by row, highest pitch first. */
  pixels: Uint8Array;
}

/** Loudness of every pitch over time, in decibels below the loudest point. */
export function analyse(
  samples: Float32Array,
  sampleRate: number,
  { low, high }: PitchRange,
  columns: number,
): Spectrogram {
  const binWidth = sampleRate / WINDOW;
  const first = Math.round(low / binWidth);
  const last = Math.min(Math.round(high / binWidth), WINDOW / 2 - 1);
  const rows = last - first + 1;

  const fft = new FFT(WINDOW);
  const hann = Float32Array.from(
    { length: WINDOW },
    (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / WINDOW),
  );
  const re = new Float32Array(WINDOW);
  const im = new Float32Array(WINDOW);
  const power = new Float32Array(columns * rows);
  let loudest = 0;

  for (let column = 0; column < columns; column++) {
    const start = Math.round(((column + 0.5) / columns) * samples.length) - WINDOW / 2;
    for (let i = 0; i < WINDOW; i++) re[i] = (samples[start + i] ?? 0) * hann[i]!;
    im.fill(0);
    fft.run(re, im);
    for (let row = 0; row < rows; row++) {
      const bin = last - row;
      const value = re[bin]! ** 2 + im[bin]! ** 2;
      power[row * columns + column] = value;
      if (value > loudest) loudest = value;
    }
  }

  const pixels = new Uint8Array(columns * rows);
  if (loudest > 0) {
    for (let i = 0; i < power.length; i++) {
      const decibels = 10 * Math.log10(power[i]! / loudest);
      pixels[i] = Math.max(0, Math.round((decibels / RANGE_DB + 1) * 255));
    }
  }
  return { columns, rows, pixels };
}
