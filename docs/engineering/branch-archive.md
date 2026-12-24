# 分支归档台账

> 用途：记录每一个「已合并 PR 的源分支」在删除前的锚点，使分支 head 在分支被删除后仍可通过 tag 检出。
> 约定来源：`docs/engineering/change-policy.md` 第 2.9 节与 `.github/pull_request_template.md` 的合并后收尾要求。
> 与 kuiheng-kernel 的同名台账保持同一套规则，便于跨仓复核。

## 一、锚点规则

1. 已合并 PR 的源分支不得在未固化的状态下删除。删除前必须先给分支 head 打轻量 tag，命名 `archive/<分支名>`，其中 `/` 替换为 `-`。
2. tag 必须指向**删除前分支的 head 提交**，不是 squash 后的合并提交。squash 合并会重写提交对象，分支 head 只能靠 tag 保住可达性。
3. 删除前必须做内容取证：把分支完整 tree 与 `main` 逐 blob 比对，分三类记录——「仅分支存在」「同路径内容不同」「仅 mode 不同」。只有三类都为空或差异均可解释为后续提交单向前进时，才可判定无内容损失。
4. 顺序固定为「取证 → 打 tag → 回读 tag → 登记本表 → 删除分支 → 回读 404」，不得跳步或颠倒。
5. 禁止把旧版文件拷回 `main` 做「留档」：已合并分支的产物通常已在 `main`，覆盖会回退后续提交；tag 才是保住 head 的手段。
6. 本表只登记锚点与取证结论，不承载业务内容；业务说明留在对应 PR 描述中。

## 二、已归档分支（2026-12-24 首批）

本仓此前没有归档台账，也没有任何 tag：PR #1、#2 合并后，两条源分支一直留在远端，`main` 是唯一受保护分支。本节为台账首次建立，并对既有两条残留分支补做取证、打 tag 与删除。

| 分支 | 删除前 head | 归档 tag | 来源 PR | 取证结论（相对 `main` `76884fba`） | 处置 |
|---|---|---|---|---|---|
| `docs/gate-notes-and-stage3-pilot` | `e65718dd534fb72bd488a83b70b459ef905de44e` | `archive/docs-gate-notes-and-stage3-pilot` | #1（已合并，squash `0e41af58`） | 独有文件 0（33 个 blob，与 `main` 同路径全覆盖）；2 个文件内容不同：`docs/engineering/pilot-report.md`、`scripts/pr-size-check.sh`，分支侧均为**旧版**（报告尚无第 6 节 tech-debt 说明，脚本仍是 `\.` 转义写法），`main` 侧为其后提交的单向前进；mode 差异 0 | 已删除（tag 固化） |
| `fix/pr-size-exclude-pattern` | `57fe99efb7fac8c7755f151307c933c9d4b1264e` | `archive/fix-pr-size-exclude-pattern` | #2（已合并，squash `76884fba`） | 独有文件 0（33 个 blob）；内容差异 0；mode 差异 0——与 `main` 完全一致 | 已删除（tag 固化） |
| `docs/branch-archive-and-status-writeback` | `ebaee6e35c7e5381e88eddfa7554c1fb4daf12ba` | `archive/docs-branch-archive-and-status-writeback` | #3（squash `42dac854`） | 只新增本文件并改动两份 `docs/` 文档，合并后与 `main` 收敛；独有文件 0 | 已删除（tag 固化） |
| `docs/archive-ledger-writeback-and-mode-fix` | `25334f0e71da47cb9169042cacd32038f148f9a9` | `archive/docs-archive-ledger-writeback-and-mode-fix` | #4（squash `b6137b65`） | 只回写本表与 `docs/tech-debt.md`，并修正 `scripts/pr-size-check.sh` 的权限位（内容未变） | 已删除（tag 固化） |
| `docs/changeset-dir-and-required-checks-todo` | 由 `archive/docs-changeset-dir-and-required-checks-todo` 固化 | `archive/docs-changeset-dir-and-required-checks-todo` | #5（本行所在 PR） | 新增 `.changeset/README.md`、回写 TD-3、新增 TD-9（required check 仅 `change policy gate`），并同步本表口径 | 合并后立即打 tag 并删除 |

