import { test, expect, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { experiments } from "../src/lib/catalog";

const errors = new WeakMap<Page, string[]>();
test.beforeEach(async ({ page }) => {
  const problems: string[] = [];
  errors.set(page, problems);
  page.on("pageerror", (error) => problems.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(message.text());
  });
});
test.afterEach(async ({ page }) => {
  expect(errors.get(page)).toEqual([]);
});

async function disableGPU(page: Page) {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "gpu", { value: undefined });
    const original = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
      value: function (type: string, ...args: unknown[]) {
        return type.startsWith("webgl") ? null : Reflect.apply(original, this, [type, ...args]);
      },
    });
  });
}
async function layout(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
}
async function downloadPNG(page: Page, slug: string) {
  const pending = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download PNG" }).click();
  const download = await pending;
  expect(download.suggestedFilename()).toBe("nowidk-" + slug + ".png");
  const bytes = await readFile(await download.path());
  expect(bytes.toString("hex", 0, 8)).toBe("89504e470d0a1a0a");
  expect(bytes.length).toBeGreaterThan(5500);
  // Decode the downloaded image, including WebGPU's transient swap-chain texture.
  const colors = await page.evaluate(async (data) => {
    const image = new Image();
    image.src = "data:image/png;base64," + data;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 80;
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(image, 0, 0, 80, 80);
    return new Set(new Uint32Array(ctx.getImageData(0, 0, 80, 80).data.buffer)).size;
  }, bytes.toString("base64"));
  expect(colors).toBeGreaterThan(40);
}

