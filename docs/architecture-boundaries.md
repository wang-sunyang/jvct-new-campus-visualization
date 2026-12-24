# 架构边界清单

> 本文件描述当前真实存在的模块与依赖方向。新增模块或改变依赖方向前必须先写 ADR（见 [docs/adr/_template.md](adr/_template.md)）。
> 门禁与变更分类以 [docs/engineering/change-policy.md](engineering/change-policy.md) 为唯一事实源。

## 模块/服务
| 模块 | 职责 | 允许依赖 | 禁止依赖 | 对外接口 | 负责人 |
|---|---|---|---|---|---|
| `src/quality.ts` | 设备分档、质量等级解析、渲染预算计算 | 无（纯函数模块，不 import 其他业务模块） | DOM、window、网络、`src/camera.ts` | `detectDeviceTier`、`parseTierOverride`、`resolveQualityLevel`、`computeBudget`、`QUALITY_LEVEL_COUNT`、`FLAGSHIP_TABLE`、`TIER_BUDGET_MULTIPLIER` | 维护者 |
| `src/camera.ts` | 相机与指针交互数学：俯仰钳制、偏航归一等、点击判定、方位角 | 无（纯函数模块） | DOM、window、网络、`src/quality.ts` | `clampPitch`、`normalizeYaw`、`shadowRadius`、`isTap`、`pointerTravel`、`bearingDegrees`、`PITCH_LIMIT`、`WALK_SHADOW_RADIUS`、`ORBIT_RADIUS_*`、`TAP_MAX_*` | 维护者 |
| `src/index.ts` | 唯一公开导出接缝（公开契约） | `src/quality.ts`、`src/camera.ts` | 任何具体渲染实现细节、`site/` | 重导出上述两个模块的公开符号与类型 | 维护者 |
| `site/index.html` | 自包含静态页面外壳（样式与页面结构） | 无外部资源 | 任何 `http(s)://` 的 script/style/image/iframe/字体/`url()` | 无（被构建复制） | 维护者 |
| `site/dev/index.html` | 开发预览构建产物（单文件内联包） | 由 `scripts/build-scene.mjs`（`npm run build:scene`）生成；重建一致性由 `scripts/check-generated.sh` 在 CI 校验 | 手工编辑、手工合并 | 无（由构建产出） | 维护者 |
| `scripts/build.mjs` | 构建与契约检查：打包、复制外壳、校验导出符号与自包含性 | esbuild、node:fs/promises、node:path | 业务逻辑、网络请求 | `npm run build`（失败即非零退出） | 维护者 |
| `scripts/build-scene.mjs` | 3D 场景单文件打包：`src/scene/main.ts` → 内联进 `site/dev/index.template.html`，写回 `site/dev/index.html` 与 `dist/site/dev/`，并卡双 Gzip 体积阈值 | esbuild、three、node:fs/promises、node:path | 业务逻辑、网络请求 | `npm run build:scene`（失败或超阈值即非零退出） | 维护者 |
| `scripts/check-generated.sh` | 生成物一致性门禁：以 `scripts/build-scene.mjs` 重建并与已提交的 `site/dev/index.html` 逐字节比对 | bash、node、esbuild、three | 业务逻辑、网络请求 | 退出码 0 一致 / 1 严格模式不一致 / 2 无法重建；CI 以 `CHECK_GENERATED_STRICT=1` 调用 | 维护者 |
| `src/*.test.ts` | 单元测试（`node --test` 执行编译产物 `.build/*.test.js`） | 被测模块 | 构建脚本、网络 | `npm test` | 维护者 |
| `.github/workflows/` | CI 门禁与 Pages 部署 | GitHub Actions、`npm ci` | 业务逻辑 | required check `change policy gate` | 维护者 |

## 关键约束
- 数据所有权：本项目无持久化存储与数据库，唯一"数据"是源码、静态资源与构建产物；构建产物（`dist/`、`site/dev/index.html`）不作为事实源，随时可由源码重建。
- 同步/异步边界：无跨服务调用。浏览器端与部署端之间只有静态文件分发，不存在运行时协议。
- 事务边界：不适用（无写入语义）。
- 安全边界：页面外壳必须保持自包含，禁止引入任何远程脚本、样式、图片、iframe 与 `url(http...)` 引用；这一条由 `scripts/build.mjs` 强制检查并阻断构建。
- 部署边界：静态托管于 GitHub Pages，`main` 为正式通道，开发预览走 `site/dev/`；部署不涉及服务端配置。

## 不允许的变更
- 不允许绕过 `src/index.ts` 接缝，从 `site/` 直接 import 内部实现细节；
- 不允许 `src/quality.ts` 与 `src/camera.ts` 互相依赖（两者必须保持可独立测试）；
- 不允许在纯函数模块中引入 DOM、`window`、定时器或网络访问；
- 不允许手工修改 `site/dev/index.html`、`dist/**` 等生成物；`site/dev/index.html` 与源码的重建一致性由 `scripts/check-generated.sh` 在 `change policy gate` 中以严格模式校验，不一致即阻断合并；
- 不允许在页面外壳中加入远程资源；
- 不允许在无 ADR 的情况下引入新的运行时第三方依赖（当前运行时依赖为零）；
- 不允许在功能 PR 内修改构建契约检查（`scripts/build.mjs` 的符号清单与自包含规则）以让检查通过；
- 不允许在无 ADR 的情况下变更公开导出面。

## 变更影响评估
| 变更位置 | 需要评估 | 是否必须 ADR |
|---|---|---|
| `src/index.ts` 导出面 | 是否破坏性、移动端内嵌调用方影响 | 是 |
| `src/quality.ts` 分档/预算 | 各档设备表现、掉帧风险 | 是（若改变分档语义） |
| `src/camera.ts` 交互常量 | 触摸与鼠标行为一致性 | 否（需测试证据） |
| `site/index.html` | 自包含约束、可访问性、移动端视口 | 否（需构建通过 + 手工验收） |
| `scripts/build.mjs` | 构建契约、CI 门禁一致性 | 是（若放宽或收紧契约） |
| `scripts/build-scene.mjs` | 单文件产物结构、双 Gzip 体积阈值、`site/dev/index.html` 形态 | 是（若放宽或收紧阈值、改变产物形态） |
| `scripts/check-generated.sh` | 生成物一致性门禁是否仍真实阻断 | 是 |
| `.github/workflows/` | 门禁是否仍真实阻断、是否与 change-policy 一致 | 是 |
