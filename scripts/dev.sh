#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"

if ! mysqladmin ping -h127.0.0.1 -utipit -ptipit_secret --silent 2>/dev/null; then
  echo "Starting MySQL via docker compose (if available)..."
  (cd "$ROOT" && docker compose up -d mysql) || true
fi

cd "$ROOT/backend"
# shellcheck disable=SC1091
source .venv/bin/activate
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
