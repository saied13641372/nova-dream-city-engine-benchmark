#!/usr/bin/env bash
# Serve the benchmark workspace locally using the dependency-free Node server.
# Usage: scripts/serve.sh [port]
# Stop with Ctrl+C. Python is no longer required.
PORT="${1:-8931}"
cd "$(dirname "$0")/.."
exec node scripts/serve_static.js "${PORT}" --host 127.0.0.1
