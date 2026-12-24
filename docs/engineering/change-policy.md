# 变更治理契约

本文档是 `jvct-new-campus-visualization` 仓库的变更治理契约，对应《项目工程治理手册》第 2 节。为便于与手册逐条追溯，保留原节号（2.x）。本文档为中性措辞版本，不含手册第 2.15 节私有提示词附录。

## 落地状态（截至 2026-12-18）

| 文件 / 能力 | 状态 | 说明 |
| --- | --- | --- |
| `README.md` | 已落地 | 首行为项目标识行 |
| `docs/engineering/change-policy.md` | 已落地 | 本文档 |
| `.github/pull_request_template.md` | 已落地 | 对应本文档 2.11 节 |
| `docs/code-review-prompt.md` | 已落地 | 对应手册第 8 节 |
| `CONTRIBUTING.md` | 未落地 | 引用本文档的入口文件，尚未创建 |
| `.github/workflows/change-policy.yml` | 未落地（目标态） | 2.9 节门禁尚无实现，CI 未运行 |
| `scripts/check-changeset.sh`、`scripts/api-diff.sh`、`scripts/pr-size-check.sh` | 未落地（目标态） | 2.9 / 2.12 节所述脚本均不存在 |
| changeset 工具链（`package.json`、changesets） | 未落地（目标态） | 仓库当前无可执行技术栈，2.7 节按目标态描述 |

未落地项的后果与验证方式：

- **2.9 节 10 项阻断门禁目前全部未生效**。验证方式：仓库内不存在 `.github/workflows/` 目录；`GET /repos/wang-sunyang/jvct-new-campus-visualization/branches/main/protection` 可确认分支保护未启用。对合并的阻断性：**当前不阻断**，因为门禁本身尚未实现；门禁与分支保护落地后才具备阻断力。
- **2.7 节 changeset 工具链按阶段先后处理**：文档先行，工具链随后。落地前 changeset 类型无法由工具校验，只能由维护者人工确认。验证方式：仓库内无 `package.json` 与 `.changeset/`。
- **2.6 / 2.8 / 2.11 节中的 `<姓名/链接>`、`<分支/commit>`、`<是/否>` 等为模板字段**，需在具体 PR 中填写，不代表已填写或已存在。

## 2.1 目的

让提交者和自动化提交按同一套规则修改代码：

- 小改累积 changeset，不频繁发版；
- 大改默认拆分，不混在一个 PR；
- 版本号有契约，不靠感觉；
- CI 兜底，不靠自觉；
- 提交者和自动化提交权限有边界，不能通过改门禁来“通过”。

## 2.2 适用范围

适用于本仓库内所有由提交者或自动化提交提交的代码、配置、文档和发布变更。不同技术栈、monorepo、库/CLI/服务类项目可在本契约下补充项目级细则，但不得降低本契约的硬约束。

## 2.3 事实源与优先级

冲突时按以下优先级：

1. 安全与合规要求；
2. 本治理契约；
3. 项目级细则与 PR 模板；
4. 口头说明。

个人提示词、工具级指令只能补充，不得降低仓库硬约束。CI 是门禁实现，不是规则源。CI 配置错误不能覆盖治理契约；但 CI 失败必须阻断合并，直到修复或走人工例外流程。

门禁事实源说明：本契约第 2.9 节是合并门禁的唯一事实源。测试策略、PR 模板、CI 配置只能引用或补充，不得另起一套冲突门禁；如需追加项目级门禁，必须在 CONTRIBUTING.md 中明确并说明是否阻断。

提交者与自动化提交开始任务前应先读 CONTRIBUTING.md 和本契约。

## 2.4 建议仓库布局

```text
CONTRIBUTING.md                      # 引用变更治理文档
docs/engineering/change-policy.md    # 本治理契约，中性措辞
.github/pull_request_template.md     # 分类、changeset、拆分、CI
.github/workflows/change-policy.yml  # CI 门禁
scripts/check-changeset.sh           # changeset 门禁，含 no-changeset 例外
scripts/api-diff.sh                  # 公开 API breaking 检测
scripts/pr-size-check.sh             # 非阻断大小提醒
```

如果团队明确同意，可额外放一个极简 AGENTS.md，只写“先读 docs/engineering/change-policy.md 并严格执行”。默认不需要。

## 2.5 权限边界（修复版）

### 2.5.1 禁止行为

禁止为通过检查或绕过门禁而做以下事情：

