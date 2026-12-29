import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import {
  defaults,
  experiments,
  featured,
  filterCatalog,
  findExperiment,
  readLink,
  sanitize,
  settingsQuery,
} from "../src/lib/catalog";
import { scenes } from "../src/experiments/scenes";
import { lorenz } from "../src/experiments/attractor";
import { makeCloud } from "../src/experiments/orbit";
import { random } from "../src/experiments/types";
import { parse } from "../src/lib/preferences";

test("every experiment has a unique static route, a poster and a software renderer", () => {
  assert.equal(new Set(experiments.map((e) => e.slug)).size, experiments.length);
  for (const item of experiments) {
    assert.match(item.slug, /^[a-z0-9-]+$/);
    assert.ok(existsSync("public/posters/" + item.slug + ".webp"));
    assert.equal(typeof scenes[item.slug], "function");
    assert.equal(new Set(item.controls.map((c) => c.key)).size, item.controls.length);
    assert.deepEqual(sanitize(item, defaults(item)), defaults(item));
    assert.equal(findExperiment(item.slug), item);
  }
  assert.ok(featured.length);
  assert.throws(() => findExperiment("unknown"));
});

test("filtering intersects category, saved items and Thai or English text", () => {
  assert.deepEqual(
    filterCatalog("math", "  WaVE ").map((e) => e.slug),
    ["wave-terrain"],
  );
  assert.equal(filterCatalog("all", "โลหะ")[0].slug, "liquid-chrome");
  assert.equal(filterCatalog("math", "", ["gravity-well"]).length, 0);
  assert.equal(filterCatalog("all", "", []).length, 0);
  assert.equal(filterCatalog("all", "").length, experiments.length);
});

test("bad local data falls back safely, controls are bounded and quantized", () => {
  const item = findExperiment("orbital-flux");
  for (const input of [
    undefined,
    null,
    "bad",
    23,
    parse("{"),
    { speed: "1", twist: NaN, spread: Infinity, palette: "2" },
  ]) {
    assert.deepEqual(sanitize(item, input), defaults(item));
  }
  assert.deepEqual(sanitize(item, { twist: 777, spread: -1, speed: 1.17, palette: 42, junk: "xyz" }), {
    speed: 1.2,
    twist: 6,
    spread: 0.3,
    palette: 0,
  });
});
test("shared controls round trip without unknown keys or private values", () => {
  for (const item of experiments) {
    const values = Object.fromEntries(item.controls.map((c) => [c.key, c.max]));
    values.palette = 2;
    const query = settingsQuery(item, { ...values, private: 5 });
    assert.doesNotMatch(query, /private/);
    assert.deepEqual(readLink(item, query), values);
    assert.equal(readLink(item, "?v=2"), null);
    assert.deepEqual(readLink(item, "?v=1&speed=NaN&palette=3"), defaults(item));
  }
});

test("deterministic particle buffers are finite in every palette", () => {
  const a = random(),
    b = random();
  assert.deepEqual(Array.from({ length: 8 }, a), Array.from({ length: 8 }, b));
  for (const palette of [0, 1, 2]) {
    const cloud = makeCloud(24, 140, palette);
    assert.equal(cloud.coords.length, 24 * 140 * 3);
    assert.ok(cloud.coords.every(Number.isFinite));
    assert.ok(cloud.shades.every((n) => n >= 0 && n <= 1));
    assert.ok(cloud.sizes.every((n) => n > 0));
  }
});
test("Lorenz integration stays finite at control limits", () => {
  for (const rho of [14, 28, 50])
    for (const sigma of [5, 10, 18]) {
      assert.ok(lorenz(rho, sigma).every((v) => Number.isFinite(v) && Math.abs(v) < 150));
    }
});
