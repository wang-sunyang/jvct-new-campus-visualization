import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

// Render-diff helper for the single-file 3D scene.
//
// Usage:
//   node scripts/render-diff.mjs <baseline.html> <candidate.html> [--out <dir>] [--wait <ms>] [--time <iso>]
//
// It loads both files in the same headless Chromium, waits until the scene reports ready
// (`window.__v5`), screenshots the 1440x900 viewport, and then compares the two screenshots
// pixel by pixel inside the browser (no extra Node image dependency).
//
// Playwright is NOT a declared dependency on purpose: this check is a manual/CI-optional
// local verification step (see ADR-0001 "后续动作"), not a merge gate. Install it ad hoc:
//   npm i --no-save playwright && npx playwright install chromium
//
// Exit codes: 0 = equivalent, 1 = differences above the tolerance, 2 = environment problem.

const args = process.argv.slice(2);
if (args.length < 2) {
  process.stderr.write("usage: node scripts/render-diff.mjs <baseline.html> <candidate.html> [--out <dir>] [--wait <ms>]\n");
  process.exit(2);
}

function flag(name, fallback) {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
}

const baseline = resolve(args[0]);
const candidate = resolve(args[1]);
const outDir = resolve(flag("--out", "render-diff"));
const settleMs = Number(flag("--wait", "6000"));
// 场景初始时刻默认跟随系统时钟，两次加载相差数秒就会让太阳位置/强度与阴影偏移，
// 造成与代码无关的像素差异；对比时统一冻结浏览器时钟（--time 可覆盖 ISO 时刻）。
const fixedTime = flag("--time", "2026-06-21T15:00:00+08:00");
// Tolerance: identical renders of the same scene jitter slightly (AA, dithering, GPU paths).
// 本机 swiftshader 软光栅下"同一文件自比"实测噪声地板已约 1.3%（基线自比 visibleRatio≈0.0128），
// 因此上限取 3%（约 2.3 倍噪声地板）；超过即视为真实画面差异。
const MAX_DIFF_RATIO = 0.03; // 3% of pixels
const MAX_CHANNEL_DELTA = 24; // per-channel difference counted as "visible"

await mkdir(outDir, { recursive: true });

let browser;
try {
  browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM || undefined,
    args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-unsafe-swiftshader"],
  });
} catch (error) {
  process.stderr.write(`[render-diff] cannot launch chromium: ${error.message}\n`);
  process.stderr.write("[render-diff] install with: npm i --no-save playwright && npx playwright install chromium\n");
  process.exit(2);
}

const shots = {};

for (const [key, file] of [["baseline", baseline], ["candidate", candidate]]) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  if (fixedTime) {
    const fixedMs = Date.parse(fixedTime);
    if (Number.isFinite(fixedMs)) {
      await context.addInitScript((ms) => {
        const RealDate = Date;
        class FrozenDate extends RealDate {
          constructor(...args) {
            if (args.length === 0) super(ms);
            else super(...args);
          }
          static now() {
            return ms;
          }
        }
        window.Date = FrozenDate;
      }, fixedMs);
    }
  }
  const page = await context.newPage();
  const pageErrors = [];
  const consoleErrors = [];
  page.on("pageerror", (error) => pageErrors.push(String(error).slice(0, 200)));
  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text().slice(0, 200));
  });

  await page.goto(pathToFileURL(file).href);
  await page.waitForFunction(() => Boolean(window.__v5), null, { timeout: 30_000 }).catch(() => {});
  await page.waitForTimeout(settleMs);


  const probe = await page.evaluate(() => {
    const canvas = document.querySelector("canvas");
    return {
      ready: Boolean(window.__v5),
      threeRevision: window.__THREE__ || null,
      canvases: document.querySelectorAll("canvas").length,
      canvasSize: canvas ? [canvas.width, canvas.height] : null,
      faces: window.__v5 && typeof window.__v5.faceCount === "function" ? window.__v5.faceCount() : null,
    };
  });

  const buffer = await page.screenshot();
  await writeFile(resolve(outDir, `${key}.png`), buffer);
  shots[key] = buffer.toString("base64");
  process.stdout.write(`[render-diff] ${key}: ${JSON.stringify({ ...probe, pageErrors, consoleErrors })}\n`);
  await context.close();
}

// pixel comparison happens inside the browser so that no image decoder is needed in Node
const context = await browser.newContext();
const page = await context.newPage();
await page.goto("about:blank");
const diff = await page.evaluate(
  async ({ a, b, delta }) => {
    const load = async (base64) => {
      const response = await fetch(`data:image/png;base64,${base64}`);
      return createImageBitmap(await response.blob());
    };
    const [ia, ib] = await Promise.all([load(a), load(b)]);
    const width = Math.min(ia.width, ib.width);
    const height = Math.min(ia.height, ib.height);
    const read = async (image) => {
      const canvas = new OffscreenCanvas(width, height);
      const ctx = canvas.getContext("2d");
      ctx.drawImage(image, 0, 0);
      return ctx.getImageData(0, 0, width, height).data;
    };
    const [da, db] = await Promise.all([read(ia), read(ib)]);
    let visible = 0;
    let sumDelta = 0;
    const total = width * height;
    for (let i = 0; i < da.length; i += 4) {
      const dr = Math.abs(da[i] - db[i]);
      const dg = Math.abs(da[i + 1] - db[i + 1]);
      const dbl = Math.abs(da[i + 2] - db[i + 2]);
      sumDelta += (dr + dg + dbl) / 3;
      if (dr > delta || dg > delta || dbl > delta) visible += 1;
    }
    return {
      width,
      height,
      sizeMismatch: ia.width !== ib.width || ia.height !== ib.height,
      visibleRatio: visible / total,
      meanChannelDelta: sumDelta / total,
    };
  },
  { a: shots.baseline, b: shots.candidate, delta: MAX_CHANNEL_DELTA }
);

await context.close();
await browser.close();

const report = {
  baseline,
  candidate,
  viewport: [1440, 900],
  settleMs,
  fixedTime,
  tolerance: { maxDiffRatio: MAX_DIFF_RATIO, maxChannelDelta: MAX_CHANNEL_DELTA },
  ...diff,
  verdict: diff.sizeMismatch ? "FAIL" : diff.visibleRatio <= MAX_DIFF_RATIO ? "PASS" : "FAIL",
};
await writeFile(resolve(outDir, "report.json"), `${JSON.stringify(report, null, 2)}\n`);
process.stdout.write(`[render-diff] ${JSON.stringify(report)}\n`);

if (report.verdict !== "PASS") process.exit(1);