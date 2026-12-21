#!/usr/bin/env bash
# Runs fast unit tests when a turn ends. See AGENTS.md "Definition of done".
set -uo pipefail
input="$(cat)"
[ "$(printf '%s' "$input" | jq -r '.stop_hook_active // false')" = "true" ] && exit 0
cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0
[ -f package.json ] && [ -d node_modules ] || exit 0
jq -e '.scripts.test' package.json >/dev/null 2>&1 || exit 0
run_limited() {
  if command -v timeout >/dev/null 2>&1; then timeout 45 "$@"
  elif command -v gtimeout >/dev/null 2>&1; then gtimeout 45 "$@"
  else perl -e 'alarm shift; exec @ARGV' 45 "$@"
  fi
}
if ! out="$(run_limited npm test --silent 2>&1)"; then
  printf 'Unit tests failing:\n%s\n' "$(printf '%s' "$out" | tail -40)" >&2
  exit 2
fi
exit 0
