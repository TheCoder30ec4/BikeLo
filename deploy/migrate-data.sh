#!/usr/bin/env bash
# Copy data (Postgres + uploads) from the OLD compose stack to a Coolify target.
# Usage: migrate-data.sh --target staging|production [--yes] [--check]
# Source is only ever read (pg_dump, read-only volume mount). Never prints secrets.
set -euo pipefail

SRC_DB_CONTAINER=backend-postgres-1
SRC_VOLUME=backend_uploads
APP_UID_GID=10001:10001 # Backend/Dockerfile: groupadd/useradd 10001, USER app
TABLES="users bikes bike_images sell_bikes sell_listings spare_parts spare_part_images"
COOLIFY="${COOLIFY_BIN:-$HOME/.local/bin/coolify}"

TARGET="" YES=0 CHECK=0
while [ $# -gt 0 ]; do
  case "$1" in
    --target) TARGET="${2:-}"; shift ;;
    --yes) YES=1 ;;
    --check) CHECK=1 ;;
    *) echo "unknown arg: $1" >&2; exit 2 ;;
  esac
  shift
done

# Fallback map; deploy/coolify.env overrides when it has the keys.
case "$TARGET" in
  staging)
    DB_UUID=kcuiypkc35gdeh1eqgclkso6; API_UUID=qz5ym2xfl2tlwu5xfqdwgemq
    TGT_VOLUME=qz5ym2xfl2tlwu5xfqdwgemq-2trueprice-staging-uploads
    API_URL=http://api-staging.100.64.188.35.sslip.io ;;
  production)
    DB_UUID=m5pggnldrrezje5ympzefxof; API_UUID=buzd5kdm4jirw2bjjtulnmtc
    TGT_VOLUME=buzd5kdm4jirw2bjjtulnmtc-2trueprice-prod-uploads
    API_URL=http://api-prod.100.64.188.35.sslip.io ;;
  *) echo "need --target staging|production" >&2; exit 2 ;;
esac
# coolify.env prefixes: STAGING_*, PROD_*
if [ "$TARGET" = production ]; then P=PROD; else P=STAGING; fi
ENV_FILE="$(dirname "$0")/coolify.env"
v() { grep -E "^$1=" "$ENV_FILE" 2>/dev/null | head -1 | cut -d= -f2- || true; }
if [ -f "$ENV_FILE" ]; then
  x=$(v "COOLIFY_${P}_DB_UUID"); [ -n "$x" ] && DB_UUID=$x
  x=$(v "COOLIFY_${P}_API_UUID"); [ -n "$x" ] && API_UUID=$x
  x=$(v "TAILSCALE_${P}_API_URL"); [ -n "$x" ] && API_URL=$x
  if [ -z "$API_URL" ]; then API_URL=$(v "${P}_API_URL"); fi
fi
[ -n "$API_URL" ] || { echo "no API URL for $TARGET (set ${P}_API_URL in coolify.env)" >&2; exit 2; }
# Coolify creates the uploads volume on first deploy; refuse rather than let docker auto-create a wrong one.
for vol in "$SRC_VOLUME" "$TGT_VOLUME"; do
  docker volume inspect "$vol" >/dev/null 2>&1 || { echo "volume $vol not found (deploy the target app once first)" >&2; exit 2; }
done
if [ "$YES" -eq 0 ] && [ "$CHECK" -eq 0 ]; then
  echo "refusing: pass --yes to copy (destroys target data) or --check" >&2; exit 2
fi

