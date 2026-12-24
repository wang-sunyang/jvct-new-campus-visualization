// 场景构建：把 src/scene/** 的多文件源码打成单个自包含 HTML。
// 输出形态与线上一致（单文件、无外部 import / CDN），源码与产物分离。
// 卫星底图以 dataurl 形式在构建期注入，仓库中只保留 site/assets/satellite-z18.jpg。
import { build } from "esbuild";
import { readFile, writeFile, mkdir, stat } from "node:fs/promises";
import { gzipSync } from "node:zlib";
import path from "node:path";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const templatePath = path.join(root, "site/dev/index.template.html");
const outDir = path.join(root, "dist");
const outHtml = path.join(outDir, "jvct-campus.html");
const outJs = path.join(outDir, "scene.bundle.js");
// site/dev/index.html 是仓库内的开发版演示页，只能由构建产生（ADR-0001 约束），
// 因此构建同时把产物写回该路径，避免"改产物不改源码"的临时修补。
const outDev = path.join(root, "site/dev/index.html");

// 单文件体积阈值（ADR-0001）：按 gzip 后体积计。
// 实测构成（v18 基线迁移版）：代码 gzip ≈ 210 KB，内联卫星底图 dataurl 再贡献 gzip ≈ 145 KB，合计 ≈ 355 KB。
// 底图体积属既定交付形态（真单文件、构建期注入），与代码膨胀分开考核，避免底图把代码回归淹没。
const GZIP_LIMIT_TOTAL = 400 * 1024;
const GZIP_LIMIT_CODE = 240 * 1024;

async function main() {
  const tpl = await readFile(templatePath, "utf8");
  if (!tpl.includes("<!-- SCENE_BUNDLE -->")) {
    throw new Error("site/dev/index.template.html 缺少 <!-- SCENE_BUNDLE --> 占位符");
  }

  const result = await build({
    entryPoints: [path.join(root, "src/scene/main.ts")],
    bundle: true,
    format: "iife",
    target: ["es2020"],
    minify: true,
    legalComments: "none",
    loader: { ".jpg": "dataurl" },
    write: false,
    logLevel: "warning",
  });

  const js = result.outputFiles[0].text;
  await mkdir(outDir, { recursive: true });
  await writeFile(outJs, js);

  const html = tpl.replace("<!-- SCENE_BUNDLE -->", () => `<script>${js}</script>`);
  await writeFile(outHtml, html);
  await writeFile(outDev, html);

  const htmlBytes = (await stat(outHtml)).size;
  const gz = gzipSync(Buffer.from(html, "utf8")).length;
  const kb = (n) => (n / 1024).toFixed(1) + " KB";
  // 把内联 dataurl 换成短占位符后重新 gzip，得到"纯代码"体积，用于单独卡代码膨胀。
  const codeOnly = html.replace(/data:image\/[a-z]+;base64,[A-Za-z0-9+/=]+/g, "DATAURL");
  const gzCode = gzipSync(Buffer.from(codeOnly, "utf8")).length;
  console.log(`scene bundle  ${kb(Buffer.byteLength(js))}`);
  console.log(`single file   ${kb(htmlBytes)} (gzip ${kb(gz)})`);
  console.log(`体积构成      代码 gzip ${kb(gzCode)} + 内联底图 gzip ${kb(gz - gzCode)}`);
  const over = [];
  if (gz > GZIP_LIMIT_TOTAL) over.push(`总体积 gzip ${kb(gz)} > ${kb(GZIP_LIMIT_TOTAL)}`);
  if (gzCode > GZIP_LIMIT_CODE) over.push(`代码体积 gzip ${kb(gzCode)} > ${kb(GZIP_LIMIT_CODE)}`);
  if (over.length) {
    console.error(`体积超出阈值：${over.join("；")}（ADR-0001）`);
    process.exitCode = 1;
  } else {
    console.log(`体积阈值     gzip ${kb(gz)} <= ${kb(GZIP_LIMIT_TOTAL)}，代码 ${kb(gzCode)} <= ${kb(GZIP_LIMIT_CODE)} 通过`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});