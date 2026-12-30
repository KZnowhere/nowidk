import type { Slug } from "@/lib/catalog";
import { orbit2D } from "./orbit";
import { gravity } from "./gravity";
import { waves } from "./waves";
import { chrome2D } from "./chrome";
import { attractor } from "./attractor";
import { mirror } from "./mirror";
import { stars } from "./stars";
import { spiral } from "./spiral";
import { flow } from "./flow";
import { prism } from "./prism";
import { pendulums } from "./pendulums";
import { coral } from "./coral";
import type { SceneFactory } from "./types";

export const scenes: Record<Slug, SceneFactory> = {
  "orbital-flux": orbit2D,
  "gravity-well": gravity,
  "wave-terrain": waves,
  "liquid-chrome": chrome2D,
  "strange-attractor": attractor,
  "mirror-ink": mirror,
  "star-tunnel": stars,
  "spiral-garden": spiral,
  "flow-lines": flow,
  "prism-shift": prism,
  "coral-bloom": coral,
  "pendulum-choir": pendulums,
};

// Dense paths and frame readback during recording can stall software GPUs.
// Hint only the 2D source canvas. Let the capture surface use the default compositor.
export const canvasOptions: Partial<Record<Slug, CanvasRenderingContext2DSettings>> = {
  "gravity-well": { willReadFrequently: true },
  "star-tunnel": { willReadFrequently: true },
  "spiral-garden": { willReadFrequently: true },
  "coral-bloom": { willReadFrequently: true },
  "wave-terrain": { willReadFrequently: true },
  "flow-lines": { willReadFrequently: true },
  "strange-attractor": { willReadFrequently: true },
  "mirror-ink": { willReadFrequently: true },
  "prism-shift": { willReadFrequently: true },
  "pendulum-choir": { willReadFrequently: true },
};
