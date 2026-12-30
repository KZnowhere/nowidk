import { experiments, sanitize, type Slug, type Settings } from "./catalog";

export type Preset = { slug: Slug; name: string; values: Settings };
export const maxName = 40;
export function presetKey({ slug, name }: Pick<Preset, "name" | "slug">) {
  return slug + "/" + name.trim().normalize().toLowerCase();
}

export function parsePresets(data: unknown): Preset[] {
  if (!Array.isArray(data)) return [];
  const seen = new Set<string>();
  const presets: Preset[] = [];
  for (const row of data) {
    if (
      !row ||
      typeof row.name !== "string" ||
      !row.values ||
      typeof row.values !== "object" ||
      Array.isArray(row.values)
    )
      continue;
    const item = experiments.find((e) => e.slug === row.slug);
    const name = row.name.trim();
    if (
      !item ||
      !name ||
      name.length > maxName ||
      !item.controls.some((c) => Number.isFinite(row.values[c.key]))
    )
      continue;
    const preset = { name, slug: item.slug, values: sanitize(item, row.values) };
    const key = presetKey(preset);
    if (seen.has(key)) continue;
    seen.add(key);
    presets.push(preset);
  }
  return presets;
}

const format = "nowidk.presets";
export function exportPresets(presets: Preset[]) {
  return JSON.stringify({ format, version: 1, presets }, null, 2);
}
export function importPresets(text: string, current: Preset[]) {
  const data: unknown = JSON.parse(text);
  if (
    !data ||
    typeof data !== "object" ||
    !("version" in data) ||
    data.version !== 1 ||
    !("format" in data) ||
    data.format !== format ||
    !("presets" in data) ||
    !Array.isArray(data.presets)
  )
    throw Error("Unknown preset file");
  const incoming = parsePresets(data.presets);
  if (!incoming.length) throw Error("No recognized presets");
  const keys = new Set(current.map(presetKey));
  const added = incoming.filter((p) => !keys.has(presetKey(p)));
  return {
    presets: [...added, ...current],
    added: added.length,
    skipped: data.presets.length - added.length,
  };
}
