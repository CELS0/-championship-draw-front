#!/usr/bin/env bash
# Stop hook: typecheck the project; if it fails, block once so Claude sees and fixes the errors.
input=$(cat)
cd "${CLAUDE_PROJECT_DIR:-$(dirname "$0")/../..}" || exit 0
[ -d node_modules ] || exit 0
# Avoid loops: if we already blocked once this stop, let Claude stop.
[ "$(printf '%s' "$input" | jq -r '.stop_hook_active // false')" = "true" ] && exit 0
export NVM_DIR="$HOME/.nvm"; [ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh" && nvm use >/dev/null 2>&1
out=$(npx --no-install tsc --noEmit 2>&1) && exit 0
jq -n --arg r "TypeScript errors (npx tsc --noEmit):
$(printf '%s' "$out" | head -40)" '{decision:"block", reason:$r}'
