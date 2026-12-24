#!/usr/bin/env bash
# check-generated.sh — generated-artifact consistency gate
#
# Intent: `site/dev/index.html` is committed to the repository but is a build
# product, not a source of truth. ADR-0001 and docs/architecture-boundaries.md
# forbid hand-editing it, yet until now no gate compared the committed file with
# a fresh rebuild, so a hand-edited artifact could be merged unchallenged.
#
# This script rebuilds the artifact with the same entry point the developers use
# (`scripts/build-scene.mjs`, i.e. `npm run build:scene`) and compares the result
# byte-for-byte with the committed copy.
#
# Modes:
#   CHECK_GENERATED_STRICT=0 (default) — report the drift, leave the rebuilt file
#                                        in the workspace so the author can commit it.
#   CHECK_GENERATED_STRICT=1            — exit non-zero on any drift. CI uses this.
#
# Requirements: node >= 22 and installed dependencies (`npm ci`), because the
# rebuild needs esbuild and three from devDependencies.
#
# Usage: scripts/check-generated.sh
# Exit codes: 0 consistent (or non-strict drift); 1 drift under strict mode;
#             2 rebuild could not run.

set -uo pipefail

STRICT="${CHECK_GENERATED_STRICT:-0}"
ARTIFACT="site/dev/index.html"
SCRIPT_ENTRY="scripts/build-scene.mjs"

cd "$(dirname "$0")/.." || exit 2

fail=0
status=0

say() { printf '%s\n' "$*"; }

if ! command -v node >/dev/null 2>&1; then
  say "FAIL 未找到 node，无法重建 ${ARTIFACT}。"
  exit 2
fi

if [ ! -d node_modules ]; then
  say "FAIL 未找到 node_modules，先执行 npm ci 再运行本脚本。"
  exit 2
fi

if [ ! -f "$SCRIPT_ENTRY" ]; then
  say "FAIL 缺少重建入口 ${SCRIPT_ENTRY}。"
  exit 2
fi

if [ ! -f "$ARTIFACT" ]; then
  say "FAIL 已提交的生成物 ${ARTIFACT} 不存在；它必须由 ${SCRIPT_ENTRY} 产生并入库。"
  exit 1
fi

sha_of() {
  if command -v sha256sum >/dev/null 2>&1; then
    sha256sum "$1" | cut -d' ' -f1
  else
    shasum -a 256 "$1" | cut -d' ' -f1
  fi
}

before_size="$(wc -c <"$ARTIFACT" | tr -d ' ')"
before_sha="$(sha_of "$ARTIFACT")"

say "重建 ${ARTIFACT}（入口：${SCRIPT_ENTRY}）…"
if ! node "$SCRIPT_ENTRY"; then
  say "FAIL ${SCRIPT_ENTRY} 执行失败，无法校验生成物一致性。"
  exit 2
fi

after_size="$(wc -c <"$ARTIFACT" | tr -d ' ')"
after_sha="$(sha_of "$ARTIFACT")"

if [ "$before_sha" = "$after_sha" ]; then
  say "OK   ${ARTIFACT} 与重建结果逐字节一致（${after_size} 字节）"
else
  fail=1
  say "FAIL ${ARTIFACT} 与重建结果不一致（已提交 ${before_size} 字节 / 重建 ${after_size} 字节）。"
  say "     已提交 sha256: ${before_sha}"
  say "     重建结果 sha256: ${after_sha}"
  say "     生成物只能由 ${SCRIPT_ENTRY} 产出，不得手工编辑（ADR-0001 / docs/architecture-boundaries.md）。"
  say "     处置：修改 src/scene/** 或 site/dev/index.template.html 后执行 npm run build:scene，并提交重建结果。"
  say "     当前工作区的 ${ARTIFACT} 已被重建覆盖，可直接提交。"
fi

if [ "$status" -eq 0 ] && [ "$fail" -ne 0 ]; then
  status=1
fi

if [ "$status" -ne 0 ] && [ "$STRICT" != "1" ]; then
  say "非严格模式：不一致只报告不阻断。CI 以 CHECK_GENERATED_STRICT=1 运行，会阻断合并。"
  status=0
fi

if [ "$status" -ne 0 ]; then
  say "生成物一致性校验未通过。"
fi

exit "$status"