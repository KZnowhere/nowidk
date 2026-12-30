# NowIDK

A local-first playground by NowhereDEV. Explore twelve interactive experiments in English and Thai, save your own presets and turn them into a live slideshow.

| Orbital Flux | Gravity Well | Wave Terrain |
| --- | --- | --- |
| ![A twisted ribbon of colored particles](public/posters/orbital-flux.webp) | ![Bright dust orbiting a dark center](public/posters/gravity-well.webp) | ![Overlapping sine waves on a grid](public/posters/wave-terrain.webp) |
| **Prism Shift** | **Coral Bloom** | **Pendulum Choir** |
| ![Light splitting at the face of a prism](public/posters/prism-shift.webp) | ![Pink reaction-diffusion patterns](public/posters/coral-bloom.webp) | ![A line of swinging pendulums](public/posters/pendulum-choir.webp) |

## เริ่มเล่น

เลือก **Open experiment** หรือแตะการ์ดที่สนใจ ลองลากบนภาพแล้วปรับค่าขณะดูผลลัพธ์ เปิด **How it works** เพื่อดูหลักการและค่าที่น่าลอง สลับภาษาได้ที่เมนู **EN** ด้านบน

- กดบุ๊กมาร์กเพื่อเก็บงานใน **Saved** เบราว์เซอร์จะจำค่าที่ปรับแยกตามการทดลอง
- กด **Presets** เพื่อตั้งชื่อและบันทึกค่าตัวเลื่อนกับชุดสีได้หลายแบบในแต่ละห้อง ย้ายชุดค่าไปอีกเครื่องได้ที่ **Saved → Export** แล้วกด **Import** ที่เครื่องปลายทาง ชื่อที่ซ้ำในห้องเดียวกันจะถูกข้าม
- เลือก **Slideshow** จากหน้าสำรวจเพื่อฉายทุกห้อง หรือเปิดจากหน้า **Saved** เพื่อฉายเฉพาะรายการที่เก็บไว้ เปลี่ยนห้องและเวลาได้จาก **Playlist**
- กดปุ่มกล้องวิดีโอใต้ภาพเพื่อเริ่มอัด กดปุ่มหยุดเพื่อดูตัวอย่างและดาวน์โหลด MP4 คลิปไม่มีเสียงและยาวได้ถึง 30 วินาทีในเบราว์เซอร์ที่รองรับ หากภาพหยุดอยู่ให้กดเล่นหรือลากบนภาพระหว่างอัด
- **Copy link** ส่งต่อค่าตัวเลื่อนและชุดสี ต้องการเก็บภาพที่วาดหรือภาพ ณ ตอนนั้น ให้ใช้ **Download PNG**
- เมื่อเปิดใช้งานผ่าน HTTPS หรือ localhost ครั้งแรก ให้รอจนเบราว์เซอร์เก็บไฟล์ครบ จึงจะเปิดการทดลองแบบออฟไลน์ได้

## Run locally

Use Node.js 22.12 or newer and npm. On Windows PowerShell you can substitute `npm.cmd` for `npm`.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). The app needs no API keys, account or database.

```sh
npm run build
npm start
```

