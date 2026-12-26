#!/usr/bin/env bash
set -euo pipefail

DIR="$(cd "$(dirname "$0")" && pwd)"
PORT="${1:-8088}"
BIND="${2:-0.0.0.0}"

# Find a clean LAN IP for opening from another device over SSH / local network
LAN_IP=""
if command -v ipconfig >/dev/null 2>&1; then
  LAN_IP="$(ipconfig getifaddr en0 2>/dev/null || ipconfig getifaddr en1 2>/dev/null || true)"
fi

echo "✦ ANTIGRAVITY // SOLSTICE Observatory Server"
echo "  Local:   http://127.0.0.1:${PORT}/"
if [ -n "$LAN_IP" ]; then
  echo "  Network: http://${LAN_IP}:${PORT}/"
fi
echo "  Press Ctrl+C to stop."

# Only auto-open browser when running in a local macOS GUI session (not over SSH)
if [ -z "${SSH_CONNECTION:-}${SSH_TTY:-}" ] && command -v open >/dev/null 2>&1; then
  (sleep 0.6 && open "http://127.0.0.1:${PORT}/" >/dev/null 2>&1 || true) &
fi

cd "$DIR"
exec python3 -m http.server "$PORT" --bind "$BIND"
