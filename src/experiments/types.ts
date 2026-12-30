import type { Settings } from "@/lib/catalog";

export type PointerState = {
  x: number;
  y: number;
  yaw: number;
  pitch: number;
  down: boolean;
  touches: number;
};
export function neutralPointer(): PointerState {
  return { x: 0, y: 0, yaw: 0, pitch: 0, down: false, touches: 0 };
}
export type Frame = {
  width: number;
  height: number;
  time: number;
  dt: number;
  pointer: PointerState;
  settings: Settings;
  color: string;
};
// Each canvas gets its own state. Positions use normalized device coordinates.
export type Scene = (ctx: CanvasRenderingContext2D, frame: Frame) => void;
export type SceneFactory = () => Scene;
export const TAU = Math.PI * 2;
export function random(seed = 23731) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
export function light(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
  alpha = 1,
) {
  const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
  grad.addColorStop(0, color);
  grad.addColorStop(1, color + "00");
  ctx.globalAlpha = alpha;
  ctx.fillStyle = grad;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.globalAlpha = 1;
}
export function backdrop(ctx: CanvasRenderingContext2D, w: number, h: number, color = "#07080b") {
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, w, h);
}
