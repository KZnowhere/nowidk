import { experiments, findExperiment, type Experiment, type Slug, type Settings } from "./catalog";
import { presetKey, type Preset } from "./presets";

export type Slide = { id: string; item: Experiment; name: string; settings?: Settings };
export function slides(saved?: { bookmarks: Slug[]; presets: Preset[] }): Slide[] {
  const named =
    saved?.presets.map((p) => ({
      id: presetKey(p),
      item: findExperiment(p.slug),
      name: p.name,
      settings: p.values,
    })) ?? [];
  const labs = experiments
    .filter((e) => !saved || saved.bookmarks.includes(e.slug))
    .map((item) => ({ id: item.slug, item, name: item.title }));
  return [...named, ...labs];
}
export const durations = [10, 20, 45, 90] as const;
export function slideDuration(value: unknown) {
  return durations.find((n) => n === value) ?? 20;
}
