#!/usr/bin/env bash
# Blocks edits to expected results in planning/04-test-spec.md. See AGENTS.md "Hard rules".
set -euo pipefail
input="$(cat)"
file="$(printf '%s' "$input" | jq -r '.tool_input.file_path // empty')"
case "$file" in
  */planning/04-test-spec.md)
    tool="$(printf '%s' "$input" | jq -r '.tool_name')"
    if [ "$tool" = "Write" ] && [ ! -f "$file" ]; then
      exit 0
    fi
    if [ "$tool" = "Write" ]; then
      echo "Blocked: rewriting planning/04-test-spec.md is not allowed. Only tick Status boxes with Edit; propose test changes to the owner." >&2
      exit 2
    fi
    old="$(printf '%s' "$input" | jq -r '.tool_input.old_string // empty')"
    new="$(printf '%s' "$input" | jq -r '.tool_input.new_string // empty')"
    if printf '%s' "$old" | grep -Eq '^Status: ' && printf '%s' "$new" | grep -Eq '^Status: ' && [ "$(printf '%s' "$old" | wc -l)" -eq 0 ] && [ "$(printf '%s' "$new" | wc -l)" -eq 0 ]; then
      exit 0
    fi
    strip() { printf '%s' "$1" | sed -e 's/\[ \]/[_]/g' -e 's/\[x\]/[_]/g'; }
    if [ "$(strip "$old")" != "$(strip "$new")" ]; then
      echo "Blocked: only Status checkboxes ([ ] to [x]) may change in planning/04-test-spec.md. Propose other changes to the owner." >&2
      exit 2
    fi
    ;;
esac
exit 0
