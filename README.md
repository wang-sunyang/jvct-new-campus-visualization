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
| Gate scripts | Done — `scripts/check-changeset.sh`, `scripts/api-diff.sh`, `scripts/pr-size-check.sh` |
| CI workflow | Not in place — no file under `.github/workflows/` yet |
| Static site | Site shell present under `site/`; GitHub Pages not enabled yet |
| 3D scene source code | Not migrated |
| Build config / dependency manifest | Not established (no `package.json`) |
| Branch protection | Not enabled |

## Site

`site/index.html` is a self-contained landing page (no external assets). GitHub Pages is **not enabled**
for this repository yet, so there is no public URL at the moment. Once Pages is enabled with
`site/` as the artifact directory, the page becomes reachable at the project Pages URL.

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
scripts/check-changeset.sh           # Changeset presence check
scripts/api-diff.sh                  # Public API surface check
scripts/pr-size-check.sh             # PR size reminder (never blocks)
site/index.html                      # Self-contained static landing page (not public yet)
```

## CI and branch protection status

The gate described in the governance contract is not automated yet. Facts as of the current commit:

- the three scripts in `scripts/` exist and are executable, but **no workflow calls them**; there is no `.github/workflows/` directory in this repository;
- no `package.json`, dependency manifest or lockfile exists, so lint / typecheck / test / build do not run anywhere;
- the `changeset` CLI is **not** installed; `check-changeset.sh` implements a lightweight check with the same intent and documents its own limitation in the script header;
- branch protection is **not** enabled; nothing blocks merges today.

Running the checks locally (git required):

```bash
bash scripts/check-changeset.sh origin/main
bash scripts/api-diff.sh origin/main
bash scripts/pr-size-check.sh origin/main
```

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
| 门禁脚本 | 已落地，见 `scripts/check-changeset.sh`、`scripts/api-diff.sh`、`scripts/pr-size-check.sh` |
| CI 工作流 | 未落地（`.github/workflows/` 下无文件） |
| 静态站点 | `site/` 下有站点外壳；GitHub Pages 尚未启用 |
| 3D 场景源码 | 未迁入 |
| 构建配置 / 依赖清单 | 未建立（无 `package.json`） |
| 分支保护 | 未启用 |

### 站点

`site/index.html` 是自包含的落地页（无外部资源）。本仓库**尚未启用** GitHub Pages，因此目前没有可访问地址；启用 Pages 并以 `site/` 为产物目录后，页面才会在该项目的 Pages 地址上线。

### 技术方向

- 浏览器端原生 WebGL / three.js 渲染，第一视角漫游；
- 单页前端可视化，移动端优先；
- 步行漫游与触摸交互。

以上为项目方向，不代表当前仓库已包含对应实现。

### CI 与分支保护现状

治理契约描述的门禁尚未自动化。截至当前提交的事实：

- `scripts/` 下三个脚本存在且可执行，但**没有任何工作流调用它们**，本仓库不存在 `.github/workflows/` 目录；
- 仓库无 `package.json`、依赖清单与锁文件，lint / typecheck / test / build 在任何地方都不会运行；
- `changeset` CLI **未安装**，`check-changeset.sh` 按相同意图实现轻量检查，并在脚本头部注明自身局限；
- 分支保护**未启用**，当前没有任何机制阻断合并。

本地运行检查（需 git）：

```bash
bash scripts/check-changeset.sh origin/main
bash scripts/api-diff.sh origin/main
bash scripts/pr-size-check.sh origin/main
```

### 参与与变更

修改代码前请先读 [docs/engineering/change-policy.md](docs/engineering/change-policy.md)。该文档定义了变更分类、版本号契约、PR 拆分规则与门禁事实源；[CONTRIBUTING.md](CONTRIBUTING.md) 是简短入口。

### 免责声明

本项目为个人学习与研究性质的非官方前端可视化还原，不含荆州理工职业学院官方授权。场景名称、布局与视觉呈现仅作技术演示，可能与实际校区存在差异。
