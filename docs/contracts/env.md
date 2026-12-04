# Environment contract (M1)

Source of truth for every environment variable used by `api` (Backend/), `web` (Bike-Lo/) and CI/CD. Values here are **examples only** and are never real secrets.

Environments: **local** (developer machine, `.env` files), **ci** (GitHub Actions `ci.yml`), **staging** (Coolify env `staging`, deployed from `develop`), **production** (Coolify env `production`, deployed from `main`).

Domains are **not hardcoded** anywhere. Staging and production first run on the Coolify-generated `sslip.io` URLs (for example `http://<uuid>.<server-ip>.sslip.io`). Custom domains (`2trueprice.com`, `api.2trueprice.com`, plus their staging equivalents) are attached in M3, and only the URL-valued variables below change when they are.

Legend for "where set":
- **Coolify env**: Coolify application environment variable (runtime). Mark it "Is secret" when Secret = yes.
- **Coolify build arg**: Coolify environment variable with "Build Variable" checked. Passed to `docker build --build-arg`.
- **GH secret**: GitHub Actions secret, at the repo level or scoped to the `staging` / `production` environment.
- **GH variable**: GitHub Actions variable (`vars.*`), scoped the same way.
- **.env**: local file. It is never committed. `Backend/.env.example` and `Bike-Lo/.env.example` list the keys.

## 1. api (Backend/)

All variables are read in `Backend/config.py` (`Settings`), except where noted.

