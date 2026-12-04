#!/usr/bin/env bash
# Read-only check of the Coolify production env. Prints names only, never values.
set -euo pipefail
cd "$(dirname "$0")"
# shellcheck disable=SC1091
. ./coolify.env

fail=0
ok() { echo "ok   $1"; }
bad() { echo "FAIL $1"; fail=1; }

apps=$(coolify app list --format json | jq -r '.[].uuid')
for u in "$COOLIFY_PROD_API_UUID" "$COOLIFY_PROD_WEB_UUID"; do
  if grep -qx "$u" <<<"$apps"; then ok "app $u exists"; else bad "app $u missing"; fi
done

db=$(coolify database get "$COOLIFY_PROD_DB_UUID" --format json)
if [ "$(jq -r '.uuid' <<<"$db")" = "$COOLIFY_PROD_DB_UUID" ]; then ok "db exists"; else bad "db missing"; fi
if [ "$(jq -r '.is_public' <<<"$db")" = "false" ]; then ok "db not public"; else bad "db is public"; fi

keys=$(coolify app env list "$COOLIFY_PROD_API_UUID" --format json | jq -r '.[].key')
for k in DATABASE_URL JWT_SECRET_KEY DEPLOYMENT CORS_ORIGINS; do
  if grep -qx "$k" <<<"$keys"; then ok "api env $k"; else bad "api env $k missing"; fi
done

exit "$fail"
