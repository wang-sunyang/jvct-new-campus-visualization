#!/usr/bin/env bash
# check-changeset.sh — changeset presence gate
#
# Intent: implements governance contract §2.9.1 item 5 and §2.6.2 for a repository
# whose changeset CLI is not installed yet.
#
# What counts as a changeset entry here: a Markdown file added or modified under
# .changeset/ that is not .changeset/config.json or .changeset/README.md.
# When the changeset CLI is installed later, replace the file scan with
# `changeset status --since=<base>` and delete this notice.
#
# Known limitation (do not treat as verified): this script cannot determine who
# added a label. The `no-changeset-approved` label is treated as maintainer
# confirmation; the human review of that label is not automated.
#
# Usage: scripts/check-changeset.sh <base-ref>     (default: origin/main)
# Offline self-test: set CHANGED_FILES_OVERRIDE to a newline-separated file list,
# PR_BODY to the body text, PR_LABELS to a comma-separated label list.

set -uo pipefail

BASE="${1:-${GITHUB_BASE_REF:-main}}"
BASE="${BASE#origin/}"
FAIL=0

fail() { echo "::error title=changeset check::$*"; FAIL=1; }
note() { echo "::notice title=changeset check::$*"; }

# --- collect changed files -------------------------------------------------
if [ -n "${CHANGED_FILES_OVERRIDE:-}" ]; then
  CHANGED="$(cat "$CHANGED_FILES_OVERRIDE")"
  note "using CHANGED_FILES_OVERRIDE (offline mode)"
else
  CHANGED="$(git diff --name-only "origin/${BASE}...HEAD" 2>/dev/null || git diff --name-only "${BASE}...HEAD" 2>/dev/null || true)"
fi

if [ -z "${CHANGED//[$'\n\t ']/}" ]; then
  note "no changed files detected against ${BASE}; nothing to check"
  exit 0
fi

CHANGED_COUNT="$(printf '%s\n' "$CHANGED" | grep -c . || true)"
echo "changed files: ${CHANGED_COUNT}"

# --- governance-only changes do not need a changeset -----------------------
# Policy defined in CONTRIBUTING.md: docs/, .github/, scripts/, README.md,
# CONTRIBUTING.md and the static site shell are governance/presentation changes.
NON_GOVERNANCE="$(printf '%s\n' "$CHANGED" | grep -vE '^(docs/|\.github/|scripts/|README\.md$|CONTRIBUTING\.md$|site/)' | grep -c . || true)"

if [ "$NON_GOVERNANCE" -eq 0 ]; then
  note "governance/presentation-only change (docs, .github, scripts, README, CONTRIBUTING, site); changeset not required"
  exit 0
fi

# --- changeset entry present? ---------------------------------------------
ENTRY="$(printf '%s\n' "$CHANGED" | grep -E '^\.changeset/[^/]+\.md$' | grep -vE '^\.changeset/(config\.json|README\.md)$' || true)"

if [ -n "$ENTRY" ]; then
  echo "changeset entry found:"
  printf '  %s\n' $ENTRY
  # Contract §2.7: the declared bump type must match the change class. The type is
  # recorded in the entry front matter; only presence and shape are checked here.
  for f in $ENTRY; do
    if [ -f "$f" ]; then
      if ! grep -qE '^"[^"]+": (patch|minor|major)$' "$f"; then
        fail "changeset entry ${f} has no valid front-matter bump type (patch|minor|major)"
      fi
    fi
  done
  exit $FAIL
fi

# --- no entry: is an accepted no-changeset route declared? -----------------
REASON="$(printf '%s' "${PR_BODY:-}" | grep -oE 'no-changeset:[[:space:]]*[^[:space:]].*' | head -n 1 || true)"

if [ -z "$REASON" ]; then
  fail "missing changeset: user-visible change needs a patch/minor/major changeset under .changeset/.
Pure internal refactor must declare 'no-changeset: <reason>' in the PR body and be confirmed by a maintainer.
Neither was found for a change outside docs/.github/scripts/README/CONTRIBUTING/site."
  exit $FAIL
fi

echo "declared: ${REASON}"

case ",${PR_LABELS:-}," in
  *,no-changeset-approved,*)
    note "no-changeset route accepted: reason declared and maintainer label present (label author is not verifiable by this script)"
    exit 0
    ;;
  *)
    fail "no-changeset route not confirmed: a maintainer must add the 'no-changeset-approved' label.
Contributors may not self-approve this route (§2.6.2)."
    exit $FAIL
    ;;
esac