| Name | Required | Default in code | Example | Secret | local | ci | staging | production | Notes |
|---|---|---|---|---|---|---|---|---|---|
| `DATABASE_URL` | yes | none (startup fails if empty) | `postgresql://app:pw@localhost:5432/bikelo` | yes | .env | job env (Postgres service `postgresql://postgres:postgres@localhost:5432/test`) | Coolify env (internal URL of the managed Postgres 16, Docker network host) | Coolify env | DB must have no public port. |
| `DB_USER` / `DB_PASSWORD` / `DB_HOST` / `DB_PORT` / `DB_NAME` (also `POSTGRES_*`) | no | none | `app` / `pw` / `db` / `5432` / `bikelo` | password yes | optional | not set | not set | not set | Legacy fallback in `Backend/DataBase/core.py`. It is only used when `DATABASE_URL` is empty, which config.py already rejects. Do not set in Coolify. |
| `JWT_SECRET_KEY` | yes | `change-me-in-production` (the startup check rejects it) | `openssl rand -hex 32` output | yes | .env | job env (random per run) | Coolify env | Coolify env (different from staging) | `validate_runtime_settings()` refuses an empty value or the default value. |
| `JWT_ALGORITHM` | no | `HS256` | `HS256` | no | - | - | - | - | Leave at the default. |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | no | `60` | `60` | no | - | - | Coolify env (optional) | Coolify env (optional) | |
| `REFRESH_TOKEN_EXPIRE_DAYS` | no | `7` | `7` | no | - | - | optional | optional | |
| `UPLOAD_DIR` | yes in containers | `uploads` | `/app/uploads` | no | default | default | Coolify env `/app/uploads` | Coolify env `/app/uploads` | Must be the mount path of the persistent volume. |
| `API_BASE_URL` | yes in deployed envs | `http://localhost:8000` | `https://<api-uuid>.<ip>.sslip.io` | no | default | default | Coolify env = api generated URL | Coolify env = api URL | Public base URL of the API itself. |
| `APP_PORT` | no | `8000` | `8000` | no | default | default | `8000` | `8000` | Container listens on 8000. Coolify "Ports Exposes" = 8000. |
| `LOG_LEVEL` | no | `INFO` | `INFO` / `DEBUG` | no | `DEBUG` | `INFO` | `INFO` | `INFO` | |
| `DEPLOYMENT` | yes in deployed envs | `False` (so dev and uvicorn reload are on) | `true` | no | unset | unset | `true` | `true` | Read in `Backend/main.py`, not config.py. When it is `true`, uvicorn reload is disabled. |
| `MAIL_BACKEND` | no | `console` | `smtp` | no | .env | unset (console) | Coolify env `smtp` | Coolify env `smtp` | Must be `smtp` or `console`. Startup fails on any other value. |
| `MAIL_ALLOW_CONSOLE` | no | `false` | `false` | no | optional | unset | unset | unset | When `DEPLOYMENT=true`, `MAIL_BACKEND=console` is refused unless this is `true`. |
| `MAIL_FROM` | yes when `MAIL_BACKEND=smtp` | `""` | `no-reply@2trueprice.com` | no | .env | unset | Coolify env | Coolify env | Sender address. SMTP mode needs `SMTP_HOST` and (`MAIL_FROM` or `SMTP_USERNAME`). |
| `MAIL_FROM_NAME` | no | `2TruePrice` | `2TruePrice` | no | optional | unset | optional | optional | Sender display name. |
| `SMTP_HOST` | yes when `MAIL_BACKEND=smtp` | `""` | `smtp.example.com` | no | .env | unset | Coolify env | Coolify env | |
| `SMTP_PORT` | no | `587` | `587` | no | optional | unset | Coolify env | Coolify env | Use `465` with `SMTP_USE_SSL=true`. |
| `SMTP_USERNAME` | no | `""` | `apikey` | yes | .env | unset | Coolify env (Is secret) | Coolify env (Is secret) | Treat as a credential. |
| `SMTP_PASSWORD` | no | `""` | (provider password or API key) | yes | .env | unset | Coolify env (Is secret) | Coolify env (Is secret) | |
| `SMTP_USE_SSL` | no | `false` | `false` | no | optional | unset | optional | optional | Implicit TLS (SMTPS, usually port 465). |
| `SMTP_STARTTLS` | no | `true` | `true` | no | optional | unset | optional | optional | STARTTLS upgrade (usually port 587). Accepts `true`, `1`, `yes`. |
| `SMTP_TIMEOUT` | no | `10` | `10` | no | optional | unset | optional | optional | Seconds. |
| `COMPANY_LEAD_INBOX` | yes in staging and production (**NEW**) | `""` (startup fails in deployed envs if empty when `DEPLOYMENT=true`) | `leads@2trueprice.com` | no | .env (your own inbox) | `leads@example.com` | Coolify env (team test inbox) | Coolify env | The only recipient of lead emails. The client can never choose the recipient. |
| `CORS_ORIGINS` | yes in deployed envs (**NEW**) | `http://localhost:5173,http://127.0.0.1:5173` | `https://<web-uuid>.<ip>.sslip.io,https://2trueprice.com,https://www.2trueprice.com` | no | default | default | Coolify env = web generated URL | Coolify env = prod web URL(s) | Comma-separated exact origins, whitespace trimmed, no trailing slash. No regex. The Vercel regex is removed. |
| `FORWARDED_ALLOW_IPS` | yes in deployed envs (**NEW**, read by uvicorn, not config.py) | uvicorn default `127.0.0.1` | `*` behind the Coolify/Caddy proxy (container not publicly exposed), or the proxy network CIDR such as `10.0.0.0/8` | no | unset | unset | Coolify env | Coolify env | Required so that `--proxy-headers` trusts `X-Forwarded-For`. Rate limits then key on the real client IP. |
| `ADMIN_EMAIL` | for `seed_admin.py` only | `""` | `admin@2trueprice.com` | no | .env | unset | Coolify env | Coolify env | The seed creates a verified admin if none exists. |
| `ADMIN_PASSWORD` | for `seed_admin.py` only | `""` | (strong random) | yes | .env | unset | Coolify env | Coolify env | Max 72 bytes. |
| `ADMIN_NAME` | no | `Admin` | `Admin` | no | optional | - | optional | optional | |
| `ADMIN_PHONE` | no | `0000000000` | `9000000000` | no | optional | - | optional | optional | |

Container start command (Backend/Dockerfile, owned by platform/T7): `python migrate.py && uvicorn main:app --host 0.0.0.0 --port ${APP_PORT:-8000} --proxy-headers`. `FORWARDED_ALLOW_IPS` comes from the environment. `migrate.py` exits non-zero on failure, so the deploy fails and Coolify keeps the previous container running.

