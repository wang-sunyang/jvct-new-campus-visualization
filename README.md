JVCT New Campus Visualization — First-Person 3D Campus Walkthrough

> First-person 3D walkthrough and front-end visualization reconstruction of the new campus of Jingzhou Vocational College of Technology. Unofficial project.

**English** · [简体中文](#简体中文)

**Live site:** <https://wang-sunyang.github.io/jvct-new-campus-visualization/>  
**Development preview (v14, work in progress):** <https://wang-sunyang.github.io/jvct-new-campus-visualization/dev/>

## Overview

This project aims at a first-person 3D walkthrough and front-end visualization reconstruction of the new campus of Jingzhou Vocational College of Technology, built with native browser WebGL / three.js rather than panorama stitching or a WebView wrapper. The goal is to present the spatial layout of the campus and a walking experience at a framerate that stays usable on mobile devices.

This is an unofficial project and is not affiliated with or endorsed by Jingzhou Vocational College of Technology.

## Status

The repository is at the **governance-and-toolchain stage**: project description, engineering governance files, a CI gate that really runs lint / typecheck / test / build, and a Pages site are in place. The 3D scene itself is **still under construction**: the current build (v14) is a single self-contained HTML file published only as a development preview under `site/dev/`. Treat it as work in progress, not as a finished product.

| Item | Status |
| --- | --- |
| Project description (this file) | Done |
| Change governance contract | Done — [docs/engineering/change-policy.md](docs/engineering/change-policy.md) |
| PR template | Done — [.github/pull_request_template.md](.github/pull_request_template.md) |
| Code review prompt | Done — [docs/code-review-prompt.md](docs/code-review-prompt.md) |
| Contribution guide | Done — [CONTRIBUTING.md](CONTRIBUTING.md) |
| Gate scripts | Done — `scripts/check-changeset.sh`, `scripts/api-diff.sh`, `scripts/pr-size-check.sh` |
| CI workflow | In place — [.github/workflows/change-policy.yml](.github/workflows/change-policy.yml) runs lint, typecheck, test, build and the three gate scripts on every pull request and on every push to `main` |
| Static site | Shell under `site/`, published to GitHub Pages by [.github/workflows/pages.yml](.github/workflows/pages.yml) — <https://wang-sunyang.github.io/jvct-new-campus-visualization/> |
| 3D scene source code | In progress — v14 single-file build published as a development preview at <https://wang-sunyang.github.io/jvct-new-campus-visualization/dev/> (`site/dev/index.html`) |
| Build config / dependency manifest | Done — `package.json` (lint / typecheck / test / build), `tsconfig.json`, `eslint.config.js`, `scripts/build.mjs` |
| Branch protection | Enabled on `main` — requires the `change policy gate` check and an up-to-date branch |

## Site

`site/index.html` is a self-contained landing page (no external assets). GitHub Pages is enabled with
`build_type: workflow`, and `.github/workflows/pages.yml` publishes `site/` on every push to `main`:
**<https://wang-sunyang.github.io/jvct-new-campus-visualization/>**. The landing page is a static shell and states only what the repository actually contains.

The 3D scene is published separately as a **development preview** (work in progress, no stability promise):
**<https://wang-sunyang.github.io/jvct-new-campus-visualization/dev/>** (`site/dev/index.html`, a single self-contained HTML file built from the v13/v14 line — TAA temporal anti-aliasing plus a densified facade geometry layer). The preview path is overwritten whenever a new development build is pushed, so expect it to change without notice.

## Tech direction

- Native browser WebGL / three.js rendering with a first-person camera;
- Single-page front-end visualization, mobile first;
- Walking mode and touch interaction.

These are project directions, not shipped features.

## Repository layout

```text
package.json                         # Scripts: lint / typecheck / test / build / verify
package-lock.json                    # Locked dependency tree (npm ci in CI)
tsconfig.json                        # Strict TypeScript config for src/
tsconfig.test.json                   # Emits the test build into .build/
eslint.config.js                     # ESLint flat config (src/**/*.ts)
src/index.ts                         # Public module entry
src/quality.ts                       # Device tier detection + render budget math
src/camera.ts                        # Camera / gesture math shared by walk and orbit modes
src/quality.test.ts                  # Unit tests for the budget math
src/camera.test.ts                   # Unit tests for the camera math
scripts/build.mjs                    # esbuild bundle + static-shell self-containment check
README.md                            # Project description (English first, Chinese below)
CONTRIBUTING.md                      # How to contribute, entry point to the governance contract
docs/engineering/change-policy.md    # Change governance contract
docs/code-review-prompt.md           # Full-project code review prompt
.github/pull_request_template.md     # PR template
scripts/check-changeset.sh           # Changeset presence check
scripts/api-diff.sh                  # Public API surface check
.github/workflows/change-policy.yml  # Gate workflow: runs the scripts below on pull requests
.github/workflows/pages.yml          # Pages deployment workflow (artifact: site/)
scripts/pr-size-check.sh             # PR size reminder (never blocks)
site/index.html                      # Self-contained static landing page (published via Pages)
site/dev/index.html                  # Development preview build of the 3D scene (work in progress)
```

## CI and branch protection status

Facts as of the current commit:

- `.github/workflows/change-policy.yml` runs on `pull_request`, on every push to `main` and on manual dispatch; its single job is named `change policy gate`;
- lint, typecheck, test and build **actually run** in that job (`npm ci` → `npm run lint` → `npm run typecheck` → `npm test` → `npm run build`), followed by the three gate scripts. Nothing is skipped and no step is allowed to pass silently;
- the `changeset` CLI is **not** installed; `check-changeset.sh` implements a lightweight check with the same intent and documents its own limitation in the script header;
- `main` is protected: the `change policy gate` check must pass, the branch must be up to date, force pushes and branch deletion are blocked, and administrators may bypass (`enforce_admins: false`).

Running the checks locally (Node 22+; git only for the three shell scripts):

```bash
npm run verify                    # lint + typecheck + test + build
bash scripts/check-changeset.sh origin/main
bash scripts/api-diff.sh origin/main
bash scripts/pr-size-check.sh origin/main
```

`npm test` runs the Node test runner over `.build/*.test.js`; the tests cover the device-tier detection, the render budget resolution and the camera/gesture math that the 3D client will reuse.

## Contributing

Read [docs/engineering/change-policy.md](docs/engineering/change-policy.md) before changing code. It defines change classification, version contract, PR splitting rules and the single source of truth for merge gates. [CONTRIBUTING.md](CONTRIBUTING.md) is the short entry point.

## Disclaimer

Personal study and research project. Scene names, layout and visuals are technical demonstration only and may differ from the real campus.

---

## 简体中文

> 荆州理工职业学院新校区第一视角 3D 漫游与前端可视化还原（非官方）

### 简介

本项目面向荆州理工职业学院新校区的第一视角 3D 漫游与前端可视化还原，方向为浏览器端原生 WebGL / three.js 实现（非全景截图拼接、非 WebView 套壳），目标是在移动端可用的帧率下呈现校园空间关系与步行漫游体验。

本仓库为非官方项目，与荆州理工职业学院官方无关。

### 当前状态

仓库处于**治理与工具链阶段**：项目说明、工程治理文件、真实执行 lint / typecheck / test / build 的 CI 门禁、Pages 站点均已落地。3D 场景本身**仍在开发中**：当前构建（v14）是一个自包含单文件 HTML，只作为开发预览发布在 `site/dev/` 下。请按开发中状态理解，不要当作完成品。

| 内容 | 状态 |
| --- | --- |
| 项目说明（本文件） | 已落地 |
| 变更治理契约 | 已落地，见 [docs/engineering/change-policy.md](docs/engineering/change-policy.md) |
| PR 模板 | 已落地，见 [.github/pull_request_template.md](.github/pull_request_template.md) |
| Code Review Prompt | 已落地，见 [docs/code-review-prompt.md](docs/code-review-prompt.md) |
| 贡献指南 | 已落地，见 [CONTRIBUTING.md](CONTRIBUTING.md) |
| 门禁脚本 | 已落地，见 `scripts/check-changeset.sh`、`scripts/api-diff.sh`、`scripts/pr-size-check.sh` |
| CI 工作流 | 已落地，见 [.github/workflows/change-policy.yml](.github/workflows/change-policy.yml)，在 PR 与推送到 `main` 时运行 lint / typecheck / test / build 与三个门禁脚本 |
| 静态站点 | `site/` 下有站点外壳，由 [.github/workflows/pages.yml](.github/workflows/pages.yml) 发布到 GitHub Pages |
| 3D 场景源码 | 开发中：v14 单文件构建已作为开发预览发布，地址 <https://wang-sunyang.github.io/jvct-new-campus-visualization/dev/>（`site/dev/index.html`） |
| 构建配置 / 依赖清单 | 已落地：`package.json`（lint / typecheck / test / build）、`tsconfig.json`、`eslint.config.js`、`scripts/build.mjs` |
| 分支保护 | `main` 已启用，要求 `change policy gate` 检查通过且分支为最新 |

### 站点

`site/index.html` 是自包含的落地页（无外部资源）。GitHub Pages 已以 `build_type: workflow` 启用，`.github/workflows/pages.yml` 在每次推送到 `main` 时发布 `site/`：**<https://wang-sunyang.github.io/jvct-new-campus-visualization/>**。落地页只陈述仓库真实包含的内容。

3D 场景单独以**开发预览**形式发布（开发中，不承诺稳定）：**<https://wang-sunyang.github.io/jvct-new-campus-visualization/dev/>**（`site/dev/index.html`，由 v13/v14 线构建出的自包含单文件 HTML，含 TAA 时序抗锯齿与立面几何加密层）。开发预览路径会随每次推送覆盖，请预期其内容随时变化。

### 技术方向

- 浏览器端原生 WebGL / three.js 渲染，第一视角漫游；
- 单页前端可视化，移动端优先；
- 步行漫游与触摸交互。

以上为项目方向，不代表当前仓库已包含对应实现。

### CI 与分支保护现状

治理契约描述的门禁部分自动化。截至当前提交的事实：

- `.github/workflows/change-policy.yml` 在 `pull_request`、推送到 `main` 与手动触发时运行，唯一 job 名为 `change policy gate`；
- lint / typecheck / test / build **真实执行**（`npm ci` → `npm run lint` → `npm run typecheck` → `npm test` → `npm run build`），随后运行三个门禁脚本；没有任何步骤被静默跳过；
- `changeset` CLI **未安装**，`check-changeset.sh` 按相同意图实现轻量检查，并在脚本头部注明自身局限；
- `main` 已启用分支保护：要求 `change policy gate` 通过、要求分支为最新、禁止强推与删除分支，管理员可绕过（`enforce_admins: false`）。

本地运行检查（需 git）：

```bash
npm run verify                    # lint + typecheck + test + build
bash scripts/check-changeset.sh origin/main
bash scripts/api-diff.sh origin/main
bash scripts/pr-size-check.sh origin/main
```

### 参与与变更

修改代码前请先读 [docs/engineering/change-policy.md](docs/engineering/change-policy.md)。该文档定义了变更分类、版本号契约、PR 拆分规则与门禁事实源；[CONTRIBUTING.md](CONTRIBUTING.md) 是简短入口。

### 免责声明

本项目为个人学习与研究性质的非官方前端可视化还原，不含荆州理工职业学院官方授权。场景名称、布局与视觉呈现仅作技术演示，可能与实际校区存在差异。
