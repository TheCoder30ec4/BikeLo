#!/usr/bin/env bash
# Smoke test for Coolify staging. Retries each check for ~2 min.
set -euo pipefail
. "$(dirname "$0")/coolify.env"

check() { # name url expected-substring
  for _ in $(seq 1 24); do
    if curl -fsS --max-time 10 "$2" 2>/dev/null | grep -q -- "$3"; then echo "ok: $1"; return 0; fi
    sleep 5
  done
  echo "FAIL: $1 ($2 did not contain '$3')" >&2; exit 1
}

check "api healthz"      "$STAGING_API_URL/healthz" '"ok"'
check "web index"        "$STAGING_WEB_URL/"        '<div id="root"'
check "web SPA deeplink" "$STAGING_WEB_URL/buy/1"   '<div id="root"'
echo "STAGING SMOKE OK"
