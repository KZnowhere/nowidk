import { backdrop, light, TAU, type SceneFactory } from "./types";

export const mirror: SceneFactory = () => {
  const strokes: number[][] = [];
  let last = 0;
  return (ctx, { width: w, height: h, time, settings: s, pointer: p, color }) => {
    const k = Math.min(w, h) * 0.48;
    backdrop(ctx, w, h, "#09070d");
    ctx.translate(w / 2, h / 2);
    ctx.globalCompositeOperation = "lighter";
    light(ctx, 0, 0, k * 1.05, color, 0.1);
    // Store coordinates in the rotating frame so the active line meets the pen.
    const angle = time * 0.1;
    ctx.rotate(angle);
    if (p.down || p.touches !== last) {
      if (last !== p.touches) {
        strokes.push([]);
        last = p.touches;
      }
      const u = (p.x * w) / (2 * k),
        v = (-p.y * h) / (2 * k);
      const x = u * Math.cos(angle) + v * Math.sin(angle),
        y = v * Math.cos(angle) - u * Math.sin(angle);
      const stroke = strokes.at(-1)!;
      if (!stroke.length || Math.hypot(stroke.at(-2)! - x, stroke.at(-1)! - y) > 0.006)
        stroke.push(x, y);
      if (stroke.length > 1500) stroke.splice(0, 2);
      if (strokes.length > 16) strokes.shift();
    }
    const paths = strokes.length ? strokes : sample(time);
    const motif = paths.map((points) => {
      const path = new Path2D();
      path.moveTo(points[0] * k, points[1] * k);
      for (let i = 2; i < points.length; i += 2) path.lineTo(points[i] * k, points[i + 1] * k);
      if (points.length === 2) path.lineTo(points[0] * k + 0.1, points[1] * k);
      return path;
    });
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    for (let i = 0; i < s.folds * 2; i++) {
      ctx.save();
      ctx.rotate((Math.floor(i / 2) * TAU) / s.folds);
      if (i % 2 === 1) ctx.scale(1, -1);
      for (const [j, path] of motif.entries()) {
        ctx.strokeStyle = j % 3 === 1 ? "#db6046" : color;
        ctx.globalAlpha = 0.065;
        ctx.lineWidth = s.width * 4;
        ctx.stroke(path);
        ctx.globalAlpha = 0.53;
        ctx.lineWidth = s.width;
        ctx.stroke(path);
      }
      ctx.restore();
    }
  };
};
function sample(t: number) {
  return Array.from({ length: 5 }, (_, j) => {
    const points: number[] = [];
    for (let i = 0; i <= 160; i++) {
      const a = (TAU * i) / 160;
      const r = 0.52 + 0.39 * Math.cos(a) + 0.03 * Math.sin(4 * a + t + j);
      const w = (0.36 - j * 0.045) * Math.sin(a) + 0.15 * Math.cos(a * 3 + t * 0.41);
      points.push(r * Math.cos(w), r * Math.sin(w));
    }
    return points;
  });
}
