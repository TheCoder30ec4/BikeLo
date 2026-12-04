# Production cutover runbook

Old stack (`backend-*`) is never modified by the script: read-only dump and read-only volume mount.

1. **Announce** a maintenance window to users.
2. **Freeze the old site** (USER does this): stop write traffic on the old backend (maintenance page or stop the nginx/cloudflared ingress). Do not stop `backend-postgres-1`; the dump needs it.
3. **Final copy**: `bash deploy/migrate-data.sh --target production --yes`
   (dumps old DB, stops prod api, replaces prod DB, copies uploads, restarts api, runs the check).
4. **Verify**: `bash deploy/migrate-data.sh --target production --check` must print `CHECK PASSED`.
   The `INFO alembic check` lines are drift hints only.
5. **Smoke** the prod web and API URLs: `/healthz`, `/bikes/`, one image, login, one admin action.
6. **Switch DNS/ingress** to the Coolify prod URLs.
7. **Rollback**: point DNS/ingress back at the old stack and unfreeze it. It is untouched. Any writes made on prod after the switch are not copied back.

Note: refresh tokens and OTP codes are truncated, so all users must log in again.
