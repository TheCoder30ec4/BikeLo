# Delivery contract (M1)

How code moves from a branch to production for 2TruePrice (repo `TheCoder30ec4/BikeLo`). Workflows (`.github/**`, owned by release), Dockerfiles and Coolify provisioning (`deploy/**`, owned by platform) must match this file.

## 1. Branch model

| Branch | Role | Protection |
|---|---|---|
| `main` | Production. Every push deploys to Coolify `production` after approval. | Protected: PR only, no force-push, no deletion. Required checks: `ci`, `codeql`. 1 approving review by `TheCoder30ec4`. Linear history (squash or rebase). |
| `develop` | Staging, the **default branch**, and the base for every PR (including orchestrator PRs). Every push deploys to Coolify `staging`. | Protected: PR only, no force-push. Required checks: `ci`, `codeql`, `orch/review` (the orchestrator review status on orch PRs). |
| `feature/<slug>` | New functionality | Branched from `develop`, PR to `develop` |
| `fix/<slug>` | Bug fix | Branched from `develop`, PR to `develop` |
| `chore/<slug>` | Tooling, deps, docs | Branched from `develop`, PR to `develop` |
| `hotfix/<slug>` | Urgent production fix | Branched from `main`, PR to `main`, then **back-merge** `main` to `develop` with a PR |
| `orch/<run>/<task>` | Orchestrator agent branches | Branched from `develop`, PR to `develop` |

