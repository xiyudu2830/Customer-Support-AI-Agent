import { build } from "esbuild";
import { readdir, readFile, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
const assets = {};
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".json": "application/json",
};
async function scan(dir) {
  for (const item of await readdir(dir, { withFileTypes: true })) {
    const file = path.join(dir, item.name);
    if (item.isDirectory()) await scan(file);
    else
      assets[
        "/" + path.relative("dist/client", file).split(path.sep).join("/")
      ] = {
        body: await readFile(file, "utf8"),
        type: types[path.extname(file)] || "text/plain",
      };
  }
}
await scan("dist/client");
await build({
  entryPoints: ["src/server/worker.ts"],
  outfile: "dist/server/index.js",
  bundle: true,
  format: "esm",
  platform: "browser",
  target: "es2022",
  minify: true,
  define: { __ASSETS__: JSON.stringify(assets) },
});
await mkdir("dist/.openai", { recursive: true });
await writeFile(
  "dist/.openai/hosting.json",
  await readFile(".openai/hosting.json"),
);
console.log(`Worker built with ${Object.keys(assets).length} embedded assets.`);