- 修改 CI 配置、workflow、branch protection，以弱化或跳过检查；
- 修改门禁阈值、忽略规则、lint/typecheck/test 配置，以弱化检查；
- 修改测试预期、快照、断言，以掩盖失败；
- 手动修改版本号、发布配置、changeset 配置，以绕过版本契约；
- 使用 --no-verify、跳过测试、注释失败用例、删除失败用例等方式绕过检查；
- 在业务 PR 中混入门禁、测试预期、版本号、发布配置的修改。

### 2.5.2 允许的正常维护

以下属于正常维护，经维护者批准后可以修改，但必须满足：

- 单独 PR 或单独说明，不与业务变更混在一起；
- 说明修改原因、影响范围和验证证据；
- 不得弱化测试或绕过门禁；
- 涉及门禁配置的修改，必须由维护者审批并记录。

范围包括：

- CI 配置维护；
- 发布流程与版本号变更（仅发布流程任务，经人工批准）；
- 测试预期、快照、断言的合理更新；
- changeset 配置调整。

### 2.5.3 CI 失败处理

CI 失败时，应先修代码；无法修复则停止并说明原因。Flaky 测试不得注释或删除，应进入隔离流程，由维护者批准并建立跟踪 issue。例外必须由维护者批准并记录原因、回滚方案和跟踪 issue。

## 2.6 变更分类

提交者或自动化提交应提议变更分类，但 major/breaking 判断和例外拆分由维护者确认。

### 2.6.1 patch 小改

适用于：

- 用户可见 bugfix；
- 行为修复；
- 依赖补丁升级；
- 不改变外部契约的小型改进。

规则：

- 使用 patch changeset；
- 不手动修改版本号；
- 多个小改可累积 changeset 记录，发布时统一消费。

### 2.6.2 no-changeset 纯内部重构（修复版）

适用于：

- 无外部可观察行为变化的重构；
- 内部实现优化；
- 不影响用户、API、配置、数据格式的整理。

规则：

- 可不写 changeset；
- PR 中必须说明 no-changeset 理由，并写 no-changeset: <理由>；
- no-changeset 标签只能由维护者添加，或由维护者在 PR 中显式批准；提交者不得自行打标签绕过 changeset 检查；
- 若不确定是否影响外部行为，按 patch 处理；
- CI 只做格式与审批记录检查，不替代语义判断；语义判断由维护者确认。

文档、测试、CI 维护类改动是否写 changeset，由项目在 CONTRIBUTING.md 中明确，不得与上述两类混用。

### 2.6.3 minor 功能改

适用于：

- 向后兼容的新功能；
- 新增可选配置；
- 新增 API，不破坏旧 API。

规则：

- 使用 minor changeset；
- 若改动超过小改阈值，拆成可独立合并的纵向切片；
- 每片必须可构建、可测试、可回滚。

### 2.6.4 major 大改 / breaking

适用于：

- breaking API；
- 数据迁移；
- 架构调整；
- 依赖大版本升级；
- 配置不兼容；
- 删除或重命名公共接口。

规则：

- 必须使用 major changeset；
- 默认拆分为多个可独立合并的 PR；
- 必须提供迁移说明和回滚/前滚方案；
- 优先使用兼容层、deprecation 窗口、feature flag、双写等隔离手段，具体按项目形态选择，不强制所有项目使用 feature flag；
- 不确定是否 breaking 时，先停下来，按 major 预案准备拆分方案和迁移说明，由维护者确认后再实施，不要自动按 major 直接实施。

大改默认拆分，但“准备 PR + 实施 PR + 清理 PR”是推荐模式，不是所有场景都必须三片。无法拆分的例外必须由维护者批准，并说明回滚/迁移方案。

## 2.7 版本号契约

采用 SemVer：MAJOR.MINOR.PATCH。

- PATCH：小改累积；
- MINOR：向后兼容功能；
- MAJOR：不兼容变更。

规则：

- 禁止手动改版本号，除非任务明确是发布流程且经人工批准；
- 用户可见变更必须有 changeset，类型必须与第 2.6 节分类一致：patch / minor / major；
- 纯内部无行为变化的重构可无 changeset，但必须说明理由并由维护者确认 no-changeset；
- breaking change 必须有 major changeset 和迁移说明；
- 发布时由工具统一消费 changeset 并升版本；
- changeset 攒的是变更记录和发布说明，不是累积多次 patch 版本号；默认随发布列车发布，紧急 hotfix 可单独 patch 发布，但需维护者批准。

