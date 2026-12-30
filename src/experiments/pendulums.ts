import { backdrop, light, TAU, type SceneFactory } from "./types";

// Frequencies differ by whole cycles over a 60-second period.
export function pendulumAngle(i: number, time: number, amplitude: number) {
  return amplitude * Math.cos((TAU * (24 + i) * time) / 60);
}
export const pendulums: SceneFactory =
  () =>
  (ctx, { width: w, height: h, time, pointer: p, settings: s, color }) => {
    backdrop(ctx, w, h, "#080812");
    const size = Math.min(w * 0.78, h);
    const moment = time + 5.6 + p.x * 10;
    const amplitude = (s.amplitude * Math.PI) / 180;
    const n = s.count;
    const span = Math.min(1, (w / (2 * size) - 0.04) / (0.465 + 0.96 * 0.61 * Math.sin(amplitude)));
    const start = 0.33 + 0.4 * p.y;
    ctx.translate(w / 2, h * 0.58);
    ctx.globalCompositeOperation = "lighter";
    light(ctx, 0, 0, size * 0.68, color, 0.1);
    for (let i = n - 1; i >= 0; i--) {
      const z = i / (n - 1),
        depth = 1 - 0.54 * z;
      const pivotX = (z - 0.5) * size * 0.93 * span;
      const pivotY = size * (-0.78 + z * 0.21);
      const L = size * 0.96 * (24 / (24 + i)) ** 0.82;
      const project = (at: number) => {
        const a = pendulumAngle(i, at, amplitude);
        return [
          pivotX + L * Math.sin(a) * 0.61 * span,
          pivotY + L * Math.cos(a) + size * start * (1 - depth),
        ] as const;
      };
      const [x, y] = project(moment);
      const radius = size * (0.04 - 0.00043 * n) * depth;
      const glow = i % 4 === 0 ? "#ffeac1" : color;
      ctx.globalCompositeOperation = "lighter";
      ctx.beginPath();
      for (let j = 22; j >= 0; j--) ctx.lineTo(...project(moment - 0.012 * j));
      ctx.globalAlpha = 0.23 * depth;
      ctx.lineWidth = Math.max(0.6, size * 0.0016);
      ctx.strokeStyle = glow;
      ctx.stroke();
      ctx.globalAlpha = depth * 0.63;
      const string = ctx.createLinearGradient(x, pivotY, x, y);
      string.addColorStop(0, "#6677bc10");
      string.addColorStop(1, glow);
      ctx.strokeStyle = string;
      ctx.beginPath();
      ctx.moveTo(pivotX - size * 0.024, pivotY);
      ctx.lineTo(x, y);
      ctx.lineTo(pivotX + size * 0.024, pivotY);
      ctx.stroke();
      light(ctx, x, y, radius * 4, glow, 0.32);
      ctx.globalCompositeOperation = "source-over";
      const pearl = ctx.createRadialGradient(x - radius * 0.38, y - radius * 0.49, 0, x, y, radius);
      pearl.addColorStop(0, "#ffffff");
      pearl.addColorStop(0.19, "#ffffeb");
      pearl.addColorStop(0.36, glow);
      pearl.addColorStop(0.71, "#382347");
      pearl.addColorStop(0.9, "#191522");
      pearl.addColorStop(1, glow);
      ctx.fillStyle = pearl;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, TAU);
      ctx.fill();
    }
  };