- **Release:** open a PR from `develop` to `main` titled `release: vX.Y.Z` (or a date). Merging it triggers the production deploy, which waits for approval.
- **Commits:** follow [Conventional Commits](https://www.conventionalcommits.org/), using `feat:`, `fix:`, `chore:`, `docs:`, `refactor:`, `test:`, `ci:`, `perf:` and `build:`, with an optional scope such as `fix(api): ...`. PR titles follow the same format because squash merges use the title.
- Never push directly to `main` or `develop`. Never force-push shared branches.

## 2. CI (`.github/workflows/ci.yml`)

Triggers are `pull_request` (any base) and `push` to `develop`/`main`. The required status check is named **`ci`**. It is either a final aggregate job called `ci` that `needs:` all the jobs below, or the workflow's single job.

| Job | Steps |
|---|---|
| `backend` | Python 3.12, install from the uv lock (or requirements), `ruff check`, `bandit -r Backend -x Backend/tests`, `pip-audit`, `pytest` against a `postgres:16` service container (env in env.md §3) |
| `frontend` | Node 22 (LTS), `npm ci`, `npm run lint` (eslint), `tsc --noEmit` (or `npm run typecheck`), `npm test` (vitest), `npm run build` with `VITE_API_URL=http://localhost:8000` |
| `docker` | `docker build Backend` and `docker build --build-arg VITE_API_URL=http://localhost:8000 Bike-Lo` (no push) |
| `ci` | `needs: [backend, frontend, docker]`, so it passes only if all of them pass |

Other checks:
- **`codeql`** (`codeql.yml`): languages `python` and `javascript-typescript`, on PRs, on pushes to `develop`/`main`, and weekly. This is a required check.
- **Dependabot** (`dependabot.yml`): `pip` (Backend), `npm` (Bike-Lo), `github-actions` and `docker`, weekly, targeting `develop`.
- **`orch/review`**: a commit status posted by the orchestrator reviewer on `orch/*` PRs. It is required on `develop`.

## 3. CD

Coolify apps have **auto-deploy on push disabled**. Deploys are triggered only by GitHub Actions, so the result is gated and observable.

### Staging (`.github/workflows/deploy-staging.yml`)
1. Trigger: `push` to `develop` (the merged PR), plus `workflow_dispatch`. `concurrency: deploy-staging`, so a newer run cancels the pending one.
2. `environment: staging` (no approval).
3. Deploy the api first, then the web app:
   `curl -fsS -H "Authorization: Bearer $COOLIFY_TOKEN" "$COOLIFY_URL/api/v1/deploy?uuid=$COOLIFY_STAGING_API_UUID&force=false"` (and the same for `COOLIFY_STAGING_WEB_UUID`).
4. Wait and poll until the deployment finishes. Either poll `GET $COOLIFY_URL/api/v1/deployments/{deployment_uuid}` until `finished` or `failed` (timeout 15 min), or retry the smoke test with backoff for up to 10 min.
5. **Smoke** (`deploy/staging-smoke.sh`, by platform):
   - `curl -fsS $STAGING_API_URL/healthz` returns `{"status":"ok","db":"ok"}`
   - `curl -fsS $STAGING_API_URL/bikes/` returns 200 with a JSON array (public catalog)
   - `curl -fsS $STAGING_WEB_URL/` returns 200 HTML
   - `curl -fsS $STAGING_WEB_URL/bikes` returns 200 (SPA fallback)
   - `curl -s -o /dev/null -w '%{http_code}' $STAGING_API_URL/static/sell_bikes/1/x.pdf` returns `404` (documents are not public)
6. The job fails if any step fails. The failed run is the alert.

### Production (`.github/workflows/deploy-production.yml`)
1. Trigger: `push` to `main` (the merged release or hotfix PR), plus `workflow_dispatch`. `concurrency: deploy-production`, and the run does **not** cancel in progress.
2. `environment: production`, with required reviewer **`TheCoder30ec4`** and deployment branches limited to `main`. The run waits for manual approval.
3. After approval it runs the same deploy and smoke steps as staging, using `COOLIFY_PROD_API_UUID`, `COOLIFY_PROD_WEB_UUID`, `PROD_API_URL` and `PROD_WEB_URL`.
4. In M1 the production apps may not exist yet (they are provisioned in M3). The workflow must then fail clearly ("COOLIFY_PROD_* not configured") instead of deploying anywhere else.

## 4. Coolify resources

| Resource | Details |
|---|---|
| Project | `2trueprice` |
| Environments | `staging` and `production` (identical topology) |
| `api` app | Build pack: Dockerfile at `Backend/Dockerfile`, base dir `/Backend`. Branch: `develop` (staging) or `main` (production). Port 8000. Health check `GET /healthz` expecting 200, interval 30s. Runtime env from env.md §1. Persistent volume **`/app/uploads`** (named volume `2trueprice-<env>-uploads`). Runs as non-root (uid 1000), and the volume must be writable by that uid. Domain: Coolify-generated `sslip.io` URL first, `api.2trueprice.com` later (M3). |
| `web` app | Build pack: Dockerfile at `Bike-Lo/Dockerfile`, base dir `/Bike-Lo`. Same branch mapping as api. Multi-stage `vite build` into a static server with SPA fallback (any unknown path serves `/index.html`; `/assets/*` gets long cache headers). Port 80 (or 8080 if non-root). Build arg `VITE_API_URL`. Health check `GET /` expecting 200. Domain: generated `sslip.io` URL first, `2trueprice.com` and `www.2trueprice.com` later. |
| `db` | Coolify-managed **PostgreSQL 16**. **No public port** (only the internal Docker network). Scheduled backup **daily** (for example 03:00 UTC) with 7-day retention (14 days in production), to S3-compatible storage when configured, otherwise local. The api reaches it via the internal `DATABASE_URL`. |
| Proxy | Coolify's Caddy proxy with Let's Encrypt. TLS terminates at the proxy, and the api trusts `X-Forwarded-For` via `FORWARDED_ALLOW_IPS`. |

Coolify UUIDs and generated URLs are recorded in `deploy/coolify.md` and `deploy/coolify.env` (no secrets) by platform/T10, and mirrored into the GitHub variables listed in env.md §3.

## 5. Health endpoints

| Service | Endpoint | Healthy | Used by |
|---|---|---|---|
| api | `GET /healthz` (no auth, no rate limit) | `200 {"status":"ok","db":"ok"}` | Coolify health check, smoke |
| api | DB down | `503 {"status":"degraded","db":"error"}` | Coolify marks the container unhealthy |
| web | `GET /` | 200 HTML | Coolify health check, smoke |

## 6. Rollback

1. **Fast path:** in Coolify, open the app, go to Deployments, and **Redeploy** the previous successful deployment (its image is still cached). Do api and web separately as needed.
2. **Code path:** open a `revert:` PR for the offending merge into `develop` (staging), then cut a release PR, or use a `hotfix/*` PR to `main` for production urgency.
3. **Database:** migrations in M1 are additive only (`init_db` / `create_all` plus `migrate.py`), so a rollback never requires a schema downgrade. For data loss, restore the latest daily Coolify backup into a new database, check it, then switch `DATABASE_URL`.
4. Uploaded files live on the persistent volume and survive redeploys and rollbacks.

## 7. Contract change process

`docs/contracts/**` is owned by architect. Any agent that needs a contract change asks for it in its report's `issues`. Implementations must not drift from `openapi.json`, `env.md` or this file.
