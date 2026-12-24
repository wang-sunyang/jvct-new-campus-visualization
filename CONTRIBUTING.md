# Contributing

This is the short entry point. The normative rules live in
[docs/engineering/change-policy.md](docs/engineering/change-policy.md) — read it before changing anything.

## Before you start

1. Read [docs/engineering/change-policy.md](docs/engineering/change-policy.md) (change classification, version contract, PR splitting, gate source of truth).
2. Classify your change: `patch` / `no-changeset` / `minor` / `major` / unsure.
3. If unsure whether the change is breaking, stop and ask the maintainer before implementing.

## Change classification in one line each

| Class | When | Required in the PR |
| --- | --- | --- |
| `patch` | User-visible fix, small improvement, patch-level dependency bump | A changeset entry (see below) |
| `no-changeset` | Pure internal refactor with no observable behaviour change | `no-changeset: <reason>` in the PR body **and** maintainer label `no-changeset-approved` |
| `minor` | Backward-compatible feature or new optional API | A changeset entry |
| `major` | Breaking API, data migration, architecture shift | Changeset entry, migration note, rollback/forward plan |

## Changeset entries in this repository

The `changeset` CLI is **not installed yet** — the repository has no dependency manifest.
Until it is, a "changeset entry" means a Markdown file under `.changeset/` that follows the
standard changeset front-matter shape:

```md
---
"jvct-new-campus-visualization": patch
---

Fix the walking-mode camera drift on touch devices.
```

`scripts/check-changeset.sh` checks for such an entry, or for an accepted `no-changeset` route.
Its limitation is documented in the script header: it cannot verify who added a label, so the
maintainer confirmation remains a human check.

## Which changes do not need a changeset (project-level decision)

The governance contract (§2.6.2) leaves this to the project. In this repository the following
are **governance / presentation** changes and do **not** require a changeset entry:

- `docs/**`, `.github/**`, `scripts/**`
- `README.md`, `CONTRIBUTING.md`
- `site/**` (static site shell)

Everything else — application code, configuration consumed at runtime, published assets that
change user-visible behaviour — requires a changeset entry or an accepted `no-changeset` route.
When in doubt, treat the change as `patch` and add an entry.

## Pull requests

Use [.github/pull_request_template.md](.github/pull_request_template.md). Do not mix a feature,
a bugfix and a refactor in one PR. Do not modify CI configuration, test expectations, gate
thresholds or version numbers inside a feature PR.

## Current gate status

`.github/workflows/change-policy.yml` runs the checks automatically on every pull request; its job
is named `change policy gate` and it is a required check on `main`. The same checks are implemented
as the four gate scripts in `scripts/` and can be run locally against a base ref:

```bash
npm ci
npm run verify                    # lint + typecheck + test + build
CHECK_GENERATED_STRICT=1 bash scripts/check-generated.sh   # committed site/dev/index.html must equal a fresh rebuild
bash scripts/check-changeset.sh origin/main
bash scripts/api-diff.sh origin/main
bash scripts/pr-size-check.sh origin/main
```

`main` is protected: the `change policy gate` check must pass and the branch must be up to date.
The workflow installs dependencies with `npm ci` and then runs lint, typecheck, test and build for
real — no step is optional and none of them may be skipped silently. A red run means one of those
four steps actually failed.

`npm test` uses the Node test runner over `.build/*.test.js`. New logic in `src/` is expected to
come with tests in the same directory.

## Reporting issues

Describe the observed behaviour, the expected behaviour, the device/browser, and how to reproduce
it. For rendering issues on mobile, include the device model and the quality tier in use.

## Gate enforcement in detail (normative source: change-policy.md §2.9)

This section only states how the gates behave in practice. It adds no rules of its own: if this section and [docs/engineering/change-policy.md](docs/engineering/change-policy.md) ever disagree, the policy document wins.

| Check | How it runs | Blocking? |
| --- | --- | --- |
| `lint`, `typecheck`, `test`, `build` | `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` inside the `change policy gate` job | Blocking |
| generated artifact consistency | `scripts/check-generated.sh` with `CHECK_GENERATED_STRICT=1` | Blocking. Rebuilds `site/dev/index.html` through `scripts/build-scene.mjs` and compares it byte-for-byte with the committed file; a hand-edited artifact fails the gate |
| changeset presence | `scripts/check-changeset.sh` | Blocking, except for governance-only changes (see below) |
| semver / API diff | `scripts/api-diff.sh` | Blocking when a public entry point exists. Today it reports `skipped: no package entry point` — that is a reported gap, not a passing diff |
| breaking-change marking | changeset front-matter bump type plus the PR body | Blocking, through the changeset check |
| security and compliance | `npm ci` on a clean lockfile, plus dependency review as configured | Blocking |
| data migration | not applicable: this repository has no data migration mechanism, so no script was created. An empty stub would fake a pass | Not applicable — recorded gap, not a silent skip |
| PR size | `scripts/pr-size-check.sh` | Never blocking. Soft reminder at <= 400 effective changed lines, <= 10 files, <= 2 top-level modules. Exceeding it needs an explanation in the PR body or a split into vertical slices (§2.8) |

### Changeset exemptions

A change that touches only `docs/**`, `.github/**`, `scripts/**`, `README.md`, `CONTRIBUTING.md` or `site/**` is governance or presentation work and needs no changeset entry. Any other path needs either a changeset entry or `no-changeset: <reason>` in the PR body plus the maintainer label `no-changeset-approved`.

Contributors cannot self-approve the `no-changeset` route, and `check-changeset.sh` cannot verify who applied a label. The label is a human confirmation, not an automated one.

### When the gate is red

1. Fix the cause. A red run means lint, typecheck, test or build actually failed, or a precondition the gate checks is missing.
2. Do not change CI configuration, test expectations, gate thresholds or version numbers to turn a red run green inside the same PR.
3. Do not push directly to `main` and do not bypass the required check. `main` requires `change policy gate` to pass and the branch to be up to date.

### What this file cannot enforce

A workflow file on its own does not create a gate. These are branch-protection settings on GitHub, configured outside the repository, and a maintainer must confirm them whenever repository settings change:

- required status check: `change policy gate`
- "Require branches to be up to date before merging" enabled
- direct pushes to `main` restricted
- administrators included in the rule, so no silent bypass

Verify these before claiming the gate is in force.
