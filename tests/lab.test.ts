import { slides, slideDuration } from "../src/lib/slides";
import { experiments } from "../src/lib/catalog";
import { test } from "node:test";
import assert from "node:assert/strict";
import { bend } from "../src/experiments/prism";
import { ReactionField } from "../src/experiments/coral";
import { pendulumAngle } from "../src/experiments/pendulums";
import { clipSize } from "../src/lib/recorder";
import { parsePresets, exportPresets, importPresets } from "../src/lib/presets";

test("prism rays satisfy Snell's law and reflect internally above the critical angle", () => {
  const normal = bend([0, 1], [0, -1], 1 / 1.5);
  assert.deepEqual(normal.dir, [0, 1]);
  const ray = bend([0.6, 0.8], [0, -1], 1 / 1.5);
  assert.equal(ray.reflection, false);
  assert.ok(Math.abs(ray.dir[0] - 0.4) < 1e-10);
  assert.ok(Math.abs(Math.hypot(...ray.dir) - 1) < 1e-10);
  assert.deepEqual(bend([0.8, 0.6], [0, -1], 1.5), { reflection: true, dir: [0.8, -0.6] });
});

test("reaction grid wraps at the edges and keeps both concentrations within bounds", () => {
  for (const [feed, loss] of [
    [0.018, 0.048],
    [0.037, 0.06],
    [0.068, 0.069],
  ]) {
    const grid = new ReactionField(32, 24);
    grid.advance(feed, loss);
    assert.ok(grid.a.every((v) => v === 1) && grid.b.every((v) => v === 0));
    grid.seed(0, 0, 3);
    assert.ok(grid.b.at(-1)! > 0.8);
    assert.equal(grid.b[16], 0);
    for (let i = 0; i < 300; i++) grid.advance(feed, loss);
    assert.ok(grid.a.every((v) => v >= 0 && v <= 1));
    assert.ok(grid.b.every((v) => v >= 0 && v <= 1));
  }
});

test("pendulums align every simulated minute and alternate at half a minute", () => {
  for (let i = 0; i < 32; i++) {
    assert.ok(Math.abs(pendulumAngle(i, 60, 0.6) - 0.6) < 1e-8);
    assert.ok(Math.abs(pendulumAngle(i, 30, 0.6) - (i % 2 ? -0.6 : 0.6)) < 1e-8);
  }
});

test("MP4 outputs use even dimensions within the pixel budget for both orientations", () => {
  assert.deepEqual(clipSize(1920, 1080), { width: 1280, height: 720 });
  assert.deepEqual(clipSize(1080, 1920), { width: 720, height: 1280 });
  assert.deepEqual(clipSize(389, 413), { width: 388, height: 412 });
  assert.deepEqual(clipSize(1536, 1536), { width: 960, height: 960 });
  assert.deepEqual(clipSize(1, 1), { width: 2, height: 2 });
});
test("preset loading validates scene, values and names and normalizes duplicates", () => {
  const row = { name: "  Mint ", slug: "prism-shift", values: { speed: 999, palette: 2, junk: 1 } };
  const valid = parsePresets([
    null,
    {},
    row,
    { ...row, name: "mint" },
    { ...row, slug: "unlisted" },
    { ...row, name: "123".repeat(25) },
    { ...row, name: " " },
    { ...row, values: [] },
    { ...row, name: "night", values: { speed: "1" } },
  ]);
  assert.deepEqual(valid, [
    {
      name: "Mint",
      slug: "prism-shift",
      values: { speed: 2.5, tilt: 0, dispersion: 0.17, palette: 2 },
    },
  ]);
});
test("preset backups preserve local values during a merge and reject malformed input", () => {
  const existing = parsePresets([{ name: "ลีลา", slug: "coral-bloom", values: { speed: 1 } }]);
  const incoming = parsePresets([
    { name: "ลีลา", slug: "coral-bloom", values: { speed: 2 } },
    { name: "ลีลา", slug: "wave-terrain", values: { speed: 0.3 } },
  ]);
  const merged = importPresets(exportPresets(incoming), existing);
  assert.equal(merged.added, 1);
  assert.equal(merged.skipped, 1);
  assert.deepEqual(merged.presets, [incoming[1], existing[0]]);
  assert.deepEqual(importPresets(exportPresets(existing), []).presets, existing);
  for (const text of [
    "{",
    "{}",
    "null",
    exportPresets([]),
    exportPresets(existing).replace('"version": 1', '"version": 2'),
  ])
    assert.throws(() => importPresets(text, existing));
});

test("a playlist keeps named variations distinct and follows catalog order for bookmarks", () => {
  const presets = parsePresets([
    { name: "A", slug: "wave-terrain", values: { speed: 0.1 } },
    { name: "B", slug: "wave-terrain", values: { speed: 2.5 } },
  ]);
  const list = slides({ presets, bookmarks: ["coral-bloom", "wave-terrain"] });
  assert.deepEqual(
    list.map((s) => s.name),
    ["A", "B", "Wave Terrain", "Coral Bloom"],
  );
  assert.equal(new Set(list.map((s) => s.id)).size, list.length);
  assert.deepEqual(
    slides().map((s) => s.id),
    experiments.map((s) => s.slug),
  );
  assert.equal(slideDuration(45), 45);
  assert.equal(slideDuration(-20), 20);
});
