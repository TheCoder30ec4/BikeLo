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
COOLIFY="${COOLIFY_BIN:-$HOME/.local/bin/coolify}"

mkdir -p "$STATE_DIR"
exec 9>"$STATE_DIR/autodeploy.lock"
flock -n 9 || exit 0
exec >>"$STATE_DIR/autodeploy.log" 2>&1

sha=$(git ls-remote "$REPO_URL" refs/heads/develop | cut -f1)
[ -n "$sha" ] || { echo "$(date -Is) ls-remote failed"; exit 1; }
last=$(cat "$STATE_DIR/staging.sha" 2>/dev/null || true)
[ "$sha" = "$last" ] && exit 0

echo "$(date -Is) develop ${last:0:7} -> ${sha:0:7}: deploying"
"$COOLIFY" deploy uuid "$API_UUID" >/dev/null
"$COOLIFY" deploy uuid "$WEB_UUID" >/dev/null

# Coolify builds from the branch head; wait for the new api container, then health.
for _ in $(seq 1 60); do
  sleep 10
  running=$(docker ps --filter "name=^${API_UUID}" --format '{{.Image}}' | head -1)
  if [ "${running##*:}" = "$sha" ] && curl -fsS -m 5 "$HEALTH_URL" >/dev/null; then
    echo "$sha" >"$STATE_DIR/staging.sha"
    echo "$(date -Is) deployed ${sha:0:7}, healthz ok"
    exit 0
  fi
done
echo "$(date -Is) deploy of ${sha:0:7} not healthy after 10 min; will retry next run"
exit 1
