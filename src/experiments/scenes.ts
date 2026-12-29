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
};
