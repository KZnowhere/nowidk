import { backdrop, light, random, TAU, type SceneFactory } from "./types";

export const stars: SceneFactory = () => {
  const rng = random(49);
  const sky = Array.from({ length: 3000 }, () => [rng() * TAU, rng() ** 0.7, rng(), rng() ** 3]);
  return (ctx, { width: w, height: h, time, settings: s, pointer: p, color }) => {
    backdrop(ctx, w, h, "#050714");
    const k = Math.max(w, h) * 0.7;
    ctx.translate(w * (0.5 + 0.42 * p.x), h * (0.5 - p.y * 0.42));
    ctx.globalCompositeOperation = "lighter";
    light(ctx, 0, 0, k * 0.68, color, 0.26);
    ctx.rotate(time * 0.028);
    for (let i = 0; i < s.density; i++) {
      const [a, r, d, l] = sky[i];
      const z = 1 - ((d + time * 0.28) % 1);
      const near = (r * k * 0.085) / (0.025 + z),
        far = (r * k * 0.085) / (0.025 + z + s.length * 0.15);
      const x = Math.cos(a),
        y = Math.sin(a);
      ctx.globalAlpha = (1 - z) * 0.86;
      ctx.strokeStyle = l > 0.67 ? "#fff1ff" : i % 4 === 0 ? "#9359ff" : color;
      ctx.lineWidth = 0.4 + l * 2;
      ctx.beginPath();
      ctx.moveTo(x * near, y * near);
      ctx.lineTo(x * far, y * far);
      ctx.stroke();
    }
  };
};
