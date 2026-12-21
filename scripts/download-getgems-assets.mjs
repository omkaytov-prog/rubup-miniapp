// Downloads every remote image referenced in the getgems data file into
// public/sites/getgems/img and writes an url -> local path map next to it.
// Usage: node scripts/download-getgems-assets.mjs
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile, access } from "node:fs/promises";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const dataFile = path.join(root, "src/components/sites/getgems/home-data.json");
const mapFile = path.join(root, "src/components/sites/getgems/asset-map.json");
const outDir = path.join(root, "public/sites/getgems/img");

const extByType = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif", "image/avif": "avif", "image/svg+xml": "svg" };

function collectUrls(value, out) {
  if (typeof value === "string" && /^https:\/\//.test(value)) out.add(value);
  else if (Array.isArray(value)) value.forEach((v) => collectUrls(v, out));
  else if (value && typeof value === "object") Object.values(value).forEach((v) => collectUrls(v, out));
}

const exists = (p) => access(p).then(() => true, () => false);

const data = JSON.parse(await readFile(dataFile, "utf8"));
const urls = new Set();
collectUrls(data, urls);
await mkdir(outDir, { recursive: true });
const map = (await exists(mapFile)) ? JSON.parse(await readFile(mapFile, "utf8")) : {};

let ok = 0;
let failed = 0;
const queue = [...urls].filter((u) => !map[u]);
async function worker() {
  while (queue.length) {
    const url = queue.shift();
    const id = createHash("sha1").update(url).digest("hex").slice(0, 16);
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(30000) });
      const type = (res.headers.get("content-type") || "").split(";")[0];
      if (!res.ok || !extByType[type]) throw new Error(`${res.status} ${type}`);
      const file = `${id}.${extByType[type]}`;
      await writeFile(path.join(outDir, file), Buffer.from(await res.arrayBuffer()));
      map[url] = `/sites/getgems/img/${file}`;
      ok++;
    } catch (e) {
      failed++;
      console.error("FAIL", url.slice(0, 90), e.message);
    }
  }
}
await Promise.all(Array.from({ length: 8 }, worker));
await writeFile(mapFile, JSON.stringify(map, null, 2) + "\n");
console.log(`downloaded ${ok}, failed ${failed}, total mapped ${Object.keys(map).length}/${urls.size}`);
