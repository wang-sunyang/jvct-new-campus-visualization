#!/usr/bin/env bash
# api-diff.sh — public API surface check
#
# Intent: implements governance contract §2.9.1 item 6 (semver / API diff) for this repository.
#
# This repository is a static front-end visualization project. It has no package
# entry point and exports no public API, so there is nothing to diff. The script
# reports that explicitly instead of pretending a diff ran.
#
# When a package manifest with an "exports"/"main"/"types" field appears, this
# script stops being sufficient: replace the branch below with a real API extractor
# (for example api-extractor or a public-symbol diff) and keep this notice honest.
#
# Usage: scripts/api-diff.sh <base-ref>     (default: origin/main)

set -uo pipefail

BASE="${1:-${GITHUB_BASE_REF:-main}}"
BASE="${BASE#origin/}"

if [ ! -f package.json ]; then
  echo "::notice title=API diff skipped::No package.json in this repository; there is no public API surface to compare against ${BASE}. This is a reported gap, not a passing check."
  exit 0
fi

if ! grep -qE '"(exports|main|module|types)"[[:space:]]*:' package.json; then
  echo "::notice title=API diff skipped::package.json declares no entry point (exports/main/module/types); no public API surface to compare."
  exit 0
fi

echo "::error title=API diff not implemented::package.json now declares a public entry point, but no API extractor is configured. Implement the diff before relying on this gate (§2.9.1 item 6)."
exit 1