0.x 版本的 breaking 默认按 minor 处理，并在 changeset 中标注 breaking 与迁移说明；团队另有规定时在项目级文档中明确。monorepo 按包声明 changeset，不要求全局 major。

changeset 示例：

```md
---
"my-package": patch
---

修复登录态过期后未刷新 token 的问题。
```

breaking 示例：

```md
---
"my-package": major
---

移除旧版 /v1/users 接口。迁移方式见 docs/migration-v2.md。
```

0.x breaking 示例：

```md
---
"my-package": minor
---

BREAKING: 调整配置字段名。迁移方式见 docs/migration-0.x.md。
```

## 2.8 PR 拆分规则

大改必须默认拆分，按“纵向切片”拆，不按文件拆。

每个 PR 应满足：

- 可独立构建；
- 可独立测试；
- 可独立合并；
- 可独立回滚；
- 不把“大改 + 小修 + 重构”混在一起；
- breaking 变更优先用兼容层、deprecation 窗口、feature flag 等方式隔离。

禁止：

- 一个 PR 同时做架构迁移和 bugfix；
- 用“顺手重构”扩大 PR；
- 先删旧接口再补兼容；
- 绕过 CI 合并。

PR 大小阈值是软提醒，不是硬阻断。建议阈值：有效变更 ≤ 400 行、≤ 10 个文件、≤ 2 个模块，排除 lockfile、生成代码、快照、迁移脚本、测试数据等。默认“模块”定义为顶层目录或 monorepo package；若项目未定义模块，pr-size-check 只检查行数与文件数并提示，不检查模块跨度。超阈值需说明理由或由维护者批准，不直接判定失败。

## 2.9 CI 门禁（唯一事实源）

### 2.9.1 阻断门禁

以下检查应作为合并门禁（required checks）：

1. lint；
2. typecheck；
3. unit/integration test；
4. build，含生成物一致性：入库的构建产物必须能由仓库内脚本确定性重建，CI 以 `CHECK_GENERATED_STRICT=1 bash scripts/check-generated.sh` 重建后与已提交产物逐字节比对，不一致即阻断；不得手工编辑生成物来通过检查；
5. changeset check：用户可见变更必须有 changeset，类型必须与第 2.6 节分类一致：patch / minor / major；no-changeset 仅用于纯内部重构，且必须由维护者确认；
6. semver/API diff：检测到 breaking 必须标记 major 并提供迁移说明；0.x 按项目规则处理；
7. breaking 标记检查：必须有 breaking 标签、迁移说明、回滚/前滚方案；
8. 安全与合规门禁：依赖漏洞扫描、密钥/敏感信息扫描（项目可按风险裁剪，但裁剪必须记录）；
9. 数据迁移检查：涉及数据库迁移时检查迁移脚本与回滚/前滚方案；
10. 禁止绕过：不允许 --no-verify、跳过测试、注释失败用例、为通过检查而修改门禁配置。

项目可在 CONTRIBUTING.md 中追加门禁，但必须说明是否阻断，并与本节保持事实源一致。

### 2.9.2 非阻断提醒

以下检查作为提示，不直接阻断：

- PR 大小：有效变更 ≤ 400 行、≤ 10 个文件、≤ 2 个模块；超阈值提示说明或拆分；
- 模块跨度：项目未定义模块时只提示行数与文件数；
- 生成文件/lockfile 已排除，不计入阈值。

### 2.9.3 CI 失败信息

CI 失败信息应直接写规则，便于提交者和自动化提交自修：

```text
缺少 changeset：用户可见变更需添加 patch/minor/major changeset。
纯内部重构请写明 no-changeset: <理由>，并由维护者确认；提交者不得自行打标签绕过。
检测到 breaking API：需 major changeset、迁移说明和回滚方案；0.x 按项目规则处理。
PR 超过软阈值：请说明理由或拆分；生成文件/lockfile 已排除。
禁止为通过检查而修改 CI 配置、测试预期或门禁阈值。
```

CI 是必要非充分条件。API diff 只能覆盖公开接口，行为、配置、数据 breaking 仍需测试和人工审查。CI 失败时，应先修复；无法修复则停止并说明原因，不得绕过。例外需维护者批准并记录。CI 应配置为 required checks，并配合分支保护；仅写 workflow 不等于门禁生效。