说明：第三、第四条为批次 PR 自身的源分支。它无法在自己的提交里写出自己的 head（自指），因此按约定先合并本 PR、再立即打 tag 删除，head 由 tag 固化，不再单开补录 PR。上表「删除前 head」一列对该行留空，以 tag 指向为准。

### 首批执行结果（2026-12-24）

| 动作 | 结果 |
|---|---|
| PR #1 / #2 残留分支取证 | 33 个 blob 逐一对齐；#1 两条旧版文件差异可解释为 `main` 单向前进，#2 与 `main` 完全一致 |
| 打 tag 并回读 | `archive/docs-gate-notes-and-stage3-pilot` → `e65718dd`、`archive/fix-pr-size-exclude-pattern` → `57fe99ef`、`archive/docs-branch-archive-and-status-writeback` → `ebaee6e3`，三条回读一致 |
| 删除并回读 | 三条 `DELETE /git/refs/heads/*` 均返回 `204`，随后 `GET` 均返回 `404` |
| 默认分支 | `main` 由 `76884fba` 前进到 `42dac854`（PR #3 squash），删除前后未受其他影响，`protected=true` |

## 三、归档后的预期状态（自检口径）

每批次收尾后必须同时满足：

| 检查项 | 口径 | 本批次预期 |
|---|---|---|
| 远端分支 | `GET /repos/{owner}/{repo}/branches` 只应剩默认分支 | 仅 `main` |
| tag 覆盖 | 全部已合并 PR 的 `head.sha` 均能在 `archive/*` tag 的指向中找到 | 5 / 5 命中，无遗漏 |
| 孤儿 tag | `archive/*` 指向的 sha 应能对应某个已合并 PR 的 head | 0 个孤儿 |
| 台账完整 | 「已合并 PR 数」=「`archive/*` tag 数」=「本表数据行数」 | 5 = 5 = 5 |
| 默认分支 | `main` 头在删除前后不变，`protected` 仍为 `true` | 不变、仍受保护 |

核对命令（GitHub REST，只读）：

```
GET /repos/{owner}/{repo}/pulls?state=all&per_page=20   # 取已合并 PR 的 head.sha
GET /repos/{owner}/{repo}/tags?per_page=100             # 取 archive/* 的 object.sha
GET /repos/{owner}/{repo}/branches                       # 取剩余分支
```

三个数字必须相等，任一不等即视为归档未完成。注意 `/*/branches/{branch}` 的 `protected` 字段可直接读，保护规则明细接口 `/branches/{branch}/protection` 需要具备 `Administration` 读权限的凭据，缺该权限时返回 `403 Resource not accessible by personal access token`，此时只能如实记录 `protected=true`、不得推断 required check 明细。2026-12-24 以具备该权限的凭据实测 `main`：`strict=true`、`contexts=["change policy gate"]`、`required_approving_review_count=0`、`restrictions=null`、`allow_force_pushes=false`、`allow_deletions=false`，`/rulesets` 为空数组。

## 四、新增归档时的写法

1. 取证结论一列必须写出「独有文件数 / 内容差异文件数及文件名 / mode 差异」三组数字，不能只写「无差异」。
2. 「来源 PR」必须写 PR 编号与 squash 合并提交的短 sha，便于回查。
3. 处置一列只允许三种取值：`已删除（tag 固化）`、`待删除`、`已保留（说明原因）`。
4. 新批次追加在本节之前的第二节表格下方，按删除时间倒序；不要新建平行章节，避免同一份台账出现两套口径。
5. 每次追加后同步第二节之后「归档后的预期状态」表中的预期数字。
