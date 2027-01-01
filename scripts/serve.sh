#!/usr/bin/env bash
# Serve the benchmark workspace locally (from repository root).
# Usage: scripts/serve.sh [port]
PORT="${1:-8931}"
cd "$(dirname "$0")/.."
echo "Serving $(pwd) at http://127.0.0.1:${PORT}"
echo "  Game:       http://127.0.0.1:${PORT}/game/index.html"
echo "  Babylon:    http://127.0.0.1:${PORT}/engines/babylon/index.html"
echo "  PlayCanvas: http://127.0.0.1:${PORT}/engines/playcanvas/index.html"
python3 -m http.server "${PORT}" --bind 127.0.0.1
