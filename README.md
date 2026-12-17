JVCT New Campus Visualization —— 新校区第一视角漫游可视化项目

> 荆州理工职业学院新校区第一视角 3D 漫游与前端可视化还原（非官方）

## 简介

本项目面向荆州理工职业学院新校区的第一视角 3D 漫游与前端可视化还原，方向为浏览器端原生 WebGL / three.js 实现（非全景截图拼接、非 WebView 套壳），目标是在移动端可用的帧率下呈现校园空间关系与步行漫游体验。

本仓库为非官方项目，与荆州理工职业学院官方无关。

## 当前状态

仓库当前处于**骨架阶段**：仅落地项目说明与工程治理文件，3D 场景源码、构建配置与 CI 尚未迁入。请勿按已完成产品理解本仓库。

| 内容 | 状态 |
| --- | --- |
| 项目说明（本文件） | 已落地 |
| 变更治理契约 | 已落地，见 [docs/engineering/change-policy.md](docs/engineering/change-policy.md) |
| PR 模板 | 已落地，见 [.github/pull_request_template.md](.github/pull_request_template.md) |
| Code Review Prompt | 已落地，见 [docs/code-review-prompt.md](docs/code-review-prompt.md) |
| 3D 场景源码 | 未迁入 |
| 构建配置 / 依赖清单 | 未建立 |
| CI 门禁 / 分支保护 | 未建立（治理契约中的门禁为当前目标态） |

## 技术方向

- 浏览器端原生 WebGL / three.js 渲染，第一视角漫游；
- 单页前端可视化，移动端优先；
- 步行漫游与触摸交互。

以上为项目方向，不代表当前仓库已包含对应实现。

## 目录结构（当前）

```text
README.md                            # 项目说明
docs/engineering/change-policy.md    # 变更治理契约
docs/code-review-prompt.md           # 全项目 Code Review Prompt
.github/pull_request_template.md     # PR 模板
```

## 参与与变更

修改代码前请先读 [docs/engineering/change-policy.md](docs/engineering/change-policy.md)。该文档定义了变更分类、版本号契约、PR 拆分规则与门禁事实源；本仓库尚未建立 CI 与分支保护，文档中的门禁条目目前为目标态，尚未生效。

## 免责声明

本项目为个人学习与研究性质的非官方前端可视化还原，不含荆州理工职业学院官方授权。场景名称、布局与视觉呈现仅作技术演示，可能与实际校区存在差异。
