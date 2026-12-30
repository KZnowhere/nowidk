import { backdrop, light, random, TAU, type SceneFactory } from "./types";

type Point = [number, number];
const add = (a: Point, b: Point, s = 1): Point => [a[0] + s * b[0], a[1] + s * b[1]];
const dot = (a: Point, b: Point) => a[0] * b[0] + a[1] * b[1];
const cross = (a: Point, b: Point) => a[0] * b[1] - a[1] * b[0];

// The normal points into the medium the ray is leaving.
export function bend(dir: Point, normal: Point, ratio: number) {
  const c = -dot(dir, normal);
  const k = 1 - ratio * ratio * (1 - c * c);
  if (k < 0) return { reflection: true, dir: add(dir, normal, 2 * c) };
  return {
    reflection: false,
    dir: add([dir[0] * ratio, dir[1] * ratio], normal, ratio * c - Math.sqrt(k)),
  };
}

function path(vertices: Point[], start: Point, direction: Point, index: number) {
  let p = start,
    dir = direction,
    inside = false;
  const points = [p];
  for (let hit = 0; hit < 7; hit++) {
    let min = Infinity,
      normal: Point = [0, 0];
    for (let i = 0; i < 3; i++) {
      const a = vertices[i],
        edge = add(vertices[(i + 1) % 3], a, -1);
      const to = add(a, p, -1),
        denom = cross(dir, edge);
      if (Math.abs(denom) < 1e-8) continue;
      const t = cross(to, edge) / denom,
        u = cross(to, dir) / denom;
      if (t > 1e-5 && u >= 0 && u <= 1 && t < min) {
        min = t;
        const scale = (inside ? -1 : 1) / Math.hypot(...edge);
        normal = [edge[1] * scale, -edge[0] * scale];
      }
    }
    if (!Number.isFinite(min)) break;
    p = add(p, dir, min);
    points.push(p);
    const result = bend(dir, normal, inside ? index : 1 / index);
    dir = result.dir;
    if (!result.reflection) inside = !inside;
    if (!inside) break;
  }
  if (!inside) points.push(add(p, dir, 10));
  return points;
}

export const prism: SceneFactory = () => {
  const rng = random(42);
  const specks = Array.from({ length: 340 }, () => [rng(), rng(), rng()]);
  return (ctx, { width: w, height: h, time: t, settings: s, pointer, color }) => {
    backdrop(ctx, w, h, "#070912");
    ctx.fillStyle = "#bacde4";
    for (const [x, y, f] of specks) {
      ctx.globalAlpha = 0.08 + 0.3 * f;
      ctx.fillRect(x * w, y * h, 1 + f, 1 + f);
    }
    ctx.globalAlpha = 1;
    const k = Math.min(w * 0.57, h * 0.84);
    ctx.translate(w * 0.46, h * 0.455);
    ctx.scale(k, k);
    const tilt = (s.tilt * Math.PI) / 180 + 0.055 * Math.sin(t * 0.45);
    const vertices: Point[] = Array.from({ length: 3 }, (_, i) => {
      const a = tilt + (i * TAU) / 3 - Math.PI / 2;
      return [Math.cos(a) * 0.46, Math.sin(a) * 0.46];
    });
    const glass = new Path2D();
    vertices.forEach(([x, y]) => glass.lineTo(x, y));
    glass.closePath();
    light(ctx, 0, 0, 0.62, color, 0.15);
    const gradient = ctx.createLinearGradient(-0.38, -0.22, 0.35, 0.29);
    gradient.addColorStop(0, color + "90");
    gradient.addColorStop(0.38, "#16203155");
    gradient.addColorStop(0.7, "#9bb8ff29");
    gradient.addColorStop(1, color + "87");
    ctx.fillStyle = gradient;
    ctx.fill(glass);
    ctx.save();
    ctx.clip(glass);
    for (let i = 0; i < 3; i++) {
      const a = vertices[i],
        b = vertices[(i + 1) % 3];
      ctx.fillStyle = ["#a3ccff13", "#0d143e63", "#d9efff0c"][i];
      ctx.beginPath();
      ctx.moveTo(...a);
      ctx.lineTo(...b);
      ctx.lineTo(0, 0.04);
      ctx.fill();
      ctx.strokeStyle = "#e0eeff36";
      ctx.lineWidth = 0.002;
      ctx.stroke();
    }
    ctx.restore();
    ctx.globalCompositeOperation = "lighter";
    const beam = -0.15 + pointer.x * 0.35 + 0.028 * Math.sin(t);
    const dir: Point = [Math.cos(beam), Math.sin(beam)];
    const start = add([0, -0.065 - pointer.y * 0.14], dir, -6);
    const paths = Array.from({ length: 88 }, (_, i) =>
      path(vertices, start, dir, 1.34 + s.dispersion * (i / 87)),
    );
    for (let i = 0; i < paths.length; i++) {
      const pts = paths[i],
        hue = ([0, 155, 280][s.palette] + i * 2.98) % 360;
      const line = new Path2D();
      pts.forEach((pt) => line.lineTo(...pt));
      ctx.strokeStyle = "hsl(" + hue + " 100% 59%)";
      ctx.lineWidth = 0.038;
      ctx.globalAlpha = 0.025;
      ctx.stroke(line);
      ctx.lineWidth = 0.0045;
      ctx.globalAlpha = 0.22;
      ctx.stroke(line);
    }
    const mid = paths[44];
    if (mid.length > 2) {
      light(ctx, ...mid[1], 0.102, color, 0.72);
      light(ctx, ...mid[mid.length - 2], 0.125, color, 0.65);
    }
    ctx.strokeStyle = "#bbe1ff";
    ctx.lineWidth = 0.008;
    ctx.globalAlpha = 0.44;
    ctx.stroke(glass);
    ctx.strokeStyle = color;
    ctx.lineWidth = 0.002;
    ctx.globalAlpha = 0.96;
    ctx.scale(0.965, 0.965);
    ctx.stroke(glass);
    for (const v of vertices) light(ctx, ...v, 0.07, color, 0.56);
  };
};
