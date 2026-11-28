#!/usr/bin/env bash
# Runs Biome on the edited file only. See planning/03-tech-stack.md section 7.
set -uo pipefail
file="$(cat | jq -r '.tool_input.file_path // empty')"
cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0
[ -f node_modules/.bin/biome ] || exit 0
[ -n "$file" ] && [ -f "$file" ] || exit 0
case "$file" in
  *.ts|*.tsx|*.js|*.jsx|*.mjs|*.cjs|*.json|*.css) ;;
  *) exit 0 ;;
esac
if ! out="$(node_modules/.bin/biome check --write --no-errors-on-unmatched "$file" 2>&1)"; then
  printf 'Biome found problems in %s:\n%s\n' "$file" "$out" >&2
  exit 2
fi
exit 0
