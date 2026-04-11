#!/usr/bin/env bash
set -euo pipefail

# Runs ESLint with --fix on the edited file when it lives under this frontend tree.
# Cursor invokes hook commands with a JSON payload on stdin (see Cursor Hooks docs).

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
FRONTEND_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"

INPUT="$(cat || true)"
[[ -z "$INPUT" ]] && exit 0

FILE_PATH="$(printf '%s' "$INPUT" | node -e "
const fs = require('fs');
const raw = fs.readFileSync(0, 'utf8').trim();
if (!raw) process.exit(0);
let data;
try { data = JSON.parse(raw); } catch { process.exit(0); }
let p = data.file_path || data.filePath;
if (!p && Array.isArray(data.file_paths) && data.file_paths.length) p = data.file_paths[0];
if (!p && Array.isArray(data.files) && data.files.length) p = data.files[0];
process.stdout.write(p || '');
")"

[[ -z "$FILE_PATH" ]] && exit 0

case "$FILE_PATH" in
"$FRONTEND_ROOT"/*) ;;
*) exit 0 ;;
esac

case "$FILE_PATH" in
*.ts|*.tsx|*.js|*.jsx|*.mjs|*.cjs) ;;
*) exit 0 ;;
esac

# Find the nearest directory with eslint.config.js or package.json
CURRENT_DIR="$(dirname "$FILE_PATH")"
while [[ "$CURRENT_DIR" != "/" && "$CURRENT_DIR" != "$FRONTEND_ROOT" ]]; do
  if [[ -f "$CURRENT_DIR/eslint.config.js" ]] || [[ -f "$CURRENT_DIR/package.json" ]]; then
    break
  fi
  CURRENT_DIR="$(dirname "$CURRENT_DIR")"
done

cd "$CURRENT_DIR"

# Run ESLint fix using local binary if available, otherwise npx
if [[ -f "$FRONTEND_ROOT/node_modules/.bin/eslint" ]]; then
  "$FRONTEND_ROOT/node_modules/.bin/eslint" --fix "$FILE_PATH" > /tmp/cursor-hook.log 2>&1 || true
else
  npx eslint --fix "$FILE_PATH" > /tmp/cursor-hook.log 2>&1 || true
fi

# Run Prettier using local binary if available, otherwise npx
if [[ -f "$FRONTEND_ROOT/node_modules/.bin/prettier" ]]; then
  "$FRONTEND_ROOT/node_modules/.bin/prettier" --write "$FILE_PATH" >> /tmp/cursor-hook.log 2>&1 || true
else
  npx prettier --write "$FILE_PATH" >> /tmp/cursor-hook.log 2>&1 || true
fi
exit 0
