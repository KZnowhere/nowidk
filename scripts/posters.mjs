// Generate local thumbnails with the same deterministic scene functions as the app.
import { build } from "esbuild";
import { chromium } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";

const bundle = await build({
  stdin: {
    contents: `
      import { experiments, defaults } from "./src/lib/catalog";
      import { scenes } from "./src/experiments/scenes";
      import { neutralPointer } from "./src/experiments/types";
      window.paint = () => experiments.map(item=>{
        const canvas=document.createElement("canvas");
        const ctx=canvas.getContext("2d");
        const width=canvas.width=896, height=canvas.height=560;
        scenes[item.slug]()(ctx,{width,height,time:0,dt:0,settings:defaults(item),pointer:neutralPointer(),color:item.palette[0]});
        return [item.slug,canvas.toDataURL("image/webp",0.91).split(",")[1]];
      })
    `,
    resolveDir: process.cwd(),
    loader: "ts",
  },
  bundle: true,
  write: false,
  platform: "browser",
});
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
try {
  const page = await browser.newPage();
  await page.addScriptTag({ content: bundle.outputFiles[0].text });

  for (const size of [64, 192, 512]) {
    const icon = await page.evaluate((size) => {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = size;
      const ctx = canvas.getContext("2d");
      ctx.scale(size, size);
      ctx.fillStyle = "#090a0c";
      ctx.fillRect(0, 0, 1, 1);
      ctx.translate(0.5, 0.5);
      ctx.fillStyle = "#c1fa63";
      for (let i = 0; i < 6; i++) {
        ctx.fillRect(-0.055, -0.36, 0.11, 0.72);
        ctx.rotate(Math.PI / 6);
      }
      return canvas.toDataURL().split(",")[1];
    }, size);
    await writeFile(
      size === 64 ? "src/app/icon.png" : "public/brand-" + size + ".png",
      Buffer.from(icon, "base64"),
    );
  }
  const images = await page.evaluate(() => window.paint());
  await mkdir("public/posters", { recursive: true });
  for (const [slug, data] of images)
    await writeFile("public/posters/" + slug + ".webp", Buffer.from(data, "base64"));
} finally {
  await browser.close();
}