The production preview runs at [127.0.0.1:4173](http://127.0.0.1:4173). To host it, serve the contents of `out/` from the root of a static HTTPS origin, with directory indexes enabled. Keep the Next.js route payloads, including the `.txt` files. Run the npm build script so its postbuild step can generate the versioned service worker.

## Experiments

| Name | Try this | Renderer |
| --- | --- | --- |
| Gravity Well | Move the center and adjust the orbital trails | Canvas 2D |
| Wave Terrain | Send two ripples across the grid | Canvas 2D |
| Liquid Chrome | Drag across a highlight with distortion at zero | WebGPU with WGSL or Canvas 2D |
| Orbital Flux | Turn the ribbon while switching between positive and negative twist | Three.js + React Three Fiber with WebGL 2 or Canvas 2D |
| Strange Attractor | Change rho and trace the Lorenz system from another angle | Canvas 2D |
| Mirror Ink | Pause the canvas and draw a new radial motif | Canvas 2D |
| Star Tunnel | Steer the vanishing point and change the star count | Canvas 2D |
| Spiral Garden | Compare 135° and 137.51° | Canvas 2D |
| Flow Lines | Set curl to zero and create a vortex by dragging | Canvas 2D |
| Prism Shift | Drag the beam and change the prism tilt to compare refraction and internal reflection | Canvas 2D |
| Coral Bloom | Seed a Gray–Scott reaction-diffusion field and change the feed and removal rates | Canvas 2D |
| Pendulum Choir | Scrub through time to find a moment when the oscillators line up | Canvas 2D |

These are visual experiments. Gravity Well uses projected circular paths and Liquid Chrome uses a procedural reflection pattern. Neither models a complete physical system.

Use a mouse or touch, or focus the canvas and use the arrow keys. In a lab, Space toggles playback, F toggles focus mode and Escape exits focus mode. Restart resets the drawing and camera. Reset all also restores the control values. Reduced-motion preferences start playback paused.

## Slideshow

Open `/show/` to play the catalog or `/show/?from=saved` to start with local presets and bookmarks. An empty saved list falls back to the catalog. The playlist lets you jump to a scene or choose 10, 20, 45 or 90 seconds per slide. The clock pauses in the background, while browsing the playlist and during paused playback. A single saved entry stays on screen.

Use Space to toggle playback, H to hide or show controls and Escape to restore them. Left and right move between slides when the canvas does not have keyboard focus. Choose **Open experiment** to edit the displayed settings.

## Recording

The camera button captures only the lab canvas through `captureStream` and `MediaRecorder`. Clips are silent. No camera, microphone, screen permissions or server uploads are involved. A paused canvas stays paused so you can record drawing by hand.

Recording ends when you stop it, switch tabs or reach 30 seconds. Preview and download the MP4 before closing the dialog. Leaving a lab during recording discards the temporary clip. The capture keeps its original aspect ratio with a 1,280-pixel long-edge limit and a 720p pixel budget. It targets up to 24 frames per second. The device and browser determine encoding speed and codec support. When MP4 recording is unavailable, PNG export remains available.

## Storage and offline behavior

- Bookmarks, named presets, language, gallery layout, slideshow interval and per-lab controls use versioned `nowidk:1:` keys in localStorage. A blocked write switches that value to memory and displays a warning. Clearing site data removes stored preferences.
- Use **Saved → Export** for a portable `nowidk-presets.json` file. Import accepts up to 2 MB, validates known experiments and clamps settings to their allowed ranges. Existing names in the same lab take priority. Backups contain named presets only. Names stay out of shared URLs.
- Links include a schema version, numeric controls and palette index. Values are validated against the catalog. Shared settings take precedence on open and stay separate from local settings until edited. A link does not contain strokes, camera angles or an animation frame.
- Production precaches the static export after a successful service worker installation. Offline availability depends on browser support and storage retention. The next worker takes over after the previous version's tabs close. Assets and fonts are bundled locally.
- PNGs contain the rendered canvas at its current resolution. The software renderers trade some detail for performance on devices without the preferred GPU backend.

## Add an experiment

1. Add a unique slug, category, title, bilingual copy, controls and three colors in [catalog.ts](src/lib/catalog.ts). Include a positive `speed` control. Use `featured` in the same file to choose the homepage rotation.
2. Implement a `SceneFactory` in [src/experiments](src/experiments) and register the factory in [scenes.ts](src/experiments/scenes.ts). A factory is called once per canvas. Keep mutable state in that closure. The shared stage manages timing, high-DPI sizing, pointer capture, visibility, playback, cleanup and PNG output.
3. Read `frame.pointer.x` and `y` in the range −1 to 1, with positive y pointing upward. The stage supplies speed-adjusted seconds in `time` and `dt`. A paused frame can be redrawn with zero `dt` to show control changes. Keep browser APIs inside the factory or drawing function.
4. Add a bilingual note in [notes.ts](src/lib/notes.ts). The registry drives the gallery, saved view, slideshow, static lab routes and touch tests. For an optional GPU path, mount the alternative renderer in [Stage.tsx](src/components/Stage.tsx), provide the live canvas for capture and keep the software scene as a fallback.
5. Install Chromium and run `npm run posters` to refresh the local WebP artwork and app icons. Commit those assets with the source.

## Check changes

```sh
npm run lint
npm run format:check
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

Playwright starts a local production preview on port 4173. Stop any manual preview before running the suite. Set `CHROMIUM_PATH` to use an existing compatible Chromium executable for tests or artwork generation. GPU tests use SwiftShader with WebGL 2 and WebGPU. Recording tests require an MP4-capable Chromium build and skip those cases when unavailable. The suite checks the unsupported-browser path separately. Physical mobile devices and other browsers still need separate compatibility checks.
