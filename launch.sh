#!/usr/bin/env bash
set -euo pipefail

DIR="$(cd "$(dirname "$0")" && pwd)"
PORT="${1:-8088}"

echo "✦ Launching ANTIGRAVITY // SOLSTICE at http://127.0.0.1:${PORT}"
echo "  Press Ctrl+C to stop the local observatory server."

(sleep 0.6 && open "http://127.0.0.1:${PORT}/") &
cd "$DIR"
exec python3 -m http.server "$PORT" --bind 127.0.0.1
