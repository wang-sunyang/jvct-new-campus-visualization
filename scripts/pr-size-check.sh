#!/usr/bin/env bash
# pr-size-check.sh — PR size reminder
#
# Intent: implements governance contract §2.8 / §2.9.2. This check is a soft
# reminder and must never fail the build.
#
# Soft thresholds: <= 400 effective changed lines, <= 10 files, <= 2 modules.
# Excluded: lockfiles, generated code, snapshots, migration scripts, test data.
# Module = top-level directory. When a change touches no top-level directory the
# module span is not evaluated.
#
# Usage: scripts/pr-size-check.sh <base-ref>     (default: origin/main)
# Offline self-test: set CHANGED_STAT_OVERRIDE to a `git diff --numstat` dump.

set -uo pipefail

BASE="${1:-${GITHUB_BASE_REF:-main}}"
BASE="${BASE#origin/}"

MAX_LINES=400
MAX_FILES=10
MAX_MODULES=2

if [ -n "${CHANGED_STAT_OVERRIDE:-}" ]; then
  STAT="$(cat "$CHANGED_STAT_OVERRIDE")"
  echo "using CHANGED_STAT_OVERRIDE (offline mode)"
else
  STAT="$(git diff --numstat "origin/${BASE}...HEAD" 2>/dev/null || git diff --numstat "${BASE}...HEAD" 2>/dev/null || true)"
fi

if [ -z "${STAT//[$'\n\t ']/}" ]; then
  echo "no changes detected against ${BASE}; size reminder skipped"
  exit 0
fi

EXCLUDE='(^|/)(package-lock[.]json|pnpm-lock[.]yaml|yarn[.]lock|Cargo[.]lock|poetry[.]lock|composer[.]lock)$|(^|/)(dist|build|vendor|node_modules)/|[.](min[.]js|min[.]css|map)$|(^|/)__snapshots__/|(^|/)snapshots?/|(^|/)(migrations?|migration)/|(^|/)(fixtures?|testdata|test-data)/'

EFFECTIVE="$(printf '%s\n' "$STAT" | awk -v ex="$EXCLUDE" '
  NF >= 3 {
    path = $3
    for (i = 4; i <= NF; i++) path = path " " $i
    if (path ~ ex) next
    if ($1 == "-" || $2 == "-") next
    lines += $1 + $2
    files += 1
    print path
  }
' )"

LINES_TOTAL="$(printf '%s\n' "$STAT" | awk -v ex="$EXCLUDE" '
  NF >= 3 {
    path = $3
    for (i = 4; i <= NF; i++) path = path " " $i
    if (path ~ ex) next
    if ($1 == "-" || $2 == "-") next
    print $1 + $2
  }
' | awk '{s+=$1} END {print s+0}')"

FILES_TOTAL="$(printf '%s\n' "$EFFECTIVE" | grep -c . || true)"
MODULES_TOTAL="$(printf '%s\n' "$EFFECTIVE" | grep -E '/' | awk -F/ '{print $1}' | sort -u | grep -c . || true)"
MODULES_LIST="$(printf '%s\n' "$EFFECTIVE" | grep -E '/' | awk -F/ '{print $1}' | sort -u | paste -sd, - 2>/dev/null || true)"

echo "effective changed lines : ${LINES_TOTAL} (limit ${MAX_LINES})"
echo "effective changed files : ${FILES_TOTAL} (limit ${MAX_FILES})"
echo "modules spanned         : ${MODULES_TOTAL}${MODULES_LIST:+ [${MODULES_LIST}]} (limit ${MAX_MODULES})"

OVER=0
[ "$LINES_TOTAL" -gt "$MAX_LINES" ] && OVER=1
[ "$FILES_TOTAL" -gt "$MAX_FILES" ] && OVER=1
[ "$MODULES_TOTAL" -gt "$MAX_MODULES" ] && OVER=1

if [ "$OVER" -eq 1 ]; then
  echo "::warning title=PR size reminder::This PR exceeds a soft threshold (lines/files/modules). Explain the reason in the PR body or split it into vertical slices (§2.8). This reminder does not block merging."
else
  echo "::notice title=PR size::within soft thresholds"
fi

exit 0
