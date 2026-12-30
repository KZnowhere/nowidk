import { random, type SceneFactory } from "./types";

const clamp = (x: number) => Math.min(1, Math.max(0, x));

/** Two concentration fields on a periodic grid. Keep reads and writes separate. */
export class ReactionField {
  a: Float32Array;
  b: Float32Array;
  private nextA: Float32Array;
  private nextB: Float32Array;
  constructor(
    public width: number,
    public height: number,
  ) {
    const size = width * height;
    this.a = new Float32Array(size).fill(1);
    this.b = new Float32Array(size);
    this.nextA = new Float32Array(size);
    this.nextB = new Float32Array(size);
  }

  seed(x: number, y: number, radius: number) {
    const w = this.width,
      h = this.height;
    for (let j = Math.floor(y - radius); j <= y + radius; j++) {
      for (let i = Math.floor(x - radius); i <= x + radius; i++) {
        if ((i - x) ** 2 + (j - y) ** 2 > radius * radius) continue;
        const pos = (((j % h) + h) % h) * w + (((i % w) + w) % w);
        this.a[pos] = 0.18;
        this.b[pos] = 0.88;
      }
    }
  }
  advance(feed: number, loss: number) {
    const { width: w, height: h, a, b, nextA, nextB } = this;
    for (let j = 0; j < h; j++) {
      const row = j * w,
        up = j ? row - w : row + w * (h - 1),
        down = j < h - 1 ? row + w : 0;
      for (let i = 0; i < w; i++) {
        const k = row + i,
          left = i ? i - 1 : w - 1,
          right = i < w - 1 ? i + 1 : 0;
        const u = a[k],
          v = b[k],
          reaction = u * v * v;
        const da = a[row + left] + a[row + right] + a[up + i] + a[down + i] - 4 * u;
        const db = b[row + left] + b[row + right] + b[up + i] + b[down + i] - 4 * v;
        nextA[k] = clamp(u + 0.19 * da - reaction + feed * (1 - u));
        nextB[k] = clamp(v + 0.095 * db + reaction - (loss + feed) * v);
      }
    }
    this.a = nextA;
    this.b = nextB;
    this.nextA = a;
    this.nextB = b;
  }
}
function initial(w: number, h: number) {
  const field = new ReactionField(w, h),
    rng = random(805);
  for (let i = 0; i < (w * h) / 114; i++) field.seed(rng() * w, rng() * h, 1.35 + 2 * rng());
  for (let i = 0; i < 215; i++) field.advance(0.037, 0.06);
  return field;
}

export const coral: SceneFactory = () => {
  const buffer = document.createElement("canvas");
  const paint = buffer.getContext("2d")!;
  let field: ReactionField, image: ImageData;
  let ticks = 0,
    touches = 0;
  let lastX = 0,
    lastY = 0;
  return (ctx, { width, height, dt, pointer, settings }) => {
    if (!field) {
      const ratio = Math.max(0.4, Math.min(2.5, width / height));
      const w = (buffer.width = Math.round(135 * Math.sqrt(ratio))),
        h = (buffer.height = Math.round(135 / Math.sqrt(ratio)));
      field = initial(w, h);
      image = paint.createImageData(w, h);
    }
    const { width: w, height: h } = field;
    const x = ((pointer.x + 1) * w) / 2,
      y = ((1 - pointer.y) * h) / 2;
    if (pointer.down || pointer.touches !== touches) {
      if (touches !== pointer.touches) {
        lastX = x;
        lastY = y;
        touches = pointer.touches;
      }
      const steps = Math.max(1, Math.ceil(Math.hypot(x - lastX, y - lastY) / 2));
      for (let i = 1; i <= steps; i++)
        field.seed(lastX + ((x - lastX) * i) / steps, lastY + ((y - lastY) * i) / steps, 4);
      lastX = x;
      lastY = y;
    }
    ticks += dt * 100;
    while (ticks >= 1) {
      field.advance(settings.feed, settings.loss);
      ticks--;
    }
    const { b } = field;
    const [r, g, blue] = [
      [255, 95, 101],
      [46, 241, 185],
      [123, 132, 255],
    ][settings.palette];
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        const k = j * w + i;
        const value = b[k];
        const grad = b[j * w + ((i + w - 1) % w)] + b[((j + h - 1) % h) * w + i] - 2 * value;
        const face = clamp((value - 0.05) * 3.4);
        const glint = clamp(grad * 4.8) * clamp(value * 6);
        const light = face * (0.86 + grad * 2);
        image.data[k * 4] = 10 + r * light + glint * 154;
        image.data[k * 4 + 1] = 7 + g * light + glint * 176;
        image.data[k * 4 + 2] = 28 + blue * light + glint * 134;
        image.data[k * 4 + 3] = 255;
      }
    }
    paint.putImageData(image, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(buffer, 0, 0, width, height);
  };
};