## 2. web (Bike-Lo/)

Vite inlines `VITE_*` at **build time**. Changing one requires a rebuild and redeploy, not just a restart.

| Name | Required | Example | Secret | local | ci | staging | production | Notes |
|---|---|---|---|---|---|---|---|---|
| `VITE_API_URL` | yes | `http://localhost:8000` (local), `https://<api-uuid>.<ip>.sslip.io` (staging) | no (public in bundle) | `Bike-Lo/.env` | job env `http://localhost:8000` for `vite build` | Coolify **build arg** = staging api URL | Coolify **build arg** = prod api URL | No trailing slash. There is no hardcoded fallback other than `http://localhost:8000` in dev, and the `0.0.0.0:8001` fallback is removed. Dockerfile: `ARG VITE_API_URL` then `ENV VITE_API_URL=$VITE_API_URL` before `npm run build`. |

There are no other `VITE_*` variables. No mail or SMTP settings may appear in the web bundle.

## 3. CI/CD (GitHub Actions)

| Name | Kind | Scope | Example | Used by | Notes |
|---|---|---|---|---|---|
| `COOLIFY_URL` | GH variable | repo | `https://coolify.example.com` | deploy-staging.yml, deploy-production.yml | Base URL of the Coolify instance. The deploy call is `GET $COOLIFY_URL/api/v1/deploy?uuid=<uuid>&force=false`. |
| `COOLIFY_TOKEN` | GH secret | environment `staging` and environment `production` (separate tokens allowed) | `1|abc...` | deploy workflows | Header `Authorization: Bearer $COOLIFY_TOKEN`. Token needs deploy permission only. |
| `COOLIFY_STAGING_API_UUID` | GH variable | env `staging` | `k0cs4w...` | deploy-staging.yml | Coolify application UUID of the staging api. |
| `COOLIFY_STAGING_WEB_UUID` | GH variable | env `staging` | `p8gs0o...` | deploy-staging.yml | |
| `COOLIFY_PROD_API_UUID` | GH variable | env `production` | | deploy-production.yml | |
| `COOLIFY_PROD_WEB_UUID` | GH variable | env `production` | | deploy-production.yml | |
| `STAGING_API_URL` | GH variable | env `staging` | `https://<api-uuid>.<ip>.sslip.io` | smoke step | Smoke: `curl -fsS $STAGING_API_URL/healthz` must return `{"status":"ok","db":"ok"}`. |
| `STAGING_WEB_URL` | GH variable | env `staging` | `https://<web-uuid>.<ip>.sslip.io` | smoke step | Smoke: `curl -fsS $STAGING_WEB_URL/` returns 200, and `/some/deep/link` returns 200 (SPA fallback). |
| `PROD_API_URL` | GH variable | env `production` | sslip.io URL until M3, then `https://api.2trueprice.com` | smoke step | |
| `PROD_WEB_URL` | GH variable | env `production` | sslip.io URL until M3, then `https://2trueprice.com` | smoke step | |
| `GITHUB_TOKEN` | built-in | - | - | ci, codeql, PR tooling | No setup needed. |

CI job env for the backend tests (set inline in `ci.yml`; these are not secrets): `DATABASE_URL=postgresql://postgres:postgres@localhost:5432/test`, `JWT_SECRET_KEY=ci-only-not-secret-<random>`, `COMPANY_LEAD_INBOX=leads@example.com`, `UPLOAD_DIR=/tmp/uploads`. Tests must not send real mail.

## 4. Rules

1. Secrets never go in git, Dockerfiles, image layers or `VITE_*`. `.env` stays gitignored and `.env.example` holds placeholders only.
2. Staging and production use different values for `JWT_SECRET_KEY`, `SMTP_PASSWORD`, `ADMIN_PASSWORD` and the DB credentials.
3. When a custom domain is attached (M3), update `CORS_ORIGINS` and `API_BASE_URL` (api), `VITE_API_URL` (web build arg, then redeploy), and the `*_URL` GH variables. No code change is needed.
4. A new variable must be added to this file in the same PR that introduces it.
