export type Language = "en" | "th";
export type Copy = Record<Language, string>;
export const label = (en: string, th: string): Copy => ({ en, th });

export const categories = {
  simulation: label("Simulation", "จำลอง"),
  generative: label("Generative", "สร้างภาพ"),
  math: label("Mathematics", "คณิตศาสตร์"),
  interactive: label("Interactive", "โต้ตอบ"),
};

export type Category = keyof typeof categories;
export type Control = {
  key: string;
  label: Copy;
  min: number;
  max: number;
  step: number;
  initial: number;
};
export type Settings = Record<string, number>;
type Entry = {
  slug: string;
  title: string;
  category: Category;
  description: Copy;
  gesture: Copy;
  controls: readonly Control[];
  palette: readonly [string, string, string];
};

function slider(
  key: string,
  en: string,
  th: string,
  min: number,
  max: number,
  step: number,
  initial: number,
): Control {
  return { key, label: label(en, th), min, max, step, initial };
}
const speed = slider("speed", "Speed", "ความเร็ว", 0.1, 2.5, 0.1, 1);
const rotate = label("Drag to rotate", "ลากเพื่อหมุน");
export const experiments = [
  {
    slug: "gravity-well",
    title: "Gravity Well",
    category: "simulation",
    description: label(
      "Pull a stream of burning dust into orbit. Move the center of gravity and watch the trails bend.",
      "ย้ายจุดศูนย์กลางแรงดึงดูด แล้วดูเส้นทางของฝุ่นเรืองแสงที่โค้งเข้าสู่วงโคจร",
    ),
    gesture: label("Drag to move gravity", "ลากเพื่อย้ายจุดดึงดูด"),
    controls: [
      speed,
      slider("mass", "Gravity", "แรงดึงดูด", 0.25, 2.5, 0.05, 1),
      slider("trails", "Trail length", "ความยาวหาง", 1, 25, 1, 13),
    ],
    palette: ["#ff7432", "#75dffe", "#ff6ea3"],
  },
  {
    slug: "wave-terrain",
    title: "Wave Terrain",
    category: "math",
    description: label(
      "Shape a rolling landscape of sine waves. Touch the surface to send ripples across the grid.",
      "สร้างภูมิประเทศด้วยคลื่นไซน์ แตะพื้นผิวเพื่อส่งระลอกคลื่นไปทั่วตาราง",
    ),
    gesture: label("Touch to make ripples", "แตะเพื่อสร้างคลื่น"),
    controls: [
      speed,
      slider("height", "Amplitude", "แอมพลิจูด", 0.15, 1.8, 0.05, 1),
      slider("frequency", "Frequency", "ความถี่", 1, 8, 0.1, 3.2),
    ],
    palette: ["#ab8bff", "#7df7bf", "#ff9265"],
  },
  {
    slug: "liquid-chrome",
    title: "Liquid Chrome",
    category: "interactive",
    description: label(
      "Bend a pool of liquid metal with your pointer. Explore the reflections as the surface folds.",
      "ลากผ่านผิวโลหะเหลว แล้วสังเกตแสงสะท้อนที่เปลี่ยนตามความโค้งของผิว",
    ),
    gesture: label("Drag to bend the surface", "ลากเพื่อดัดผิวโลหะ"),
    controls: [
      speed,
      slider("scale", "Scale", "ขนาดลาย", 0.4, 2.6, 0.05, 1),
      slider("warp", "Distortion", "ความบิดเบี้ยว", 0, 2, 0.05, 1),
    ],
    palette: ["#4cf3ce", "#ff95ce", "#ffc56d"],
  },
  {
    slug: "orbital-flux",
    title: "Orbital Flux",
    category: "generative",
    description: label(
      "A living ring of light, woven from thousands of particles. Drag to shift your perspective.",
      "หมุนวงแหวนแสงที่ถักทอจากอนุภาคนับหมื่น แล้วลองเปลี่ยนมุมมองด้วยการลาก",
    ),
    gesture: rotate,
    controls: [
      speed,
      slider("twist", "Twist", "เกลียว", -6, 6, 1, 3),
      slider("spread", "Spread", "ความกว้าง", 0.3, 1.7, 0.05, 1),
    ],
    palette: ["#94bfff", "#ff9264", "#bbfc67"],
  },
  {
    slug: "strange-attractor",
    title: "Strange Attractor",
    category: "math",
    description: label(
      "Trace the two wings of the Lorenz attractor. Change its parameters to see how a tiny shift redirects the entire path.",
      "ติดตามเส้นทางสองปีกของระบบลอเรนซ์ ลองเปลี่ยนค่าเล็กน้อยเพื่อดูว่าเส้นทางเปลี่ยนไปอย่างไร",
    ),
    gesture: rotate,
    controls: [
      speed,
      slider("rho", "Rho (ρ)", "โร (ρ)", 14, 50, 0.5, 28),
      slider("sigma", "Sigma (σ)", "ซิกมา (σ)", 5, 18, 0.5, 10),
    ],
    palette: ["#f6699b", "#61d8ff", "#fbd661"],
  },
  {
    slug: "mirror-ink",
    title: "Mirror Ink",
    category: "interactive",
    description: label(
      "Draw with symmetry. Each stroke fans out into mirrored ribbons around a common center.",
      "วาดเส้นให้สะท้อนรอบจุดศูนย์กลาง ทุกเส้นจะกลายเป็นลวดลายสมมาตร",
    ),
    gesture: label("Drag to draw", "ลากเพื่อวาด"),
    controls: [
      speed,
      slider("folds", "Mirrors", "จำนวนกระจก", 3, 18, 1, 9),
      slider("width", "Brush width", "ขนาดแปรง", 1, 8, 0.5, 2),
    ],
    palette: ["#ffd57c", "#a991ff", "#51e2e1"],
  },
  {
    slug: "star-tunnel",
    title: "Star Tunnel",
    category: "simulation",
    description: label(
      "Steer through a field of distant stars. Stretch the light trails to turn a gentle drift into a rush.",
      "พุ่งผ่านหมู่ดาว ปรับความยาวเส้นแสงเพื่อเปลี่ยนความรู้สึกของความเร็ว",
    ),
    gesture: label("Drag to steer", "ลากเพื่อเปลี่ยนทิศ"),
    controls: [
      speed,
      slider("length", "Light trails", "ความยาวแสง", 0.04, 0.8, 0.02, 0.26),
      slider("density", "Stars", "จำนวนดาว", 300, 3000, 100, 1600),
    ],
    palette: ["#6aa9ff", "#e58fff", "#ffb765"],
  },
  {
    slug: "spiral-garden",
    title: "Spiral Garden",
    category: "generative",
    description: label(
      "Grow a spiral from a single angle. Try the golden angle, then nudge it to discover new patterns.",
      "สร้างเกลียวจากมุมเพียงค่าเดียว เริ่มจากมุมทองคำแล้วขยับทีละน้อยเพื่อค้นหาลวดลายใหม่",
    ),
    gesture: label("Drag to turn the spiral", "ลากเพื่อบิดเกลียว"),
    controls: [
      speed,
      slider("angle", "Angle (°)", "มุม (°)", 130, 145, 0.01, 137.51),
      slider("seeds", "Seeds", "จำนวนเมล็ด", 200, 3000, 50, 1300),
    ],
    palette: ["#d5f775", "#ff9670", "#80dcff"],
  },
  {
    slug: "flow-lines",
    title: "Flow Lines",
    category: "generative",
    description: label(
      "Comb a field of fine threads into currents. Drag across the stream to weave a new eddy.",
      "ลากผ่านกระแสเส้นด้ายเพื่อสร้างวังวนและลวดลายใหม่",
    ),
    gesture: label("Drag to create a vortex", "ลากเพื่อสร้างวังวน"),
    controls: [
      speed,
      slider("curl", "Curl", "ความโค้ง", 0, 3, 0.05, 1.4),
      slider("density", "Threads", "จำนวนเส้น", 60, 500, 10, 280),
    ],
    palette: ["#fc9167", "#8beacb", "#adc0ff"],
  },

  {
    slug: "prism-shift",
    title: "Prism Shift",
    category: "interactive",
    description: label(
      "Aim a beam through a glass prism. Tilt the glass to split the colors or trap a ray inside.",
      "เล็งลำแสงผ่านปริซึมแล้วเอียงกระจกเพื่อแยกสีหรือดูแสงสะท้อนภายใน",
    ),
    gesture: label("Drag to aim the beam", "ลากเพื่อเล็งแสง"),
    controls: [
      speed,
      slider("tilt", "Tilt (°)", "มุมเอียง (°)", -30, 30, 1, 0),
      slider("dispersion", "Dispersion", "การกระจายสี", 0, 0.28, 0.01, 0.17),
    ],
    palette: ["#b5d4ff", "#71ffd9", "#ffa1ce"],
  },
  {
    slug: "coral-bloom",
    title: "Coral Bloom",
    category: "simulation",
    description: label(
      "Paint fresh seeds in a growing pattern. Change how quickly the two fields react and spread.",
      "แตะเพื่อเติมจุดกำเนิดลวดลาย ปรับอัตราการเติมและการสลายเพื่อดูการเปลี่ยนแปลง",
    ),
    gesture: label("Drag to seed the pattern", "ลากเพื่อสร้างลาย"),
    controls: [
      speed,
      slider("feed", "Feed", "อัตราการเติม", 0.018, 0.068, 0.001, 0.037),
      slider("loss", "Removal", "อัตราการสลาย", 0.048, 0.069, 0.001, 0.06),
    ],
    palette: ["#ff5f65", "#2ef1b9", "#7b84ff"],
  },
  {
    slug: "pendulum-choir",
    title: "Pendulum Choir",
    category: "simulation",
    description: label(
      "Swing a row of pendulums at different rates. Scrub through time to find the moment they align.",
      "ดูแถวลูกตุ้มที่แกว่งด้วยความถี่ต่างกัน ลากเพื่อเลื่อนเวลาไปหาจุดที่ลูกตุ้มกลับมาเรียงตัว",
    ),
    gesture: label("Drag to shift time and angle", "ลากเพื่อเลื่อนเวลาและมุมมอง"),
    controls: [
      speed,
      slider("count", "Pendulums", "จำนวนลูกตุ้ม", 6, 32, 1, 18),
      slider("amplitude", "Swing (°)", "มุมแกว่ง (°)", 5, 65, 1, 33),
    ],
    palette: ["#ffab57", "#a4a4ff", "#5be8e4"],
  },
] as const satisfies readonly Entry[];

