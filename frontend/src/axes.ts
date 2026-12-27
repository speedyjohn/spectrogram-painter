import type { SoundSettings } from "./api";

export function drawAxes(pitch: HTMLElement, time: HTMLElement, { low, high, seconds }: SoundSettings): void {
  const pitchTicks = ticks(low, high, 7).map((hz): Tick => [`${hz / 1000} kHz`, (hz - low) / (high - low)]);
  pitch.replaceChildren(...labels(pitchTicks, "bottom"));
  const timeTicks = ticks(0, seconds, 10).map((at): Tick => [formatTime(at), at / seconds]);
  time.replaceChildren(...labels(timeTicks, "left"));
}

export function formatTime(seconds: number): string {
  if (seconds < 60) return `${Number(seconds.toFixed(1))} s`;
  return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
}

/** Round numbers from low to high, about as many as asked. */
export function ticks(low: number, high: number, count: number): number[] {
  const rough = (high - low) / count;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].map((factor) => factor * power).find((candidate) => candidate >= rough)!;
  const first = Math.ceil(low / step);
  const last = Math.floor(high / step);
  return Array.from({ length: last - first + 1 }, (_, i) => Number(((first + i) * step).toPrecision(6)));
}

type Tick = [text: string, at: number];

function labels(all: Tick[], side: "left" | "bottom"): HTMLElement[] {
  return all.map(([text, at]) => {
    const item = document.createElement("li");
    item.textContent = text;
    item.style[side] = `${at * 100}%`;
    return item;
  });
}
