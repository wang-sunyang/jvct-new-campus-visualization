// Build step for the visualization bundle.
//
// What it does today:
//   1. bundles src/index.ts into dist/ (ESM + minified ESM) with esbuild;
//   2. copies site/ into dist/site/ so a deploy artefact is self-contained;
//   3. fails the build if the bundle is empty, if the static page is missing, or if the
//      static page starts pulling remote assets (the shell must stay self-contained).
//
// It does not yet emit a runnable 3D scene: the scene source has not been migrated into this
// repository. The bundle only carries the quality/camera math the migration will consume.

import { build } from "esbuild";
import { cp, mkdir, readFile, stat } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");

function fail(message) {
  process.stderr.write(`[build] FAIL ${message}\n`);
  process.exit(1);
}

function info(message) {
  process.stdout.write(`[build] ${message}\n`);
}

await mkdir(dist, { recursive: true });

const common = {
  entryPoints: [join(root, "src/index.ts")],
  bundle: true,
  format: "esm",
  target: ["es2022"],
  platform: "browser",
  legalComments: "none",
  logLevel: "warning",
};

// 1. readable bundle
await build({ ...common, outfile: join(dist, "jvct-quality.js") });

// 2. minified bundle, used as a size-regression signal for CI logs
await build({ ...common, minify: true, outfile: join(dist, "jvct-quality.min.js") });

for (const file of ["jvct-quality.js", "jvct-quality.min.js"]) {
  const path = join(dist, file);
  const info2 = await stat(path);
  if (info2.size === 0) fail(`${file} is empty`);
  info(`${file} ${info2.size} bytes`);
}

// 3. static shell
const siteDir = join(root, "site");
const siteIndex = join(siteDir, "index.html");
const html = await readFile(siteIndex, "utf8");
if (html.trim().length === 0) fail("site/index.html is empty");

// Only resource references count: plain <a href> navigation links to GitHub are fine.
const remoteAssetPatterns = [
  /<(?:script|img|iframe|video|audio|source|embed|object)[^>]*\ssrc\s*=\s*["']https?:\/\//i,
  /<link[^>]*\shref\s*=\s*["']https?:\/\//i,
  /url\(\s*["']?https?:\/\//i,
];
for (const pattern of remoteAssetPatterns) {
  const match = pattern.exec(html);
  if (match) fail(`site/index.html pulls a remote asset: ${match[0].slice(0, 120)}`);
}
info("site/index.html is self-contained (no remote script/style/image/iframe)");

await cp(siteDir, join(dist, "site"), { recursive: true });
info("dist/site copied from site/");

// 4. contract check: the exported surface must stay the documented one
const bundle = await readFile(join(dist, "jvct-quality.js"), "utf8");
for (const symbol of ["computeBudget", "detectDeviceTier", "shadowRadius", "isTap"]) {
  if (!bundle.includes(symbol)) fail(`bundle is missing exported symbol: ${symbol}`);
}
info("bundle exports the documented API surface");

info("done");
