import { backdrop, light, random, TAU, type SceneFactory } from "./types";

export const gravity: SceneFactory = () => {
  const rng = random(240);
  const stars = Array.from({ length: 920 }, () => [rng(), rng(), rng() ** 4]);
  const grains = Array.from({ length: 2100 }, () => ({
    r: 0.34 + rng() ** 1.6 * 1.28,
    angle: rng() * TAU,
    depth: (rng() - 0.5) * rng() ** 2,
    gleam: 0.08 + rng() ** 4 * 0.9,
    weight: 0.001 + rng() ** 4 * 0.005,
  }));
  let phase = 0;
  return (ctx, { width: w, height: h, pointer: p, settings: s, color, dt }) => {
    const scale = Math.min(w * 0.45, h * 0.78);
    phase += dt * Math.sqrt(s.mass);
    backdrop(ctx, w, h, "#080609");
    ctx.fillStyle = color;
    for (const [x, y, l] of stars) {
      ctx.globalAlpha = 0.14 + 0.75 * l;
      ctx.fillRect(w * x, h * y, (1 + l) * scale * 0.004, (1 + l) * scale * 0.004);
    }
    ctx.globalAlpha = 1;
    ctx.translate(w * (0.5 + p.x * 0.34), h * (0.5 - p.y * 0.36));
    ctx.rotate(-0.31);
    ctx.scale(scale, scale);
    ctx.globalCompositeOperation = "lighter";
    light(ctx, 0, 0, 1.14, color, 0.21);
    ctx.save();
    ctx.scale(1.75, 0.29);
    light(ctx, 0, 0, 1, color, 0.38);
    ctx.restore();
    const radius = 0.267 * Math.pow(s.mass, 0.33);
    function half(front: boolean) {
      for (const grain of grains) {
        const { r, angle, depth, gleam, weight } = grain;
        const a = angle + phase * Math.pow(r, -1.5) * 0.64;
        if (Math.sin(a) > 0 !== front) continue;
        const rad = r * (radius / 0.267) ** 0.5;
        const length = ((0.0008 + weight * 3) * s.trails) / r;
        ctx.globalAlpha = gleam;
        ctx.strokeStyle = gleam > 0.78 ? "#ffe9cd" : color;
        ctx.lineWidth = weight;
        ctx.beginPath();
        ctx.ellipse(0, depth * 0.44 * rad, rad, rad * 0.255, depth * 0.26, a - length, a);
        ctx.stroke();
      }
    }
    half(false);
    ctx.globalAlpha = 1;
    light(ctx, 0, 0, radius * 1.9, color, 0.92);
    const halo = ctx.createRadialGradient(0, 0, radius * 0.9, 0, 0, radius * 1.44);
    halo.addColorStop(0, color);
    halo.addColorStop(0.14, "#fff6d6");
    halo.addColorStop(0.22, color + "a6");
    halo.addColorStop(1, color + "00");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.44, 0, TAU);
    ctx.fill();
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "#060508";
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, TAU);
    ctx.fill();
    ctx.globalCompositeOperation = "lighter";
    half(true);
    ctx.save();
    ctx.scale(1, 0.08);
    light(ctx, 0, 0, 0.99, color, 0.6);
    ctx.restore();
    light(ctx, radius * 0.97, -radius * 0.23, radius * 0.35, color, 0.9);
  };
};
