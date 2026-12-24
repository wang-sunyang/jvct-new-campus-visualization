# 技术债台账

> 登记来源：事故复盘、Code Review、架构评审、测试缺口、监控缺口。
> 每条债务必须有编号、影响、等级、责任人与计划处理时间；只记不排期的条目视为无效登记。
> 与治理契约相关的债务变更需在 PR 中引用本文件编号。

| 编号 | 债务描述 | 来源 | 影响 | 等级 | 责任人 | 计划处理时间 | 状态 |
|---|---|---|---|---|---|---|---|
| TD-1 | 3D 场景源码已迁入 `src/scene/**`（11 个模块），由 `scripts/build-scene.mjs` 经 esbuild 打成单文件产物，`site/dev/index.html` 由构建写回；`scripts/render-diff.mjs` 提供与 v18 基线的画面等价证据（面数 59,217 一致、场景快照逐节点一致、可见差异 1.88%） | 架构 | 曾导致"第一人称 3D 校园走查"与仓库产物不一致；现已可读源码、可复现构建 | P1 | 维护者 | 迁移片（2026-12-24） | 已关闭（2026-12-24，迁移片 PR） |
| TD-2 | 未接入代码覆盖率工具；测试策略中的覆盖基线只能写"暂无数值基线" | 测试 | 新增代码是否有测试只能靠人工审查，缺少机器证据 | P2 | 维护者 | 下一迭代 | 待处理 |
| TD-3 | `changeset` CLI 未安装、`config.json` 不存在；`.changeset/` 目录与约定说明已于 2026-12-24 由 PR #5 建立（仅 `README.md`），自此手写 front-matter 条目这条路线可用，走 CLI 的路线仍不可用。`scripts/check-changeset.sh` 只扫描 `.changeset/*.md` 并排除 `config.json`、`README.md`，脚本也无法校验 `no-changeset-approved` 标签由谁添加 | 架构/流程 | `no-changeset` 的维护者确认仍是人工检查，存在自批风险 | P1 | 维护者 | 依赖清单稳定后接入 CLI | 部分收敛（2026-12-24，目录已建，缺 CLI 与 config.json） |
| TD-4 | 无端到端测试；已引入 `scripts/render-diff.mjs`（Playwright + Chromium，可选依赖，本地手动执行）覆盖首帧渲染等价性；交互响应仍靠手工走查，脚本未接入 CI | 测试 | 渲染回归已可机器比对，交互与移动端行为仍可能被改坏 | P2 | 维护者 | 下一迭代评估纳入 CI | 部分收敛（2026-12-24） |
| TD-5 | `scripts/api-diff.sh` 只能覆盖公开导出符号的存在性/签名差异，无法覆盖行为、配置与渲染表现类 breaking | 流程 | 存在"符号没变但行为坏了"的漏检风险，需要人工审查兜底 | P2 | 维护者 | 持续 | 已登记 |
| TD-6 | 无访问量/错误采集端点，事故发现依赖人工（用户反馈或自查） | 监控 | 平均发现时间不可控；发布后观察只能靠手工样本 | P2 | 维护者 | 有托管统计方案后 | 待处理 |
| TD-7 | 单文件产物体积回归信号已建立：`scripts/build-scene.mjs` 卡"总 gzip ≤ 400KB 且代码 gzip（去掉内联底图后）≤ 240KB"双阈值，并打印代码与底图分解；迁移片实测 354.7KB / 209.9KB。原始字节不设阈值 | 架构 | 体积回归由构建阻断，且能区分"代码膨胀"与"资产变大" | P3 | 维护者 | 迁移片（2026-12-24） | 已关闭（2026-12-24，迁移片 PR） |
| TD-8 | `scripts/pr-size-check.sh` 的仓库内文件权限曾为 `100644`，与同目录门禁脚本 `check-changeset.sh`、`api-diff.sh` 的 `100755` 不一致；工作流以 `bash <script>` 调用故不影响 CI，本地直接执行会 Permission denied | 流程 | 已通过 PR #4 将权限位改为 `100755`（内容未变）；`git ls-tree` 回读为 `100755`，本地可直接执行 | P3 | 维护者 | 已修复 | 已关闭（2026-12-24） |
| TD-9 | `main` 的 required check 只覆盖 `change policy gate`，构建与站点部署类工作流未设为 required；`enforce_admins=false`，管理员可绕过保护直推。2026-12-24 实测 `/repos/{owner}/{repo}/branches/main/protection` 返回 200：`required_status_checks.strict=true`、`contexts=["change policy gate"]`、`required_approving_review_count=0`、`restrictions=null`、`allow_force_pushes=false`、`allow_deletions=false`；`/rulesets` 返回空数组，无额外规则集 | 复查 | 门禁只保证治理脚本跑过，部署失败不会阻断合并；管理员操作不受保护约束 | P2 | 维护者 | 下一迭代，评估是否把部署 job 设为 required | 待处理 |
| TD-10 | `src/scene/**` 迁移自 v18 单文件产物，为保持画面逐像素等价未做风格改写；`var`、`==`、`prefer-const`、`no-empty`、`no-unused-vars` 等规则在该目录豁免（`eslint.config.js` 已注明原因与豁免范围） | 架构 | 该目录不享受统一代码风格约束，可读性与后续重构成本偏高 | P2 | 维护者 | 下一迭代按模块改写，每模块改完跑一次 render-diff | 待处理 |
| TD-11 | `scripts/render-diff.mjs` 依赖本地 Playwright 浏览器、未进入 CI；容差 3% 为经验值，依据是"同一文件自比"实测噪声地板 1.28%（软光栅 swiftshader） | 测试 | 画面等价性缺少 CI 红章；噪声地板与真实差异的区分度有限，细微画面回归可能漏检 | P2 | 维护者 | 下一迭代，评估固定 GPU 或引入 PSNR/SSIM 等更稳指标 | 待处理 |
| TD-12 | 生成物 `site/dev/index.html`（980,167 字节，全仓最大文件）入库，但 `change policy gate` 原本只跑 lint/typecheck/test/`npm run build`；`npm run build`（`scripts/build.mjs`）不写 `site/dev/index.html`，产物由 `scripts/build-scene.mjs` 产生且从未被 CI 重建比对，ADR-0001「禁止手工编辑」只有文档约束、没有机器约束。2026-12-24 新增 `scripts/check-generated.sh`（重建后逐字节比对，`CHECK_GENERATED_STRICT=1` 时不一致即退出 1）并接入 `change policy gate`；实测三条路径：一致 exit 0、篡改后严格模式 exit 1、篡改后非严格模式 exit 0 且产物被重建回正；重建结果与仓库内已提交产物 sha256 完全一致（`203e0c4f…`），证明当前产物无漂移 | Code Review | 手工编辑产物不再能通过门禁；产物与源码的一致性有机器证据 | P1 | 维护者 | 已修复 | 已关闭（2026-12-24） |
| TD-13 | 只读审计基于 codeload 快照（只含 tracked 文件、无 `.git`）与 GitHub REST API，审计环境无 `git` 命令行，因此本仓库的 `git stash list`、未跟踪文件、本地未推送提交三项未能取证，「远端已全部推送」只对远端 refs 成立 | 复查 | 若维护者本机存在未推送提交或 stash，远端完整性结论不成立 | P2 | 维护者 | 需本机确认后回写 | 需人工确认（待本机执行 `git status --porcelain --untracked-files=all`、`git stash list`、`git log --branches --not --remotes --oneline`、`git ls-files --others --exclude-standard`，预期全空） |
| TD-14 | 匿名读 `/repos/{owner}/{repo}/branches/main/protection` 返回 401，只能读到 `/branches/main` 的 `protected=true`；无 `Administration` 读权限凭据时无法复核 `contexts` 明细（TD-9 的实测结论本轮未能在匿名条件下复现） | 复查 | 保护明细缺少可重复取证路径，口径依赖单次带权限实测 | P2 | 维护者 | 下次带权限复核时回写 TD-9 | 需人工确认（用具备 `Administration` 读权限的凭据做一次只读请求，把 `required_status_checks.contexts`、`enforce_admins`、`required_approving_review_count`、`restrictions`、`allow_force_pushes`、`allow_deletions` 抄回 TD-9；凭据不得写入仓库、日志或对话） |

## 分级规则
- P0：已影响线上稳定性/安全，必须立即处理
- P1：高概率导致事故或严重拖慢交付，本迭代处理
- P2：影响可维护性/效率，排期处理
- P3：优化项，择机处理

## 复核机制
- 每周/双周复核 P0/P1
- 每月复核全量台账
- 逾期债务必须说明原因并重新排期；关闭必须提交验证证据（对应 PR、测试或截图）
