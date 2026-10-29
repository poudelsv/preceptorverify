import {
  readFileSync,
  readdirSync,
  mkdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { resolve, extname } from "node:path";
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".json": "application/json",
  ".wasm": "application/wasm",
  ".woff2": "font/woff2",
};
const assets = {};
function collect(dir, prefix = "") {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = resolve(dir, entry.name),
      url = prefix + "/" + entry.name;
    if (entry.isDirectory()) collect(path, url);
    else
      assets[url] = {
        type: types[extname(path)] || "application/octet-stream",
        data: readFileSync(path).toString("base64"),
      };
  }
}
collect("frontend/dist");
rmSync("dist", { recursive: true, force: true });
mkdirSync("dist/server", { recursive: true });
mkdirSync("dist/.openai", { recursive: true });
const source = readFileSync("worker/index.mjs", "utf8")
  .replace(
    "export async function handleRequest",
    "async function handleRequest",
  )
  .replace("/*BUILD_ASSETS*/ {}", JSON.stringify(assets))
  .replace(
    "/*BUILD_COLUMNS*/ []",
    readFileSync("frontend/src/workspace/schema.json", "utf8"),
  );
writeFileSync("dist/server/index.js", source);
writeFileSync(
  "dist/.openai/hosting.json",
  readFileSync(".openai/hosting.json"),
);
console.log(
  `Built application Worker with ${Object.keys(assets).length} embedded assets. Private files use R2; records use D1.`,
);
