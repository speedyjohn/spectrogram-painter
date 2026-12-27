import { expect, test } from "vitest";
import { analyse } from "./spectrogram";

const RATE = 44_100;

function tone(frequency: number, seconds: number): Float32Array {
  return Float32Array.from({ length: RATE * seconds }, (_, i) =>
    Math.sin((2 * Math.PI * frequency * i) / RATE),
  );
}

test("a tone is a bright line at its pitch", () => {
  const { columns, rows, pixels } = analyse(tone(5000, 1), RATE, { low: 0, high: 10_000 }, 20);
  const column = Array.from({ length: rows }, (_, row) => pixels[row * columns + 10]!);
  const brightest = column.indexOf(Math.max(...column));
  expect(brightest / rows).toBeCloseTo(0.5, 1);
  expect(column[Math.round(rows * 0.2)]).toBe(0);
});

test("silence is black", () => {
  expect(
    analyse(new Float32Array(RATE), RATE, { low: 0, high: 10_000 }, 10).pixels.every((p) => p === 0),
  ).toBe(true);
});

test("the range stops at the highest pitch the sound can hold", () => {
  expect(analyse(new Float32Array(100), 8000, { low: 0, high: 20_000 }, 10).rows).toBe(1024);
});