test("browse, search, bookmark, empty states and language survive reload", async ({ page }) => {
  await disableGPU(page);
  await page.goto("/");
  await expect(page.locator(".stage.is-ready")).toBeVisible();
  await expect(page.getByRole("button", { name: "Play", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Next experiment" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Gravity Well");
  await page.getByRole("button", { name: "Previous experiment" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Orbital Flux");
  await page.getByRole("button", { name: "Mathematics" }).click();
  await expect(page.locator("article")).toHaveCount(2);
  const search = page.getByRole("searchbox");
  await search.fill("missing");
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(page.locator("article")).toHaveCount(experiments.length);
  await search.fill("wave");
  await expect(page.locator("article")).toHaveCount(1);
  await page.getByRole("button", { name: "Save Wave Terrain" }).click();
  await page.getByRole("button", { name: "List view" }).click();
  await page.getByRole("link", { name: /^Saved/ }).click();
  await expect(page).toHaveURL(/\/saved\/$/);
  await page.reload();
  await expect(page.locator(".list article")).toHaveCount(1);
  await page.getByRole("button", { name: "Remove from saved Wave Terrain" }).click();
  await expect(page.getByText("Nothing saved yet")).toBeVisible();
  await page.getByRole("button", { name: "About" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Language" }).click();
  await page.getByRole("button", { name: "ภาษาไทย" }).click();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "th");
  await expect(page.getByText("ยังไม่มีรายการที่บันทึกไว้")).toBeVisible();
});

test("local values and shared controls round trip, reset and keyboard focus work", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/lab/wave-terrain/");
  await page.locator("summary").click();
  await expect(page.locator("details p")).toContainText("sine and cosine");
  await page.locator("summary").click();
  const speed = page.getByRole("slider", { name: "Speed" });
  await speed.press("End");
  await page.getByRole("button", { name: "Palette 2" }).click();
  await page.reload();
  await expect(speed).toHaveValue("2.5");
  await page.getByRole("button", { name: "Copy link" }).click();
  await expect(page.getByText("Link copied with current settings")).toBeVisible();
  const url = await page.evaluate(() => navigator.clipboard.readText());
  await page.getByRole("button", { name: "Reset all" }).click();
  await expect(speed).toHaveValue("1");
  await page.goto(url);
  await expect(speed).toHaveValue("2.5");
  await expect(page.getByRole("button", { name: "Palette 2" })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Randomize" }).click();
  await expect(page).toHaveURL(/wave-terrain\/$/);
  await page.getByRole("button", { name: "Focus mode" }).click();
  await expect(page.locator("aside")).toBeHidden();
  await page.keyboard.press("Escape");
  await expect(page.locator("aside")).toBeVisible();
  await page.locator(".stage").focus();
  await page.keyboard.press("Space");
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
  await page.getByRole("button", { name: "Restart scene" }).click();
  await page.getByRole("link", { name: /Next experiment/ }).click();
  await expect(page).toHaveURL(/liquid-chrome/);
});

test.describe("Touch", () => {
  test.use({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true });
  for (const item of experiments) {
    test("touch and Canvas fallback · " + item.title, async ({ page }) => {
      await disableGPU(page);
      await page.goto("/lab/" + item.slug + "/");
      const stage = page.locator(".stage.is-ready");
      await expect(stage).toHaveAttribute("data-renderer", "2d");
      await layout(page);
      const sample = () =>
        stage.locator("canvas").evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL("image/png"));
      const before = await sample();
      await stage.tap({ position: { x: 140, y: 135 } });
      await stage.focus();
      await page.keyboard.press("ArrowRight");
      await expect.poll(async () => (await sample()) !== before).toBe(true);
      await page.getByRole("button", { name: "Palette 2" }).click();
      await page.getByRole("slider").last().press("End");
      await layout(page);
      await page.getByRole("button", { name: "Reset all" }).click();
      await expect(stage).toBeVisible();
      await downloadPNG(page, item.slug);
    });
  }
});

test("real WebGL and WebGPU render and export", async ({ page }) => {
  test.setTimeout(90000);
  for (const [slug, renderer] of [
    ["orbital-flux", "webgl"],
    ["liquid-chrome", "webgpu"],
  ]) {
    await page.goto("/lab/" + slug + "/");
    const stage = page.locator(".stage.is-ready");
    await expect(stage).toHaveAttribute("data-renderer", renderer, { timeout: 20000 });
    await page.mouse.move(380, 260);
    await page.mouse.down();
    await page.mouse.move(590, 400, { steps: 4 });
    await page.mouse.up();
    await page.getByRole("button", { name: "Palette 2" }).click();
    await downloadPNG(page, slug);
  }
});

test("cold offline route after first successful precache", async ({ page, context }) => {
  await disableGPU(page);
  await page.goto("/");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page.goto("/lab/spiral-garden/?v=1&seeds=900");
  await expect(page.locator(".stage.is-ready")).toBeVisible();
  await expect(page.getByRole("slider", { name: "Seeds" })).toHaveValue("900");
  await page.reload();
  await page.getByRole("link", { name: "Explore", exact: true }).click();
  await expect(page.locator("article")).toHaveCount(experiments.length);
  await page.getByRole("button", { name: "Surprise me" }).click();
  await expect(page).toHaveURL(/\/lab\//);
  await expect(page.locator(".stage.is-ready")).toBeVisible();
});

test("blocked storage, no clipboard and small screens keep working", async ({ page }) => {
  await disableGPU(page);
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get: () => {
        throw new Error("blocked");
      },
    });
    Object.defineProperty(navigator, "clipboard", { value: undefined });
  });
  await page.setViewportSize({ width: 320, height: 650 });
  await page.goto("/");
  await expect(page.locator(".stage.is-ready")).toBeVisible();
  await layout(page);
  await page.locator(".hero .save").click();
  await expect(page.locator(".hero .save")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText(/Browser storage is unavailable/)).toBeVisible();
  await page.getByRole("button", { name: "Dismiss" }).click();
  await page.getByRole("link", { name: "Open experiment" }).click();
  await expect(page).toHaveURL(/\/lab\/orbital-flux\/$/);
  await expect(page.locator(".stage.is-ready")).toBeVisible();
  await layout(page);
  await page.getByRole("button", { name: "Copy link" }).click();
  await expect(page.getByRole("textbox")).toHaveValue(/orbital-flux.*v=1/);
  await page.keyboard.press("Escape");
  await page.setViewportSize({ width: 812, height: 375 });
  await layout(page);
});

test("GPU adapter rejection recovers to a usable canvas", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "gpu", { value: { requestAdapter: async () => null } });
  });
  await page.goto("/lab/liquid-chrome/");
  await expect(page.locator(".stage.is-ready")).toHaveAttribute("data-renderer", "2d");
  await page.getByRole("slider", { name: "Distortion" }).press("Home");
  await expect(page.getByRole("slider", { name: "Distortion" })).toHaveValue("0");
});

test("playing advances a scene and pause freezes it", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/lab/star-tunnel/");
  const scene = page.locator(".stage.is-ready canvas");
  const sample = () => scene.evaluate((el: HTMLCanvasElement) => el.toDataURL("image/png"));
  const first = await sample();
  await expect.poll(async () => (await sample()) !== first).toBe(true);
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  const tick = () =>
    page.evaluate(
      () =>
        new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        ),
    );
  await tick();
  const stopped = await sample();
  await tick();
  expect((await sample()) === stopped).toBe(true);
});
