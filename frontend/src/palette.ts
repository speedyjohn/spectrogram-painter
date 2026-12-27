/** Safelight colours: black, ember, amber, paper white. */
const STOPS: [at: number, r: number, g: number, b: number][] = [
  [0, 10, 7, 6],
  [70, 74, 26, 14],
  [140, 190, 84, 26],
  [200, 243, 162, 76],
  [255, 255, 244, 224],
];

/** One RGBA pixel for each brightness, ready to be copied into ImageData. */
export const PALETTE = Uint32Array.from({ length: 256 }, (_, value) => {
  const next = Math.max(
    1,
    STOPS.findIndex(([at]) => at >= value),
  );
  const [from, ...a] = STOPS[next - 1]!;
  const [to, ...b] = STOPS[next]!;
  const mix = (value - from) / (to - from);
  const [red, green, blue] = a.map((channel, i) => Math.round(channel + (b[i]! - channel) * mix));
  return (255 << 24) | (blue! << 16) | (green! << 8) | red!;
});
