# 真实 PR 试点报告（阶段 3）

- 试点日期：2026-12-22
- 仓库：`wang-sunyang/jvct-new-campus-visualization`
- 试点 PR：#1 · `docs(governance): make gate enforcement explicit in CONTRIBUTING`
- PR 链接：https://github.com/wang-sunyang/jvct-new-campus-visualization/pull/1
- 试点分支：`docs/gate-notes-and-stage3-pilot`
- 基线提交：`c1c9e9bc89e1e2e4b24c7d269d75ac9b75d72916`（`main`）
- 规范事实源：[change-policy.md](./change-policy.md) 第 2.9 节

## 1. 试点范围

本 PR 同时完成两件事：

1. 阶段 2 最后一项：在 `CONTRIBUTING.md` 追加门禁说明（只追加，不覆盖既有内容）。
2. 阶段 3 验证：在真实 PR 上让 required check 实际运行并留下可核对的结果，结论写入本文件。

改动文件仅两个，均在治理白名单内：

- `CONTRIBUTING.md`（追加「Gate enforcement in detail」一节）
- `docs/engineering/pilot-report.md`（本文件，新增）

未改动：`src/`、`scripts/`、`.github/`、`package.json`、`package-lock.json`；无版本号变更、无测试预期变更、无门禁阈值变更。

## 2. 变更分类

按第 2.6.2 节与 `CONTRIBUTING.md` 的项目级决定，`docs/**`、`CONTRIBUTING.md` 属于治理/展示类变更，不需要 changeset 条目，也不需要以 `no-changeset` 标签自证。该分类由 `scripts/check-changeset.sh` 在 CI 中实际判定（见第 3 节）。

## 3. 门禁实际运行结果

工作流运行：[run 50841828635](https://github.com/wang-sunyang/jvct-new-campus-visualization/actions/runs/50841828635)，job 名称 `change policy gate`，整体结论 success。

| 步骤 | 结论 | 可核对输出 |
| --- | --- | --- |
| Checkout / 解析基线 / Node.js v22 / 安装依赖 | success | — |
| Lint | success | `npm run lint` |
| Typecheck | success | `npm run typecheck` |
| Test | success | `npm test` |
| Build | success | `npm run build` |
| Changeset check | success（阻断型，本次放行） | `governance/presentation-only change (docs, .github, scripts, README, CONTRIBUTING, site); changeset not required`。**注（2026-12-24 复核）**：本次改动确属治理类，脚本的治理白名单判定路径已用离线 `CHANGED_FILES_OVERRIDE` 复核，纯 `docs/` 清单得 `exit 0` 并打印同一条 notice，判定与代码一致 |
| Public API diff | success（当前无入口点） | `package.json declares no entry point (exports/main/module/types); no public API surface to compare.` |
| PR size reminder | success，永不阻断 | `effective changed lines : 37 (limit 400)`、`effective changed files : 1 (limit 10)`、`modules spanned : 0 (limit 2)`、`within soft thresholds` |

与第 2.9 节的对应关系：阻断型检查（lint / typecheck / test / build / changeset）真实执行并给出明确结论；非阻断提醒（PR 大小）输出数值但不失败；无法执行的检查（API diff）明确说明是无入口点，而不是伪装成通过。

## 4. 阶段结论

- 阶段 2：门禁脚本、工作流与 `CONTRIBUTING.md` 说明三者一致，判定可读（`::notice` / `::error` 语义明确），未出现「脚本未执行却显示通过」的情形。阶段 2 白名单内条目至此齐备。
- 阶段 3：真实 PR 上 required check `change policy gate` 实际运行并变绿，阻断与非阻断的边界符合第 2.9 节。本阶段仅新增本文件，未扩大改动范围。

## 5. 未验证项（不得声称完成）

- ~~合并动作本身未在本报告中固化~~：**已回写（2026-12-24）**。PR #1 于 2026-12-21T16:24:13Z 以 squash 合并，合并提交 `0e41af588da1a8b891a49b8e4ed3d685e5d0297c`；PR #2 于 2026-12-21T16:28:13Z 合并，合并提交 `76884fba03790e16f4b9f9537126986574ce5d55`，即当前 `main` 头。两条已合并 PR 的源分支在删除前已分别打 `archive/docs-gate-notes-and-stage3-pilot`、`archive/fix-pr-size-exclude-pattern` 轻量 tag 固化 head，登记见 [branch-archive.md](./branch-archive.md)。
- 分支保护属于 GitHub 侧人工配置。本次观察到的状态为：required check 上下文 `change policy gate`、`strict: true`（要求分支为最新）。该状态需在仓库设置变更后由维护者重新确认；写入工作流文件本身不等于门禁生效。
- `no-changeset` 路径本次未走通验证：该路由依赖 `no-changeset-approved` 标签，而 `check-changeset.sh` 无法验证标签由谁添加，本轮未触发，故未验证。**补记（2026-12-24）**：已对该脚本做离线复核——用 `CHANGED_FILES_OVERRIDE` + `PR_BODY` + `PR_LABELS` 构造四组工作清单实测：纯 `docs/` 清单 `exit 0`（治理放行）、含 `src/` 无声明 `exit 1`（缺失 changeset 阻断）、含 `src/` + `no-changeset` 但无标签 `exit 1`（未确认阻断）、含 `src/` + `no-changeset` + `no-changeset-approved` `exit 0`。三条路由的判定逻辑与第 2.6.2 节一致。仍未能验证的是「标签由谁添加」，该风险继续由 `docs/tech-debt.md` TD-3 承载；另经实测仓库根目录不存在 `.changeset/`，故 changeset 路线在本仓当前无承载目录，实际可用路径为 `no-changeset` 路由（同见 TD-3）。
- 数据迁移检查不适用：仓库无数据迁移机制，未创建空壳脚本，属已记录缺口。
- 管理员绕过分支保护未被测试，也未尝试；试点不覆盖该场景。

## 6. 技术债处理（原记录项，已单独修复）

`scripts/pr-size-check.sh` 的排除正则曾以 `\.` 形式写入 awk 字符串。mawk 把它当作未知转义并退化为通配 `.`，每次运行产生 `awk: warning: escape sequence` 告警，同时把仅形状相似、并非锁文件的路径（例如 `package-lockXjson`）误排除在有效变更计数之外。

该问题已在 PR #2（`fix(scripts): correct the pr-size exclusion pattern escaping`）中修复：排除正则改用字符类 `[.]`，不依赖任何转义。离线自测两组工作清单确认：20 条排除路径行为不变，上述误排除项恢复正常计数（首轮数字由 30 行 / 2 文件修正为 35 行 / 3 文件），stderr 干净。该检查仍为软提醒，阈值、退出码与工作流均未改动。

## 7. 维护者确认记录

- 变更分类与阶段推进方式：维护者确认阶段 2 剩余项改用分支 + PR 提交，并由同一个 PR 同时完成阶段 2 与阶段 3 验证。
- 门禁说明的追加方式：维护者确认「追加门禁说明」，不覆盖 `CONTRIBUTING.md` 原有内容。

## 8. 报告修订记录

| 日期 | 修订内容 | 依据 |
| --- | --- | --- |
| 2026-12-22 | 初版，记录阶段 3 试点 PR #1 的门禁运行结果 | PR #1 |
| 2026-12-24 | 第 5 节回写合并态（PR #1/#2 合并提交与归档 tag）；第 3 节 Changeset 行补注离线复核结论；第 5 节 `no-changeset` 项补记四组离线实测结果；新增第 8 节修订记录 | 远端 API 与脚本离线实测 |