api_ctr() { docker ps --format '{{.Names}}' | grep "^${API_UUID}" | head -1 || true; }
src_sql() { docker exec -i "$SRC_DB_CONTAINER" sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -At' <<<"$1"; }
tgt_sql() { docker exec -i "$DB_UUID" sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -At' <<<"$1"; }
count_files() { docker run --rm -v "$1:/u:ro" alpine sh -c 'find /u -type f | wc -l'; }

wait_health() {
  local body
  for _ in $(seq 1 36); do
    body=$(curl -fsS "$API_URL/healthz" 2>/dev/null || true)
    if [[ "$body" == *'"status":"ok"'* ]]; then return 0; fi
    sleep 5
  done
  echo "healthz did not return ok in 3 min" >&2; return 1
}

check() {
  local fail=0 t s g a b n u c full ctr
  for t in $TABLES; do
    s=$(src_sql "SELECT count(*) FROM $t"); g=$(tgt_sql "SELECT count(*) FROM $t" 2>&1 || true)
    if [ "$s" = "$g" ]; then echo "OK   $t: $s"; else echo "FAIL $t: src=$s tgt=$g"; fail=1; fi
  done
  a=$(count_files "$SRC_VOLUME"); b=$(count_files "$TGT_VOLUME")
  if [ "$a" = "$b" ]; then echo "OK   uploads files: $a"; else echo "FAIL uploads files: src=$a tgt=$b"; fail=1; fi
  # GET /bikes/ returns a plain list, not paginated.
  s=$(src_sql "SELECT count(*) FROM bikes")
  n=$(curl -fsS "$API_URL/bikes/" | python3 -c 'import json,sys; print(len(json.load(sys.stdin)))' 2>/dev/null || echo err)
  if [ "$s" = "$n" ]; then echo "OK   GET /bikes/: $n items"; else echo "FAIL GET /bikes/: got=$n want=$s"; fail=1; fi
  u=$(tgt_sql "SELECT url FROM bike_images ORDER BY id LIMIT 1")
  if [ -z "$u" ]; then echo "FAIL no bike image url in DB"; fail=1
  else
    case "$u" in http*) full=$u ;; *) full="$API_URL$u" ;; esac
    c=$(curl -s -o /dev/null -w '%{http_code}' "$full" || true)
    if [ "$c" = 200 ]; then echo "OK   image $u -> 200"; else echo "FAIL image $u -> $c"; fail=1; fi
  fi
  ctr=$(api_ctr)
  echo "INFO alembic check (not a failure):"
  if [ -n "$ctr" ]; then
    docker exec "$ctr" sh -c 'cd /app && PATH=/app/.venv/bin:$PATH alembic check' 2>&1 | tail -15 | sed 's/^/INFO   /' || true
  else echo "INFO   api container not found"; fi
  if [ "$fail" -eq 0 ]; then echo "CHECK PASSED"; else echo "CHECK FAILED"; fi
  return "$fail"
}

if [ "$YES" -eq 1 ]; then
  tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
  echo "1/6 dump source"
  docker exec "$SRC_DB_CONTAINER" sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc --no-owner --no-acl' >"$tmp/db.dump"
  [ -s "$tmp/db.dump" ] || { echo "empty dump" >&2; exit 1; }
  echo "2/6 stop target api"
  "$COOLIFY" app stop "$API_UUID" >/dev/null
  while [ -n "$(api_ctr)" ]; do sleep 2; done
  echo "3/6 restore"
  tgt_sql 'DROP SCHEMA public CASCADE; CREATE SCHEMA public;' >/dev/null
  docker exec -i "$DB_UUID" sh -c 'pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --no-owner --no-acl' <"$tmp/db.dump"
  echo "4/6 truncate tokens"
  tgt_sql 'TRUNCATE refresh_tokens' >/dev/null
  if [ "$(tgt_sql "SELECT to_regclass('public.otp_codes') IS NOT NULL")" = t ]; then tgt_sql 'TRUNCATE otp_codes' >/dev/null; fi
  echo "5/6 copy uploads"
  docker run --rm -v "$SRC_VOLUME:/src:ro" -v "$TGT_VOLUME:/dst" alpine \
    sh -c "cp -a /src/. /dst/ && chown -R $APP_UID_GID /dst"
  echo "6/6 start api"
  "$COOLIFY" app start "$API_UUID" >/dev/null
  wait_health
fi
check
