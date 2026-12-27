import { drawExample } from "./example";

const WIDTH = 1280;
const HEIGHT = 720;

interface Stroke {
  size: number;
  erase: boolean;
  points: [x: number, y: number][];
}

/** The picture: an image at the bottom, then text, then brush strokes. White is loud, black is silent. */
export class Easel {
  brush = 18;
  erase = false;
  onChange: () => void = () => undefined;

  private readonly context: CanvasRenderingContext2D;
  private image: CanvasImageSource | null = null;
  private inverted = false;
  private text = "";
  private strokes: Stroke[] = [];

  constructor(readonly canvas: HTMLCanvasElement) {
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    this.context = canvas.getContext("2d", { willReadFrequently: true })!;
    canvas.addEventListener("pointerdown", (event) => this.startStroke(event));
    canvas.addEventListener("pointermove", (event) => this.continueStroke(event));
  }

  get isEmpty(): boolean {
    return !this.image && !this.text && this.strokes.length === 0;
  }

  get canUndo(): boolean {
    return this.strokes.length > 0;
  }

  showExample(): void {
    const example = new OffscreenCanvas(WIDTH, HEIGHT);
    drawExample(example.getContext("2d")!, WIDTH, HEIGHT);
    this.reset(example);
  }

  async openFile(file: Blob): Promise<void> {
    this.reset(await createImageBitmap(file));
  }

  setText(text: string): void {
    this.text = text.trim();
    this.redraw();
  }

  setInverted(inverted: boolean): void {
    this.inverted = inverted;
    this.redraw();
  }

  undo(): void {
    this.strokes.pop();
    this.redraw();
  }

  clear(): void {
    this.text = "";
    this.reset(null);
  }

  toPng(): Promise<Blob> {
    return new Promise((resolve, reject) =>
      this.canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Could not save the picture")))),
    );
  }

  redraw(): void {
    const { context } = this;
    context.fillStyle = "#000";
    context.fillRect(0, 0, WIDTH, HEIGHT);
    if (this.image) this.drawImage(this.image);
    if (this.text) this.drawText();
    for (const stroke of this.strokes) this.drawStroke(stroke);
    this.onChange();
  }

  private reset(image: CanvasImageSource | null): void {
    this.image = image;
    this.strokes = [];
    this.redraw();
  }

  private drawImage(image: CanvasImageSource): void {
    const { width, height } = image as ImageBitmap;
    const scale = Math.min(WIDTH / width, HEIGHT / height);
    const [w, h] = [width * scale, height * scale];
    const box = [(WIDTH - w) / 2, (HEIGHT - h) / 2, w, h] as const;
    const { context } = this;
    context.drawImage(image, ...box);
    // Blend modes instead of context.filter, which Safari does not have.
    context.globalCompositeOperation = "saturation";
    context.fillStyle = "#000";
    context.fillRect(...box);
    if (this.inverted) {
      context.globalCompositeOperation = "difference";
      context.fillStyle = "#fff";
      context.fillRect(...box);
    }
    context.globalCompositeOperation = "source-over";
  }

  private drawText(): void {
    const { context } = this;
    const font = (size: number) => `600 ${size}px "Sofia Sans Extra Condensed Variable", sans-serif`;
    context.font = font(100);
    const size = Math.min(440, (100 * WIDTH * 0.86) / context.measureText(this.text).width);
    context.font = font(size);
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.lineJoin = "round";
    // The dark outline keeps the text readable on top of an image.
    context.strokeStyle = "#000";
    context.lineWidth = size / 8;
    context.strokeText(this.text, WIDTH / 2, HEIGHT / 2);
    context.fillStyle = "#fff";
    context.fillText(this.text, WIDTH / 2, HEIGHT / 2);
  }

  private drawStroke({ size, erase, points }: Stroke): void {
    const { context } = this;
    context.strokeStyle = erase ? "#000" : "#fff";
    context.lineWidth = size;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.beginPath();
    context.moveTo(...points[0]!);
    for (const point of points) context.lineTo(...point);
    context.stroke();
  }

  private startStroke(event: PointerEvent): void {
    if (event.button !== 0) return;
    this.canvas.setPointerCapture(event.pointerId);
    const stroke = { size: this.brush, erase: this.erase, points: [this.locate(event)] };
    this.strokes.push(stroke);
    this.drawStroke(stroke);
    this.onChange();
  }

  private continueStroke(event: PointerEvent): void {
    const stroke = this.strokes.at(-1);
    if (!stroke || !this.canvas.hasPointerCapture(event.pointerId)) return;
    const from = stroke.points.at(-1)!;
    const added = event.getCoalescedEvents().map((moved) => this.locate(moved));
    if (added.length === 0) added.push(this.locate(event));
    stroke.points.push(...added);
    this.drawStroke({ ...stroke, points: [from, ...added] });
  }

  private locate(event: PointerEvent): [number, number] {
    const box = this.canvas.getBoundingClientRect();
    return [
      ((event.clientX - box.left) / box.width) * WIDTH,
      ((event.clientY - box.top) / box.height) * HEIGHT,
    ];
  }
}
