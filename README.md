JVCT New Campus Visualization — First-Person 3D Campus Walkthrough

> First-person 3D walkthrough and front-end visualization reconstruction of the new campus of Jingzhou Vocational College of Technology. Unofficial project.

**English** · [简体中文](#简体中文)

## Overview

This project aims at a first-person 3D walkthrough and front-end visualization reconstruction of the new campus of Jingzhou Vocational College of Technology, built with native browser WebGL / three.js rather than panorama stitching or a WebView wrapper. The goal is to present the spatial layout of the campus and a walking experience at a framerate that stays usable on mobile devices.

This is an unofficial project and is not affiliated with or endorsed by Jingzhou Vocational College of Technology.

## Status

The repository is at the **skeleton stage**: only project description, engineering governance files, CI skeleton and the static site shell are present. The 3D scene source code has **not** been migrated into this repository yet. Do not read this repository as a finished product.

| Item | Status |
| --- | --- |
| Project description (this file) | Done |
| Change governance contract | Done — [docs/engineering/change-policy.md](docs/engineering/change-policy.md) |
| PR template | Done — [.github/pull_request_template.md](.github/pull_request_template.md) |
| Code review prompt | Done — [docs/code-review-prompt.md](docs/code-review-prompt.md) |
| Contribution guide | Done — [CONTRIBUTING.md](CONTRIBUTING.md) |
| CI gate skeleton | Done — [.github/workflows/change-policy.yml](.github/workflows/change-policy.yml) (steps that need a toolchain are skipped, not faked) |
| Static site / GitHub Pages | Site shell only, the 3D demo is not hosted yet |
| 3D scene source code | Not migrated |
| Build config / dependency manifest | Not established (no `package.json`) |
| Branch protection | Enabled without required status checks (see below) |

## Live site

GitHub Pages: https://wang-sunyang.github.io/jvct-new-campus-visualization/

The site currently serves a project landing page. The 3D walkthrough itself is not published there yet.

## Tech direction

- Native browser WebGL / three.js rendering with a first-person camera;
- Single-page front-end visualization, mobile first;
- Walking mode and touch interaction.

These are project directions, not shipped features.

## Repository layout

```text
README.md                            # Project description (English first, Chinese below)
CONTRIBUTING.md                      # How to contribute, entry point to the governance contract
docs/engineering/change-policy.md    # Change governance contract
docs/code-review-prompt.md           # Full-project code review prompt
.github/pull_request_template.md     # PR template
.github/workflows/change-policy.yml  # Change policy gate (skeleton)
.github/workflows/pages.yml          # GitHub Pages deployment
scripts/check-changeset.sh           # Changeset presence check
scripts/api-diff.sh                  # Public API surface check
scripts/pr-size-check.sh             # PR size reminder (never blocks)
site/index.html                      # Static landing page published to Pages
```

## CI and branch protection status

The gate described in the governance contract is not fully implemented. Facts as of the current commit:

- `change-policy.yml` runs only what the repository can actually execute: the three scripts above, plus toolchain steps that are **skipped with an explicit log line** when `package.json` is absent;
- no `package.json`, no dependency manifest, no lockfile exists yet, therefore lint/typecheck/test/build do **not** run;
- the `changeset` CLI is **not** installed; `scripts/check-changeset.sh` implements a lightweight check with the same intent and documents its own limitation;
- branch protection is enabled (no force push, no branch deletion) but **without required status checks**, so CI does not block merges yet.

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

仓库处于**骨架阶段**：仅落地项目说明、工程治理文件、CI 骨架与静态站点外壳，3D 场景源码**尚未**迁入。请勿按已完成产品理解本仓库。

| 内容 | 状态 |
| --- | --- |
| 项目说明（本文件） | 已落地 |
| 变更治理契约 | 已落地，见 [docs/engineering/change-policy.md](docs/engineering/change-policy.md) |
| PR 模板 | 已落地，见 [.github/pull_request_template.md](.github/pull_request_template.md) |
| Code Review Prompt | 已落地，见 [docs/code-review-prompt.md](docs/code-review-prompt.md) |
| 贡献指南 | 已落地，见 [CONTRIBUTING.md](CONTRIBUTING.md) |
| CI 门禁骨架 | 已落地，见 [.github/workflows/change-policy.yml](.github/workflows/change-policy.yml)（需要工具链的步骤显式跳过，不伪造结果） |
| 静态站点 / GitHub Pages | 仅有站点外壳，3D 演示尚未托管 |
| 3D 场景源码 | 未迁入 |
| 构建配置 / 依赖清单 | 未建立（无 `package.json`） |
| 分支保护 | 已启用，但不要求状态检查（见下） |

### 访问地址

GitHub Pages：https://wang-sunyang.github.io/jvct-new-campus-visualization/

当前只提供项目落地页，3D 漫游本身尚未发布到该地址。

### 技术方向

- 浏览器端原生 WebGL / three.js 渲染，第一视角漫游；
- 单页前端可视化，移动端优先；
- 步行漫游与触摸交互。

以上为项目方向，不代表当前仓库已包含对应实现。

### CI 与分支保护现状

治理契约描述的门禁尚未完全实现。截至当前提交的事实：

- `change-policy.yml` 只运行仓库当前真正能执行的检查：上述三个脚本，以及在缺少 `package.json` 时**显式记录跳过后跳过**的工具链步骤；
- 仓库尚无 `package.json`、依赖清单与锁文件，因此 lint/typecheck/test/build **不会运行**；
- `changeset` CLI **未安装**，`scripts/check-changeset.sh` 按相同意图实现了轻量检查，并在脚本内注明自身局限；
- 分支保护已启用（禁止强推、禁止删除分支），但**未设置必需状态检查**，CI 目前不阻断合并。

### 参与与变更

修改代码前请先读 [docs/engineering/change-policy.md](docs/engineering/change-policy.md)。该文档定义了变更分类、版本号契约、PR 拆分规则与门禁事实源；[CONTRIBUTING.md](CONTRIBUTING.md) 是简短入口。

### 免责声明

本项目为个人学习与研究性质的非官方前端可视化还原，不含荆州理工职业学院官方授权。场景名称、布局与视觉呈现仅作技术演示，可能与实际校区存在差异。