## 2.10 工作流

每次任务按以下顺序执行：

1. 读取 CONTRIBUTING.md 和本契约；
2. 分类：patch / no-changeset / minor / major / 不确定；
3. 声明分类和版本影响；
4. 小改：实现 + patch changeset + 测试，不升版本；
5. 纯内部重构：实现 + 写明 no-changeset 理由 + 请求维护者确认；
6. 大改：先给拆分方案，再按切片提交 PR，每片带 changeset、隔离手段和迁移说明；
7. 不确定是否 breaking：先停下来，按 major 预案准备拆分方案，请求维护者确认；
8. 本地运行 CI 等价命令；
9. 输出报告：分类、版本影响、changeset、拆分方案、风险、回滚方案、CI 结果；
10. CI 失败先修复，不能绕过；无法修复则停止。

## 2.11 PR 模板（修复版）

```md
## 变更分类
- [ ] patch 小改
- [ ] no-changeset 纯内部重构（需填写理由，并由维护者确认）
- [ ] minor 功能
- [ ] major 大改 / breaking
- [ ] 不确定，已停止并请求确认

## no-changeset 理由（仅纯内部重构填写）
- 理由：
- 是否影响外部行为：否
- 维护者确认：<姓名/链接>

## 版本影响
- changeset：
- 是否 breaking：
- 迁移说明：
- 回滚/前滚方案：

## 拆分说明
- 本 PR 是第几片：
- 是否可独立合并（维护者确认）：
- 隔离手段：

## CI
- [ ] lint
- [ ] typecheck
- [ ] test
- [ ] build
- [ ] changeset check
- [ ] API diff
- [ ] 安全扫描
- [ ] 数据迁移检查（如涉及）
```

## 2.12 CI 最小示例（修复版）

以下为最小示例，需按技术栈替换；api-diff.sh、pr-size-check.sh、check-changeset.sh 需要项目自行实现。fetch-depth: 0 用于获取完整历史，避免 changeset 比较失败。changeset 版本应在项目依赖中锁定，示例中的 npx changeset@2 仅作占位。

check-changeset.sh 建议逻辑：

- 若 PR 正文含 no-changeset: <理由>，且 PR 有维护者确认记录（标签作者/审批/评论链接），则做格式检查后跳过 changeset status；
- 否则运行 changeset status --since=origin/<base>；
- 用户可见变更但没有 changeset，或 changeset 类型与分类不一致，失败；
- 提交者自行打 no-changeset 标签且无维护者确认，失败；
- 禁止通过修改脚本绕过检查。

```yaml
name: change-policy
on: [pull_request]
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0
      - run: git fetch origin ${{ github.base_ref }}
      - run: npm ci
      - run: npm run lint
      - run: npm run typecheck
      - run: npm test
      - run: npm run build
      - run: ./scripts/check-changeset.sh origin/${{ github.base_ref }}
      - run: ./scripts/api-diff.sh origin/${{ github.base_ref }}
      - run: ./scripts/pr-size-check.sh origin/${{ github.base_ref }}
      # 以下为项目级追加门禁示例，按风险裁剪并记录：
      # - run: npm run security-scan
      # - run: ./scripts/migration-check.sh origin/${{ github.base_ref }}
```

pr-size-check.sh 应默认只输出提醒，不直接失败；若项目希望硬阻断，需在项目级文档中明确并单独配置。

## 2.13 回滚与例外

回滚不能只等同于 git revert。必须区分：

- 代码回滚；
- 数据回滚或前滚；
- 兼容层保留窗口；
- feature flag/开关关闭；
- 外部契约变更的迁移与通知。

无法拆分的大改、紧急安全 breaking 修复、flaky 测试隔离等例外，必须由维护者批准并记录原因、回滚方案和跟踪 issue。

## 2.14 一句话总结

安全合规 > 仓库治理契约 > 项目级细则与 PR 模板；个人提示词只能补充，不能降低仓库硬约束。CI 是执行门禁，不是规则源。小改分 patch changeset 和 no-changeset 纯重构；no-changeset 必须由维护者确认，提交者不得自行打标签绕过。大改默认拆分，例外由维护者批准；PR 阈值是软提醒并排除生成文件。提交者和自动化提交不得为通过检查而修改 CI、测试预期、门禁配置、阈值或版本号；正常维护需单独 PR/说明并经批准。不确定是否 breaking 时先停并请求确认。CI 是必要非充分条件。
