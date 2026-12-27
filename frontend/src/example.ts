/** The picture on the first visit: a moon over mountains. */
export function drawExample(context: OffscreenCanvasRenderingContext2D, width: number, height: number): void {
  const random = seeded(7);
  context.fillStyle = "#000";
  context.fillRect(0, 0, width, height);

  for (let i = 0; i < 90; i++) {
    context.fillStyle = `rgb(255 255 255 / ${0.4 + random() * 0.6})`;
    context.beginPath();
    context.arc(random() * width, random() * height * 0.6, 1.5 + random() * 2, 0, 7);
    context.fill();
  }
  drawMoon(context, width * 0.68, height * 0.3, height * 0.2, random);

  const ridges = 4;
  for (let i = 0; i < ridges; i++) {
    const depth = i / (ridges - 1);
    drawRidge(context, width, height, height * (0.68 + depth * 0.24), 190 - depth * 120, random);
  }
}

function drawMoon(
  context: OffscreenCanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  random: () => number,
): void {
  const glow = context.createRadialGradient(x, y, radius, x, y, radius * 2.2);
  glow.addColorStop(0, "rgb(255 255 255 / 0.35)");
  glow.addColorStop(1, "rgb(255 255 255 / 0)");
  context.fillStyle = glow;
  context.fillRect(x - radius * 2.2, y - radius * 2.2, radius * 4.4, radius * 4.4);

  context.save();
  context.beginPath();
  context.arc(x, y, radius, 0, 7);
  context.clip();
  context.fillStyle = "#fff";
  context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  for (let i = 0; i < 16; i++) {
    context.fillStyle = `rgb(0 0 0 / ${0.12 + random() * 0.22})`;
    context.beginPath();
    context.arc(
      x + (random() - 0.5) * radius * 1.8,
      y + (random() - 0.5) * radius * 1.8,
      radius * (0.06 + random() * 0.24),
      0,
      7,
    );
    context.fill();
  }
  context.restore();
}

function drawRidge(
  context: OffscreenCanvasRenderingContext2D,
  width: number,
  height: number,
  base: number,
  brightness: number,
  random: () => number,
): void {
  const heights = midpoints(7, height * 0.55, random);
  const step = width / (heights.length - 1);
  const outline = heights.map((h, i): [number, number] => [i * step, base - h * 0.8]);

  const fill = context.createLinearGradient(0, base - height * 0.3, 0, base + height * 0.14);
  fill.addColorStop(0, `rgb(${brightness} ${brightness} ${brightness})`);
  fill.addColorStop(1, "#000");
  context.fillStyle = fill;
  context.beginPath();
  context.moveTo(0, height);
  for (const point of outline) context.lineTo(...point);
  context.lineTo(width, height);
  context.fill();
}

/** Midpoint displacement: a jagged line that starts as five points. */
function midpoints(levels: number, roughness: number, random: () => number): number[] {
  let line = [random(), random(), random(), random(), random()].map((value) => value * roughness * 0.5);
  for (let level = 0; level < levels; level++) {
    line = line.flatMap((value, i) => {
      const next = line[i + 1];
      return next === undefined ? [value] : [value, (value + next) / 2 + (random() - 0.5) * roughness];
    });
    roughness *= 0.5;
  }
  return line;
}

function seeded(state: number): () => number {
  return () => {
    state = (state * 16_807) % 2_147_483_647;
    return state / 2_147_483_647;
  };
}
