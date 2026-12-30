import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";

test("named presets survive reload, apply, export, delete and safely import on mobile", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 760 });
  await page.goto("/lab/prism-shift/");
  const speed = page.getByRole("slider", { name: "Speed" });
  await speed.press("End");
  await page.getByRole("button", { name: "Palette 3" }).click();
  const menu = page.getByRole("button", { name: "Presets", exact: true });
  const dialog = page.getByRole("dialog");
  await menu.click();
  const input = dialog.getByRole("textbox");
  await input.fill("  สายรุ้ง  ");
  await input.press("Enter");
  await expect(dialog.getByRole("button", { name: "Apply สายรุ้ง" })).toBeVisible();
  await input.fill("สายรุ้ง");
  await expect(dialog.getByRole("button", { name: "Save", exact: true })).toBeDisabled();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Reset all" }).click();
  await page.reload();
  await expect(speed).toHaveValue("1");
  await menu.click();
  await dialog.getByRole("button", { name: "Apply สายรุ้ง" }).click();
  await expect(speed).toHaveValue("2.5");
  await expect(page.getByRole("button", { name: "Palette 3" })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Reset all" }).click();
  await page.goto("/saved/");
  const preset = page.getByRole("link", { name: /สายรุ้ง/ });
  await expect(preset).toBeVisible();
  await expect(page.getByText("Nothing saved yet")).toHaveCount(0);
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export", exact: true }).click();
  const file = await download;
  const content = await readFile(await file.path());
  expect(file.suggestedFilename()).toBe("nowidk-presets.json");
  expect(JSON.parse(content.toString()).presets[0].values.speed).toBe(2.5);
  await preset.click();
  await expect(speed).toHaveValue("2.5");
  await menu.click();
  await dialog.getByRole("button", { name: "Delete สายรุ้ง" }).click();
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await dialog.getByRole("button", { name: "Delete สายรุ้ง" }).click();
  await dialog.getByRole("button", { name: "Delete", exact: true }).click();
  await page.keyboard.press("Escape");
  await page.goto("/saved/");
  await expect(preset).toHaveCount(0);
  const upload = page.locator('input[type="file"]');
  await upload.setInputFiles({
    name: "bad.json",
    mimeType: "application/json",
    buffer: Buffer.from("{"),
  });
  await expect(page.getByText(/Choose a NowIDK/)).toBeVisible();
  const bundle = { name: file.suggestedFilename(), mimeType: "application/json", buffer: content };
  await upload.setInputFiles(bundle);
  await expect(preset).toHaveCount(1);
  await upload.setInputFiles(bundle);
  await expect(page.getByText(/Skipped 1/)).toBeVisible();
  await page.reload();
  await expect(preset).toHaveCount(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
});

test("recording unavailable leaves PNG export and keyboard controls intact", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "MediaRecorder", { value: undefined });
  });
  await page.goto("/lab/pendulum-choir/");
  await page.getByRole("button", { name: "Focus mode" }).click();
  await page.getByRole("button", { name: "Record MP4" }).click();
  await expect(page.getByRole("dialog")).toContainText("can’t record MP4");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Exit focus mode" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Download PNG" })).toBeEnabled();
});
for (const [slug, renderer] of [
  ["prism-shift", "2d"],
  ["orbital-flux", "webgl"],
  ["liquid-chrome", "webgpu"],
]) {
  test("MP4 preview and download include the rendered pixels · " + renderer, async ({ page }) => {
    test.setTimeout(90000);
    await page.setViewportSize({ width: 880, height: 600 });
    await page.goto("/lab/" + slug + "/");
    const stage = page.locator(".stage.is-ready");
    await expect(stage).toHaveAttribute("data-renderer", renderer, { timeout: 30000 });
    const size = await stage
      .locator("canvas")
      .evaluate((c: HTMLCanvasElement) => [c.width & ~1, c.height & ~1]);
    const supported = await page.evaluate(
      () =>
        typeof MediaRecorder !== "undefined" &&
        !!HTMLCanvasElement.prototype.captureStream &&
        MediaRecorder.isTypeSupported("video/mp4"),
    );
    test.skip(!supported, "Browser has no MP4 recorder");
    await page.getByRole("button", { name: "Record MP4" }).click();
    await expect(page.locator(".recording")).toContainText(/0:0[1-9]/);
    if (renderer === "2d") await page.setViewportSize({ width: 350, height: 770 });
    await page.getByRole("button", { name: "Palette 2" }).click();
    await expect(page.locator(".recording")).toContainText(/0:0[2-9]/);
    await page.getByRole("button", { name: "Stop recording" }).click();
    const video = page.locator("dialog video");
    await expect(video).toBeVisible();
    const preview = await video.evaluate(async (v: HTMLVideoElement) => {
      // Wait for the decoder to present a frame before sampling pixels.
      const frame = new Promise<void>((resolve) => v.requestVideoFrameCallback(() => resolve()));
      await v.play();
      await frame;
      const target = document.createElement("canvas");
      target.width = target.height = 80;
      const ctx = target.getContext("2d")!;
      ctx.drawImage(v, 0, 0, 80, 80);
      const colors = new Set(new Uint32Array(ctx.getImageData(0, 0, 80, 80).data.buffer)).size;
      return { colors, width: v.videoWidth, height: v.videoHeight };
    });
    expect(preview.colors).toBeGreaterThan(40);
    expect([preview.width, preview.height]).toEqual(size);
    const pending = page.waitForEvent("download");
    await page.getByRole("link", { name: "Download MP4" }).click();
    const file = await pending;
    expect(file.suggestedFilename()).toBe("nowidk-" + slug + ".mp4");
    const data = await readFile(await file.path());
    expect(data.toString("ascii", 4, 8)).toBe("ftyp");
    expect(data.includes("mdat")).toBe(true);
    expect(data.includes("moov")).toBe(true);
    await page.keyboard.press("Escape");
    await expect(video).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Record MP4" })).toBeEnabled();
  });
}