export type Slug = (typeof experiments)[number]["slug"];
export type Experiment = Entry & { slug: Slug };
export const featured = ["orbital-flux", "gravity-well", "wave-terrain"].map(findExperiment);
export function findExperiment(slug: string): Experiment {
  const result = experiments.find((item) => item.slug === slug);
  if (!result) throw Error("Unknown experiment " + slug);
  return result;
}
export function defaults(item: Experiment): Settings {
  return Object.fromEntries([...item.controls.map((c) => [c.key, c.initial]), ["palette", 0]]);
}

export function sanitize(item: Experiment, saved: unknown): Settings {
  const settings = defaults(item);
  if (!saved || typeof saved !== "object") return settings;
  const source = saved as Record<string, unknown>;
  for (const { key, min, max, step } of item.controls) {
    const value = source[key];
    if (typeof value === "number" && Number.isFinite(value)) {
      const clamped = Math.max(min, Math.min(max, value));
      settings[key] = Number((min + step * Math.round((clamped - min) / step)).toFixed(3));
    }
  }
  if (source.palette === 1 || source.palette === 2) settings.palette = source.palette;
  return settings;
}
export function readLink(item: Experiment, query: string): Settings | null {
  const params = new URLSearchParams(query);
  if (params.get("v") !== "1") return null;
  const entries = Object.entries(defaults(item)).map(([key, val]) => [
    key,
    params.get(key)?.trim() ? Number(params.get(key)) : val,
  ]);
  return sanitize(item, Object.fromEntries(entries));
}
export function settingsQuery(item: Experiment, values: Settings) {
  const params = new URLSearchParams({ v: "1" });
  for (const [key, val] of Object.entries(sanitize(item, values))) params.set(key, String(val));
  return "?" + params.toString();
}
export function filterCatalog(category: Category | "all", query: string, saved?: string[]) {
  const term = query.trim().toLowerCase();
  return experiments.filter((item) => {
    const type = categories[item.category];
    return (
      (!saved || saved.includes(item.slug)) &&
      (category === "all" || item.category === category) &&
      [item.title, type.en, type.th, item.description.en, item.description.th].some((t) =>
        t.toLowerCase().includes(term),
      )
    );
  });
}
