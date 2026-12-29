import { random, TAU, type SceneFactory } from "./types";

const ramps = [
  [0x387dff, 0x58dbff, 0x91e9ff, 0x9391ff, 0xc282ff, 0xff83bc, 0xffbe91],
  [0xf83132, 0xff631d, 0xff9d34, 0xffed96, 0xfda162, 0xfa4759, 0xbd4488],
  [0x06aa96, 0x07e8bf, 0x95ffde, 0xb7e153, 0xe1fc73, 0xa6ff9f, 0x76ddd1],
];
export function spectrum(v: number, palette: number) {
  const colors = ramps[palette];
  const f = Math.min(5.999, Math.max(0, v * 6));
  const lo = Math.floor(f),
    t = f - lo;
  return [16, 8, 0].map(
    (s) => (((colors[lo] >> s) & 255) * (1 - t) + ((colors[lo + 1] >> s) & 255) * t) / 255,
  );
}

// Angle, displacement in the cross section, and luminosity form a ribbon.
// A second, less ordered population scatters around the edges.
export function makeCloud(lines: number, steps: number, palette: number) {
  const rng = random(79);
  const count = lines * steps;
  const coords = new Float32Array(count * 3);
  const shades = new Float32Array(count * 4);
  const sizes = new Float32Array(count);
  for (let i = 0; i < lines; i++) {
    const dust = i >= Math.floor(lines * 0.76);
    const v = i / Math.floor(lines * 0.76);
    const offset = rng();
    const lum = (0.48 + 0.52 * Math.pow(Math.cos(v * 16.5), 2)) * (0.6 + rng() * 0.6);
    for (let j = 0; j < steps; j++) {
      const k = i * steps + j;
      const a = TAU * (dust ? rng() : (j + offset) / steps);
      const f = dust ? rng() : v;
      const scatter = dust ? 0.07 + 0.6 * rng() ** 3 : 0.0015;
      coords.set(
        [
          a,
          (f - 0.5) * 0.95 + (rng() - 0.5) * scatter * 2,
          0.16 * Math.sin(f * 7.3 - 1.5) + (rng() - 0.5) * scatter * 2,
        ],
        k * 3,
      );
      const hue = 0.47 - 0.32 * Math.cos(a - 0.52) + 0.19 * Math.sin(a * 2 + 1.2) + (f - 0.5) * 0.53;
      const rgb = spectrum(hue, palette);
      const brightness = dust ? 0.16 + 0.64 * rng() : lum * (0.45 + 0.5 * rng());
      shades.set([...rgb, brightness], k * 4);
      sizes[k] = dust ? 0.52 + rng() ** 3 * 1.3 : 0.8 + rng() * 0.42;
    }
  }
  return { coords, shades, sizes };
}
export function orbitScale(width: number, height: number) {
  return Math.min(width * 0.307, height * 0.404);
}
export const orbit2D: SceneFactory = () => {
  const clouds = new Map<number, ReturnType<typeof makeCloud>>();
  let colors: string[] = [];
  let palette = -1;
  return (ctx, { width: w, height: h, time: t, pointer, settings: s }) => {
    if (palette !== s.palette) {
      palette = s.palette;
      if (!clouds.has(palette)) clouds.set(palette, makeCloud(82, 310, palette));
      const { shades, sizes } = clouds.get(palette)!;
      colors = Array.from(
        sizes,
        (_, i) =>
          "rgb(" +
          Array.from(shades.subarray(i * 4, i * 4 + 3), (v) => Math.round(v * 255)).join(",") +
          ")",
      );
    }
    const { coords, shades, sizes } = clouds.get(palette)!;
    const scale = orbitScale(w, h);
    const tilt = 0.51 + pointer.pitch + 0.08 * Math.sin(t * 0.25);
    const angle = 0.31 + pointer.yaw;
    const ct = Math.cos(tilt),
      st = Math.sin(tilt),
      ca = Math.cos(angle),
      sa = Math.sin(angle);
    ctx.translate(w / 2, h / 2);
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < sizes.length; i++) {
      const a = coords[i * 3] + t * 0.08,
        u = coords[i * 3 + 1],
        v = coords[i * 3 + 2];
      const spin = s.twist * a + t * 0.42 + 0.7 * Math.sin(2 * a - t * 0.23);
      const r = 1 + (u * Math.cos(spin) - v * Math.sin(spin)) * s.spread;
      const z =
        (u * Math.sin(spin) + v * Math.cos(spin)) * s.spread + 0.19 * Math.sin(2 * a + 0.9 + t * 0.36);
      const x = r * Math.cos(a),
        y = r * Math.sin(a) * st + z * ct;
      const d = (1 + 0.24 * Math.cos(a + 1.4)) * sizes[i] * Math.max(1.2, scale * 0.009);
      ctx.fillStyle = colors[i];
      ctx.globalAlpha = Math.min(1, shades[i * 4 + 3] * 0.96);
      ctx.fillRect((x * ca - y * sa) * scale, -(y * ca + x * sa) * scale, d, d);
    }
  };
};
