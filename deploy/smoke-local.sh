#!/usr/bin/env bash
# Build and boot deploy/compose.ci.yml, check API and SPA, then tear down.
set -euo pipefail

cd "$(dirname "$0")"

COMPOSE=(docker compose -p t2p-smoke -f compose.ci.yml)
trap '"${COMPOSE[@]}" down -v' EXIT

"${COMPOSE[@]}" up -d --build --wait --wait-timeout 300

curl -fsS http://localhost:18000/ >/dev/null

html=$(curl -fsS http://localhost:18080/)
grep -q '<div id="root"' <<<"$html"

# SPA deep link must fall back to index.html
deep=$(curl -fsS http://localhost:18080/buy/1)
grep -q '<div id="root"' <<<"$deep"

echo "SMOKE OK"
