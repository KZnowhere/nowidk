// Cache a single consistent static export. Do not replace a running build mid-session.
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { readFile, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

const out = new URL("../out/", import.meta.url);
const files = (await readdir(out, { recursive: true, withFileTypes: true }))
  .filter((f) => f.isFile() && !f.name.endsWith(".map") && f.name !== "sw.js")
  .map((f) => join(f.parentPath, f.name))
  .sort();
const root = fileURLToPath(out);
const assets = [];
const hash = createHash("sha256");
for (const file of files) {
  const path =
    "/" +
    file
      .slice(root.length)
      .replaceAll("\\", "/")
      .replace(/index\.html$/, "");
  assets.push(path);
  hash.update(path).update(await readFile(file));
}
const worker = await readFile(new URL("./worker.js", import.meta.url), "utf8");
const version = hash.update(worker).digest("hex").slice(0, 16);
await writeFile(
  new URL("sw.js", out),
  "const version=" + JSON.stringify(version) + ", assets=" + JSON.stringify(assets) + ";\n" + worker,
);
console.log("Prepared " + assets.length + " files for offline use.");
