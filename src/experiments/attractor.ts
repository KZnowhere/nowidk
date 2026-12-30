import { backdrop, light, type SceneFactory } from "./types";

export function lorenz(rho: number, sigma: number) {
  const points = new Float32Array(9000 * 3);
  let x = 1,
    y = 1,
    z = 1;
  for (let i = -350; i < points.length / 3; i++) {
    const dx = sigma * (y - x),
      dy = x * (rho - z) - y,
      dz = x * y - (8 * z) / 3;
    x += 0.006 * dx;
    y += 0.006 * dy;
    z += 0.006 * dz;
    if (i >= 0) points.set([x, y, z - rho + 2], i * 3);
  }
  return points;
}
export const attractor: SceneFactory = () => {
  let orbit: Float32Array | undefined;
  let params = "";
  return (ctx, { width: w, height: h, settings: s, pointer: p, color, time }) => {
    const key = s.rho + "-" + s.sigma;
    if (!orbit || key !== params) {
      params = key;
      orbit = lorenz(s.rho, s.sigma);
    }
    backdrop(ctx, w, h);
    const k = Math.min(w / 58, h / 48) * Math.sqrt(28 / s.rho);
    const angle = p.yaw + 0.25 + 0.38 * Math.sin(time * 0.22);
    const cos = Math.cos(angle),
      sin = Math.sin(angle),
      c = Math.cos(p.pitch),
      d = Math.sin(p.pitch);
    ctx.translate(w / 2, h / 2);
    ctx.rotate(-0.17);
    ctx.globalCompositeOperation = "lighter";
    light(ctx, 0, 0, k * 24, color, 0.1);
    const path = new Path2D();
    for (let i = 0; i < orbit.length; i += 3) {
      const x = orbit[i],
        y = orbit[i + 1],
        z = orbit[i + 2];
      const u = (x * cos + y * sin) * k,
        v = (-z * c + (y * cos - x * sin) * d) * k;
      path.lineTo(u, v);
      const dist = (i / 3 + 9000 - ((time * 500) % 9000)) % 540;
      if (dist < 32) {
        ctx.fillStyle = "#ffedcf";
        ctx.globalAlpha = 0.9 * (1 - dist / 32);
        ctx.fillRect(u, v, 1.8, 1.8);
        if (dist < 1) light(ctx, u, v, 0.95 * k, color, 1);
      }
    }
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.055;
    ctx.lineWidth = 5;
    ctx.stroke(path);
    ctx.globalAlpha = 0.53;
    ctx.lineWidth = 1.1;
    ctx.stroke(path);
  };
};
