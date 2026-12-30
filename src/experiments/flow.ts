import { backdrop, random, type SceneFactory } from "./types";

export const flow: SceneFactory =
  () =>
  (ctx, { width: w, height: h, pointer: p, settings: s, time, color }) => {
    const rng = random(22);
    backdrop(ctx, w, h, "#0a0709");
    ctx.globalCompositeOperation = "lighter";
    const t = time * 0.32;
    const n = 135;
    for (let i = 0; i < s.density; i++) {
      let y = rng() * 1.8 - 0.4;
      const phase = rng() * 0.24;
      ctx.globalAlpha = 0.06 + 0.45 * rng() ** 2;
      ctx.strokeStyle = i % 6 === 0 ? "#9f6de3" : i % 5 === 0 ? "#fcd897" : color;
      ctx.lineWidth = 0.5 + 1.3 * rng();
      ctx.beginPath();
      ctx.moveTo(0, y * h);
      for (let j = 1; j <= n; j++) {
        const x = j / n;
        const dx = ((x - 0.5 - p.x * 0.5) * w) / h,
          dy = y - 0.5 + p.y * 0.5;
        const pull = p.touches
          ? Math.atan2(dx, Math.abs(dy) + 0.01) * Math.exp(-10 * (dx * dx + dy * dy))
          : 0;
        const v =
          0.62 * Math.sin(12 * x + 5 * y + t) +
          0.45 * Math.cos(9 * y - 7 * x - t + phase * 4) +
          0.5 * Math.sin(16 * x - 8 * y + t);
        y += (s.curl * v * 0.63 + pull * 3) / n;
        ctx.lineTo(x * w, y * h);
      }
      ctx.stroke();
    }
  };
