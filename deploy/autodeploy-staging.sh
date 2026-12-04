#!/usr/bin/env bash
# Deploy staging (api + web) when origin/develop moves. Run from the owner's crontab:
#   */2 * * * * $HOME/.local/bin/2trueprice-autodeploy-staging   (installed copy, see deploy/coolify.md)
# Outbound only: no runner, no webhook, no token outside this machine.
set -euo pipefail

STATE_DIR="${XDG_STATE_HOME:-$HOME/.local/state}/2trueprice"
REPO_URL="https://github.com/TheCoder30ec4/BikeLo.git"
API_UUID=qz5ym2xfl2tlwu5xfqdwgemq
WEB_UUID=bgt1nledqbxhmzjcpxzwu05m
HEALTH_URL=http://api-staging.100.64.188.35.sslip.io/healthz
WEB_URL=http://staging.100.64.188.35.sslip.io/
COOLIFY="${COOLIFY_BIN:-$HOME/.local/bin/coolify}"

mkdir -p "$STATE_DIR"
exec 9>"$STATE_DIR/autodeploy.lock"
flock -n 9 || exit 0
exec >>"$STATE_DIR/autodeploy.log" 2>&1

sha=$(git ls-remote "$REPO_URL" refs/heads/develop | cut -f1 || true)
[ -n "$sha" ] || { echo "$(date -Is) ls-remote failed"; exit 1; }
last=$(cat "$STATE_DIR/staging.sha" 2>/dev/null || true)
[ "$sha" = "$last" ] && exit 0

# A sha that failed is retried at most every 30 min, so a broken develop
# doesn't rebuild on the production host every few minutes.
read -r failed_sha failed_at <"$STATE_DIR/failed" 2>/dev/null || true
if [ "${failed_sha:-}" = "$sha" ] && [ $(( $(date +%s) - ${failed_at:-0} )) -lt 1800 ]; then
  exit 0
fi

image_sha() { docker ps --filter "name=^$1" --format '{{.Image}}' | head -1 | sed 's/.*://'; }

echo "$(date -Is) develop ${last:0:7} -> ${sha:0:7}: deploying"
"$COOLIFY" deploy uuid "$API_UUID" >/dev/null
"$COOLIFY" deploy uuid "$WEB_UUID" >/dev/null

# Coolify builds from the branch head; wait until BOTH containers run the new
# image and both answer, then record the sha.
for _ in $(seq 1 90); do
  sleep 10
  if [ "$(image_sha "$API_UUID")" = "$sha" ] && [ "$(image_sha "$WEB_UUID")" = "$sha" ] \
      && curl -fsS -m 5 "$HEALTH_URL" >/dev/null && curl -fsS -m 5 -o /dev/null "$WEB_URL"; then
    echo "$sha" >"$STATE_DIR/staging.sha"
    rm -f "$STATE_DIR/failed"
    echo "$(date -Is) deployed ${sha:0:7} (api + web), healthy"
    exit 0
  fi
done
echo "$sha $(date +%s)" >"$STATE_DIR/failed"
echo "$(date -Is) deploy of ${sha:0:7} not healthy after 15 min; retrying in 30 min"
exit 1