test("slideshow follows saved looks, supports keyboard navigation and opens a lab offline", async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 320, height: 680 });
  await page.addInitScript(() => {
    localStorage.setItem(
      "nowidk:1:presets",
      JSON.stringify([
        { name: "Neon", slug: "prism-shift", values: { speed: 1.7, tilt: 21, palette: 2 } },
      ]),
    );
    localStorage.setItem("nowidk:1:saved", JSON.stringify(["coral-bloom"]));
  });
  await page.goto("/saved/");
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page.getByRole("link", { name: "Slideshow" }).click();
  const title = page.getByRole("heading", { level: 1 });
  await expect(title).toHaveText("Neon");
  await expect(page.getByRole("button", { name: "Play", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Previous slide" }).click();
  await expect(title).toHaveText("Coral Bloom");
  await page.keyboard.press("ArrowRight");
  await expect(title).toHaveText("Neon");
  await page.getByRole("button", { name: "Hide controls" }).click();
  await expect(title).toBeHidden();
  await page.keyboard.press("Escape");
  await expect(title).toBeVisible();
  await page.getByRole("button", { name: "Playlist", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.locator(".playlist-items button")).toHaveCount(2);
  await dialog.getByRole("combobox").selectOption("45");
  await dialog.getByRole("button", { name: "All experiments" }).click();
  await expect(dialog.locator(".playlist-items button")).toHaveCount(12);
  await dialog.getByRole("button", { name: /Saved/ }).click();
  await dialog.getByRole("button", { name: /Neon/ }).click();
  await expect(page.locator(".stage.is-ready")).toBeVisible();
  await page.locator(".stage").focus();
  await page.keyboard.press("ArrowRight");
  await expect(title).toHaveText("Neon");
  await page.reload();
  await page.getByRole("button", { name: "Playlist", exact: true }).click();
  await expect(dialog.getByRole("combobox")).toHaveValue("45");
  await page.keyboard.press("Escape");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  await page.getByRole("link", { name: "Open experiment" }).click();
  await expect(page.getByRole("slider", { name: "Speed" })).toHaveValue("1.7");
  await expect(page.getByRole("slider", { name: /Tilt/ })).toHaveValue("21");
});

test("automatic slides suspend in the background, while paused and in the playlist", async ({
  page,
}) => {
  test.setTimeout(65000);
  await page.setViewportSize({ width: 750, height: 560 });
  await page.addInitScript(() => {
    localStorage.setItem("nowidk:1:slide-duration", "10");
    localStorage.setItem("nowidk:1:saved", JSON.stringify(["prism-shift", "pendulum-choir"]));
  });
  await page.goto("/show/?from=saved");
  await expect(page.locator(".stage.is-ready")).toBeVisible();
  const progress = () =>
    page.locator(".slide-progress div").evaluate((e: HTMLElement) => e.style.transform);
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await expect.poll(progress).not.toBe("");
  async function frozen() {
    const current = await progress();
    await page.waitForTimeout(350);
    expect(await progress()).toEqual(current);
  }
  await page.getByRole("button", { name: "Playlist", exact: true }).click();
  await frozen();
  await page.keyboard.press("Escape");
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", { value: true, configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await frozen();
  await page.evaluate(() => {
    Reflect.deleteProperty(document, "hidden");
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  await frozen();
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Pendulum Choir", {
    timeout: 17000,
  });
  await expect(page.locator(".stage.is-ready")).toHaveCount(1);
});

test("a hidden tab stops the recording and leaving the room releases its video track", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.captureStream;
    if (!original) return;
    HTMLCanvasElement.prototype.captureStream = function (rate) {
      const stream = original.call(this, rate);
      stream.getTracks().forEach((track) => {
        const stop = track.stop.bind(track);
        track.stop = () => {
          stop();
          document.documentElement.dataset.capture = track.readyState;
        };
        document.documentElement.dataset.capture = track.readyState;
      });
      return stream;
    };
  });
  await page.setViewportSize({ width: 780, height: 550 });
  await page.goto("/lab/pendulum-choir/");
  const supported = await page.evaluate(
    () =>
      typeof MediaRecorder !== "undefined" &&
      !!HTMLCanvasElement.prototype.captureStream &&
      MediaRecorder.isTypeSupported("video/mp4"),
  );
  test.skip(!supported, "Browser has no MP4 recorder");
  const record = page.getByRole("button", { name: "Record MP4" });
  await record.click();
  await expect(page.locator(".recording")).toContainText(/0:0[1-9]/);
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", { value: true, configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
    Reflect.deleteProperty(document, "hidden");
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(page.getByRole("link", { name: "Download MP4" })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-capture", "ended");
  await page.keyboard.press("Escape");
  await record.click();
  await expect(page.locator("html")).toHaveAttribute("data-capture", "live");
  await page.getByRole("link", { name: /Next experiment/ }).click();
  await expect(page.locator("html")).toHaveAttribute("data-capture", "ended");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
