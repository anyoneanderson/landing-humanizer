#!/usr/bin/env bash
# Contract tests for the landing-humanizer skill.
#
# Sections 1 to 5 run in ONE Node.js process (run_tests.mjs imports the checker and
# calls checkHtml() per document instead of spawning node per combination):
#   1. The 10 token CSS files wrap exactly the 54 canonical custom properties.
#   2. catalog.json (landing-humanizer/catalog@2): hashtag axes, the 7 part files,
#      85 parts and 9 showcases match the fixed contract; the 46 assets exist.
#   3. All 33 checker rules fire on synthetic fixtures; clean fixtures and exemptions
#      give FAIL 0 / WARN 0; --allow waives; CLI exit codes and the summary line.
#   4. Every present parts catalog (with --catalog-part) and showcase passes
#      FAIL 0 / WARN 0 under all 10 token sets, inlines its default token set, carries
#      the contract lh-hashtags and marks its parts with [data-part]. With no page
#      present yet, the matrix is skipped with a warning; once any page exists, all
#      16 pages are required.
#   5. English/Japanese heading parity, the parts index and SKILL.md coverage.
# Then, in bash: the repository's SKILL.md quality checker.
#
# Usage: bash run_tests.sh
# Environment:
#   NODE_BIN       Node.js executable (default: node)
#   REQUIRE_PAGES  Set to 1 to fail when any parts catalog or showcase is missing.
#   ONLY_PAGES     Comma-separated page names to check, for example
#                  ONLY_PAGES="03-editorial-type,04-product-and-proof" (a showcase may
#                  also be named by its id, such as 05); the other pages are skipped.

set -uo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SKILL_DIR="$(cd "$SCRIPT_DIR/../../.." && pwd)"
REPO_ROOT="$(cd "$SKILL_DIR/../.." && pwd)"
NODE_BIN="${NODE_BIN:-node}"

if ! "$NODE_BIN" --version >/dev/null 2>&1; then
  printf 'Node.js not found (NODE_BIN=%s)\n' "$NODE_BIN" >&2
  exit 2
fi

started="$(date +%s)"
node_output="$("$NODE_BIN" "$SCRIPT_DIR/run_tests.mjs" 2>&1)"
node_status=$?
printf '%s\n' "$node_output" | grep -v '^NODE_RESULT '
result_line="$(printf '%s\n' "$node_output" | grep '^NODE_RESULT ' | tail -1)"

passed=0
failed=0
skipped=0
if [ -z "$result_line" ]; then
  printf 'FAIL  Node.js test runner finished (exit %s)\n' "$node_status" >&2
  failed=1
else
  read -r _ passed failed skipped <<< "$result_line"
fi

printf '\n# 6. Repository SKILL.md quality checker\n'
QUALITY="$REPO_ROOT/scripts/check_skill_quality.sh"
if [ -f "$QUALITY" ]; then
  if quality_out="$(NODE_BIN="$NODE_BIN" bash "$QUALITY" "$SKILL_DIR/SKILL.md" 2>&1)"; then
    printf 'PASS  check_skill_quality.sh passes for SKILL.md\n'
    passed=$((passed + 1))
  else
    printf 'FAIL  check_skill_quality.sh passes for SKILL.md\n' >&2
    printf '%s\n' "$quality_out" | sed 's/^/      /' >&2
    failed=$((failed + 1))
  fi
else
  printf 'SKIP  check_skill_quality.sh (not found outside the repository)\n'
  skipped=$((skipped + 1))
fi

printf '\nRESULT  passed=%s failed=%s skipped=%s (%ss)\n' "$passed" "$failed" "$skipped" "$(( $(date +%s) - started ))"
[ "$failed" -eq 0 ]
