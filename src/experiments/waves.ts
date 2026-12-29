import { backdrop, light, type SceneFactory } from "./types";

export const waves: SceneFactory = () => {
  let touches = 0,
    last = -10;
  const ripples: { x: number; y: number; t: number }[] = [];
  return (ctx, { width: w, height: h, time, pointer: p, settings: s, color }) => {
    backdrop(ctx, w, h, "#080810");
    light(ctx, w * 0.55, h * 0.56, w * 0.56, color, 0.31);
    if (p.touches !== touches || (p.down && time - last > 0.3)) {
      touches = p.touches;
      last = time;
      ripples.push({ x: p.x, y: -p.y, t: time });
    }
    while (ripples.length > 5 || (ripples.length && time - ripples[0].t > 3)) ripples.shift();
    const rows = 66,
      cols = 90;
    const prev = new Float32Array(cols + 1);
    const stretch = Math.min(w * 0.62, h) * 0.26;
    ctx.lineJoin = "round";
    ctx.lineWidth = Math.max(0.65, h / 630);
    const ink = ctx.createLinearGradient(0, h * 0.15, w, h * 0.7);
    ink.addColorStop(0, color);
    ink.addColorStop(0.4, "#f1eaff");
    ink.addColorStop(0.76, color);
    ink.addColorStop(1, color + "80");
    ctx.strokeStyle = ink;
    for (let j = 0; j <= rows; j++) {
      const z = (2 * j) / rows - 1;
      const line = new Path2D(),
        mesh = new Path2D();
      for (let i = 0; i <= cols; i++) {
        const u = (i * 2) / cols - 1;
        const x = u * (1.23 + 0.18 * z);
        const phase = x * s.frequency + time * 0.54;
        const height =
          0.51 * Math.cos(phase * 1.29 + z * 2.8) +
          0.35 * Math.sin(phase * 1.98 - z * 3.2 + time * 0.3) +
          0.24 * Math.cos(phase * 0.64 + z * 5);
        let y = h * (0.6 + z * 0.34) - stretch * s.height * height * (1 - 0.6 * z * z);
        for (const ripple of ripples) {
          const d = Math.hypot(x - ripple.x, ((z * 0.7 - ripple.y) * h) / w);
          const age = time - ripple.t;
          y -= stretch * Math.sin(d * 20 - age * 11 + 1.3) * Math.exp(-age - 9 * (d - age * 0.62) ** 2);
        }
        const px = (w * (x + 1)) / 2;
        line.lineTo(px, y);
        if (j && i % 2 === 0) {
          mesh.moveTo(px, y);
          mesh.lineTo((w * (1 + u * (1.23 + 0.18 * (z - 2 / rows)))) / 2, prev[i]);
        }
        prev[i] = y;
      }
      const face = new Path2D(line);
      face.lineTo(w * 1.28, h * 1.6);
      face.lineTo(-w * 0.28, h * 1.6);
      face.closePath();
      ctx.fillStyle = "#09091a";
      ctx.globalAlpha = 0.93;
      ctx.fill(face);
      ctx.globalAlpha = (0.22 + 0.65 * (1 - z * z)) * 0.46;
      ctx.stroke(mesh);
      ctx.globalAlpha = 0.26 + 0.74 * (1 - z * z);
      ctx.stroke(line);
    }
  };
};
