#!/usr/bin/env bash
# Blocks staging or committing .env files other than .env.example. See AGENTS.md "Git workflow".
set -euo pipefail
cmd="$(cat | jq -r '.tool_input.command // empty')"
if printf '%s' "$cmd" | grep -Eq 'git (add|commit)'; then
  if printf '%s' "$cmd" | grep -Eq '(^|[ /])\.env([.][A-Za-z0-9_-]+)?( |$)' && ! printf '%s' "$cmd" | grep -Eq '\.env\.example'; then
    echo "Blocked: never stage or commit .env files (only .env.example)." >&2
    exit 2
  fi
  if printf '%s' "$cmd" | grep -Eq 'git add (-f|--force)'; then
    echo "Blocked: git add --force can bypass .gitignore for .env files." >&2
    exit 2
  fi
fi
exit 0
