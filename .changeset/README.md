# `.changeset/` 目录约定

本目录登记面向使用者的行为变更（`patch` / `minor` / `major`）。目录内放一个 `<name>.md` 即为一条变更条目，front-matter 必须写成 `"包名": patch|minor|major` 的形式，例如：

```md
---
"jvct-new-campus-visualization": minor
---

新增第一人称视角切换。
```

## 门禁如何判定（`scripts/check-changeset.sh`）

1. 改动全部落在 `docs/`、`.github/`、`scripts/`、`README.md`、`CONTRIBUTING.md`、`site/` → 视为治理/展示类改动，不要求 changeset。
2. 其余改动必须有 `.changeset/<name>.md` 条目；`config.json` 与本 `README.md` 不算条目。
3. 无法写条目时，在 PR 正文写 `no-changeset: <理由>`，并由维护者给 PR 加 `no-changeset-approved` 标签。脚本无法验证标签由谁添加，这一步仍是人工确认。
4. 条目存在但 front-matter 缺 `patch|minor|major` 会被直接判失败。

## 现状

changeset CLI 尚未安装，`config.json` 也还没有，因此条目目前靠手写 front-matter 满足门禁。接入 CLI（`changeset status --since=<base>`）的步骤与前置条件登记在 `docs/tech-debt.md` 的 TD-3。
