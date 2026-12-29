import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  timeout: 45000,
  expect: { timeout: 10000 },
  workers: 2,
  use: {
    baseURL: "http://127.0.0.1:4173",
    viewport: { width: 1280, height: 820 },
    colorScheme: "dark",
    reducedMotion: "reduce",
    launchOptions: {
      executablePath: process.env.CHROMIUM_PATH,
      args: [
        "--use-gl=angle",
        "--use-angle=swiftshader",
        "--enable-unsafe-swiftshader",
        "--enable-unsafe-webgpu",
        "--enable-features=Vulkan",
        "--use-vulkan=swiftshader",
      ],
    },
  },
  webServer: {
    command: "node scripts/preview.mjs 4173",
    url: "http://127.0.0.1:4173",
    timeout: 20000,
    reuseExistingServer: false,
  },
});
