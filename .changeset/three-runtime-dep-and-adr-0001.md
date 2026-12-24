---
"jvct-new-campus-visualization": minor
---

引入运行时依赖 `three@0.160.0`（精确锁定）与场景源码迁移的构建链路准备：新增 ADR-0001，记录"npm three + esbuild 内联单文件"的决策、卫星底图外置方案与单文件体积的 gzip 口径；新增卫星底图二进制资产 `site/assets/satellite-z18.jpg` 与本地渲染比对脚本 `scripts/render-diff.mjs`。

本片不含场景源码迁入，产物与线上表现不变：`npm run build` 仍只产出质量分档与相机数学，`site/` 页面外壳仍为零远程资源。