#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

if [ -z "${TEST_DATABASE_URL:-}" ]; then
  name="t2p-test-db-$$"
  port=$(python3 -c 'import socket; s=socket.socket(); s.bind(("127.0.0.1",0)); print(s.getsockname()[1])')
  trap 'docker rm -f "$name" >/dev/null 2>&1 || true' EXIT
  docker run -d --name "$name" -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=test \
    -p "127.0.0.1:${port}:5432" postgres:16 >/dev/null
  ready=0
  for _ in $(seq 1 60); do
    # pg_isready can pass during the init-time restart; require a real query over TCP
    if docker exec "$name" psql -U postgres -h 127.0.0.1 -d test -c 'select 1' >/dev/null 2>&1; then
      ready=1
      break
    fi
    sleep 1
  done
  [ "$ready" = 1 ] || { echo "postgres did not become ready" >&2; exit 1; }
  docker exec "$name" pg_isready -U postgres -d test >/dev/null
  export TEST_DATABASE_URL="postgresql://postgres:postgres@127.0.0.1:${port}/test"
fi

uv run pytest "$@"
