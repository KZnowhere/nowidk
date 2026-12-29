import type { Frame, SceneFactory } from "./types";

// Shared reflection ramp for the software sampler and the GPU fragment pass.
export const metals = [
  [0.08, 0.98, 0.84, 0.19, 0.34, 0.84],
  [0.99, 0.35, 0.68, 0.46, 0.13, 0.98],
  [1, 0.64, 0.13, 0.99, 0.18, 0.07],
];
export function chromeUniforms({ width: w, height: h, time, pointer: p, settings: s }: Frame) {
  return new Float32Array([
    w,
    h,
    time * 0.35,
    s.scale,
    (p.x * w) / h,
    p.y,
    s.warp,
    p.touches ? 1 : 0,
    ...metals[s.palette],
    0,
    0,
  ]);
}
export const chrome2D: SceneFactory = () => {
  const buffer = document.createElement("canvas");
  const sampler = buffer.getContext("2d")!;
  return (ctx, frame) => {
    const [w, h, t, scale, px, py, warp, active, r, g, b, r2, g2, b2] = chromeUniforms(frame);
    const ratio = Math.min(1, Math.sqrt((frame.dt === 0 ? 500000 : 80000) / (w * h)));
    const W = Math.round(w * ratio),
      H = Math.round(h * ratio);
    if (W !== buffer.width || H !== buffer.height) {
      buffer.width = W;
      buffer.height = H;
    }
    const image = sampler.createImageData(W, H);
    for (let j = 0, k = 0; j < H; j++) {
      for (let i = 0; i < W; i++) {
        const u = (2 * i - W) / H,
          v = 1 - (2 * j) / H;
        const factor = (active * 1.6) / (1 + 4 * ((u - px) ** 2 + (v - py) ** 2));
        const x = (u + (v - py) * factor) * scale,
          y = (v + (px - u) * factor) * scale;
        const a = x + 0.62 * warp * Math.sin(y * 2.3 + t + Math.cos(x * 1.54 - t));
        const c = y + 0.58 * warp * Math.cos(2.1 * a - t + Math.sin(y * 1.5 + t));
        const f =
          Math.sin(a * 1.8 + t) + Math.sin(c * 2.7 + 0.65 * a - t) + 0.33 * Math.cos(4 * c - 2 * a + t);
        const m = 0.5 + 0.5 * Math.sin(f * 2.8 + 0.72 * a);
        const L = m ** 3 * 0.88 + 0.07;
        const spec = 0.92 * m ** 22 + 0.93 / (1 + 1800 * (m - 0.35) ** 2);
        const edge = (1 - m) ** 5 * (0.55 + 0.43 * Math.cos(a - t));
        image.data[k++] = 255 * (L * r + edge * r2 + spec);
        image.data[k++] = 255 * (L * g + edge * g2 + spec);
        image.data[k++] = 255 * (L * b + edge * b2 + spec);
        image.data[k++] = 255;
      }
    }
    sampler.putImageData(image, 0, 0);
    ctx.drawImage(buffer, 0, 0, w, h);
  };
};
