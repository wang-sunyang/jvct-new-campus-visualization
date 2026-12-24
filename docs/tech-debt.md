# 技术债台账

> 登记来源：事故复盘、Code Review、架构评审、测试缺口、监控缺口。
> 每条债务必须有编号、影响、等级、责任人与计划处理时间；只记不排期的条目视为无效登记。
> 与治理契约相关的债务变更需在 PR 中引用本文件编号。

| 编号 | 债务描述 | 来源 | 影响 | 等级 | 责任人 | 计划处理时间 | 状态 |
|---|---|---|---|---|---|---|---|
| TD-1 | 可渲染的 3D 场景源码尚未迁入仓库；`scripts/build.mjs` 只打包质量分档与相机数学，产物不构成可运行的校园场景 | 架构 | 仓库对外宣称"第一人称 3D 校园走查"与实际产物不一致；发布清单的冒烟项只能验证页面外壳而非场景 | P1 | 维护者 | 场景源码迁移阶段 | 待处理 |
| TD-2 | 未接入代码覆盖率工具；测试策略中的覆盖基线只能写"暂无数值基线" | 测试 | 新增代码是否有测试只能靠人工审查，缺少机器证据 | P2 | 维护者 | 下一迭代 | 待处理 |
| TD-3 | `changeset` CLI 未安装、`config.json` 不存在；`.changeset/` 目录与约定说明已于 2026-12-24 由 PR #5 建立（仅 `README.md`），自此手写 front-matter 条目这条路线可用，走 CLI 的路线仍不可用。`scripts/check-changeset.sh` 只扫描 `.changeset/*.md` 并排除 `config.json`、`README.md`，脚本也无法校验 `no-changeset-approved` 标签由谁添加 | 架构/流程 | `no-changeset` 的维护者确认仍是人工检查，存在自批风险 | P1 | 维护者 | 依赖清单稳定后接入 CLI | 部分收敛（2026-12-24，目录已建，缺 CLI 与 config.json） |
| TD-4 | 无端到端测试与浏览器自动化环境；关键路径（首帧渲染、交互响应）只靠手工走查 | 测试 | 回归问题无法自动发现，移动端行为易被改坏 | P2 | 维护者 | 场景源码迁入后评估 | 待处理 |
| TD-5 | `scripts/api-diff.sh` 只能覆盖公开导出符号的存在性/签名差异，无法覆盖行为、配置与渲染表现类 breaking | 流程 | 存在"符号没变但行为坏了"的漏检风险，需要人工审查兜底 | P2 | 维护者 | 持续 | 已登记 |
| TD-6 | 无访问量/错误采集端点，事故发现依赖人工（用户反馈或自查） | 监控 | 平均发现时间不可控；发布后观察只能靠手工样本 | P2 | 维护者 | 有托管统计方案后 | 待处理 |
| TD-7 | `site/dev/index.html` 为 650KB 级单文件内联产物，未做体积回归阈值 | 架构 | 体积增长只能靠人眼看，缺少阻断信号 | P3 | 维护者 | 择机 | 待处理 |
| TD-8 | `scripts/pr-size-check.sh` 的仓库内文件权限曾为 `100644`，与同目录门禁脚本 `check-changeset.sh`、`api-diff.sh` 的 `100755` 不一致；工作流以 `bash <script>` 调用故不影响 CI，本地直接执行会 Permission denied | 流程 | 已通过 PR #4 将权限位改为 `100755`（内容未变）；`git ls-tree` 回读为 `100755`，本地可直接执行 | P3 | 维护者 | 已修复 | 已关闭（2026-12-24） |
| TD-9 | `main` 的 required check 只覆盖 `change policy gate`，构建与站点部署类工作流未设为 required；`enforce_admins=false`，管理员可绕过保护直推。2026-12-24 实测 `/repos/{owner}/{repo}/branches/main/protection` 返回 200：`required_status_checks.strict=true`、`contexts=["change policy gate"]`、`required_approving_review_count=0`、`restrictions=null`、`allow_force_pushes=false`、`allow_deletions=false`；`/rulesets` 返回空数组，无额外规则集 | 复查 | 门禁只保证治理脚本跑过，部署失败不会阻断合并；管理员操作不受保护约束 | P2 | 维护者 | 下一迭代，评估是否把部署 job 设为 required | 待处理 |

## 分级规则
- P0：已影响线上稳定性/安全，必须立即处理
- P1：高概率导致事故或严重拖慢交付，本迭代处理
- P2：影响可维护性/效率，排期处理
- P3：优化项，择机处理

## 复核机制
- 每周/双周复核 P0/P1
- 每月复核全量台账
- 逾期债务必须说明原因并重新排期；关闭必须提交验证证据（对应 PR、测试或截图）
