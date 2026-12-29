import { backdrop, light, TAU, type SceneFactory } from "./types";

export const spiral: SceneFactory =
  () =>
  (ctx, { width: w, height: h, color, settings: s, time, pointer: p }) => {
    backdrop(ctx, w, h, "#080b0a");
    const k = Math.min(w, h) * 0.48;
    ctx.translate(w / 2, h / 2);
    light(ctx, 0, 0, k * 1.2, color, 0.15);
    const angle = (s.angle * TAU) / 360 + p.yaw * 0.003;
    const r0 = k / Math.sqrt(s.seeds);
    ctx.rotate(time * 0.08 + p.pitch);
    ctx.fillStyle = color;
    for (let i = 0; i < s.seeds; i++) {
      const a = i * angle,
        r = Math.sqrt(i) * r0;
      const size = r0 * (0.62 + 0.18 * Math.cos((33 * i) / s.seeds - time * 1.35));
      const x = r * Math.cos(a),
        y = r * Math.sin(a);
      ctx.globalAlpha = 0.25 + 0.73 * Math.pow(Math.sin((12 * r) / k - time * 0.47 - a / 2), 2);
      ctx.beginPath();
      ctx.ellipse(x, y, size, size * 0.73, a - 0.85, 0, TAU);
      ctx.fill();
      ctx.fillStyle = "#f5ffef";
      ctx.globalAlpha *= 0.75;
      ctx.beginPath();
      ctx.arc(x - size * 0.24, y - size * 0.2, size * 0.4, 0, TAU);
      ctx.fill();
      ctx.fillStyle = color;
    }
  };
