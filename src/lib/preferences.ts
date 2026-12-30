"use client";

import { parsePresets } from "./presets";
import { useMemo, useSyncExternalStore } from "react";
import { experiments, type Language } from "./catalog";

const change = "nowidk:store";
const prefix = "nowidk:1:";
const memory = new Map<string, string>();
function read(key: string) {
  if (memory.has(key)) return memory.get(key)!;
  try {
    return localStorage.getItem(prefix + key);
  } catch {
    return null;
  }
}
function listen(callback: () => void) {
  window.addEventListener(change, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(change, callback);
    window.removeEventListener("storage", callback);
  };
}
export function write(key: string, value: unknown) {
  const data = JSON.stringify(value);
  try {
    localStorage.setItem(prefix + key, data);
    memory.delete(key);
  } catch {
    memory.set(key, data);
  }
  window.dispatchEvent(new Event(change));
}
export function parse(data: string | null): unknown {
  try {
    return data === null ? null : JSON.parse(data);
  } catch {
    return null;
  }
}
export function readSettings(slug: string) {
  return parse(read("lab:" + slug));
}
export function useValue(key: string) {
  const raw = useSyncExternalStore(
    listen,
    () => read(key),
    () => null,
  );
  return useMemo(() => parse(raw), [raw]);
}
export function useLanguage() {
  const lang: Language = useValue("lang") === "th" ? "th" : "en";
  return { lang, t: (en: string, th: string) => (lang === "th" ? th : en) };
}
export function useSaved() {
  const data = useValue("saved");
  return experiments
    .filter((item) => Array.isArray(data) && data.includes(item.slug))
    .map((item) => item.slug);
}
export function useView() {
  return useValue("view") === "list" ? "list" : "grid";
}
export function useSessionOnly() {
  return useSyncExternalStore(
    listen,
    () => memory.size > 0,
    () => false,
  );
}
export function useMounted() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

const media = "(prefers-reduced-motion: reduce)";
function listenMotion(callback: () => void) {
  const mq = window.matchMedia(media);
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}
export function useMotionPreference() {
  return useSyncExternalStore(
    listenMotion,
    () => window.matchMedia(media).matches,
    () => false,
  );
}

export function readPresets() {
  return parsePresets(parse(read("presets")));
}
export function usePresets() {
  const data = useValue("presets");
  return useMemo(() => parsePresets(data), [data]);
}
