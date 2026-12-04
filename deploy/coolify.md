# Coolify staging (2trueprice)

No secrets in this file. Secret values live only in Coolify env vars.

- Coolify: http://localhost:8000 (v4.7.10, LAN host 192.168.31.141), server `localhost`
- Tailscale host: 100.64.188.35 (same Coolify instance, reached over Tailscale)
- Project `2trueprice` (`81t2vrvtjqg4skhbt4h66h1n`)
  - Environment `production` (`fycgiup91t1s24agq2dcztmf`): see Production section
  - Environment `staging` (`ldgmyiobiosqwbvx1pq1bqaf`)

| Resource | Name | UUID | URLs |
|---|---|---|---|
| api | `staging-api` (public git, `develop`, dockerfile, base `/Backend`, port 8000) | `qz5ym2xfl2tlwu5xfqdwgemq` | LAN: http://api-staging.192.168.31.141.sslip.io · Tailscale: http://api-staging.100.64.188.35.sslip.io |
| web | `staging-web` (public git, `develop`, dockerfile, base `/Bike-Lo`, port 80) | `bgt1nledqbxhmzjcpxzwu05m` | LAN: http://staging.192.168.31.141.sslip.io · Tailscale: http://staging.100.64.188.35.sslip.io |
| db | `staging-db` (PostgreSQL 16, no public port, db `bikelo`, user `app`) | `kcuiypkc35gdeh1eqgclkso6` | internal only |

`deploy/coolify.env` holds both sets of URLs (`STAGING_*` for LAN, `TAILSCALE_STAGING_*` for Tailscale).

## API env (staging-api)

Variable list with placeholders: `Backend/.env.example`. Set real values in Coolify, not in git.

- `API_BASE_URL`: the Tailscale API, `http://api-staging.100.64.188.35.sslip.io`.
- `CORS_ORIGINS`: both web origins, `http://staging.192.168.31.141.sslip.io,http://staging.100.64.188.35.sslip.io` (exact origins, no trailing slash).
- `DEPLOYMENT=true`, `COMPANY_LEAD_INBOX` set to the team test inbox.
- Secrets (`DATABASE_URL`, `JWT_SECRET_KEY`, `ADMIN_PASSWORD`) are runtime-only.
- Storage: persistent volume `2trueprice-staging-uploads` at `/app/uploads`.

### Mailer (staging)

Staging uses the console mailer instead of real mail:

- `MAIL_BACKEND=console`
- `MAIL_ALLOW_CONSOLE=true` (required, otherwise startup fails when `DEPLOYMENT=true`)

With `DEPLOYMENT=true` the console mailer logs only the recipient and subject, never the body, so OTP codes are NOT in the logs. To test signup on staging, set the SMTP variables (see production below).

### Mailer (production)

Production must not use console mail. Set these as Coolify secrets, never in git:

- `MAIL_BACKEND=smtp`
- `MAIL_FROM`, `MAIL_FROM_NAME`
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`
- `SMTP_USE_SSL` or `SMTP_STARTTLS`, and `SMTP_TIMEOUT` if the defaults do not fit

`MAIL_BACKEND=smtp` requires `SMTP_HOST` and `MAIL_FROM` (or `SMTP_USERNAME`), otherwise startup fails.

## Web build

- web build arg: `VITE_API_URL` (build-time only). Set it to the Tailscale API, `http://api-staging.100.64.188.35.sslip.io`.
- Changing `VITE_API_URL` requires a rebuild and redeploy, not just a restart.

## Redeploy

    coolify deploy uuid qz5ym2xfl2tlwu5xfqdwgemq   # api
    coolify deploy uuid bgt1nledqbxhmzjcpxzwu05m   # web
    bash deploy/staging-smoke.sh

CI deploys through `deploy-staging.yml` (GH vars `COOLIFY_URL`, `COOLIFY_STAGING_*_UUID`, `STAGING_*_URL`; secret `COOLIFY_TOKEN` is NOT set yet).

Coolify's own health check is DISABLED on the api: it uses curl, which the python-slim image lacks. The Dockerfile `HEALTHCHECK` is used instead.

Daily DB backup: schedule `0 3 * * *`, 7 days local retention, backup config `f9teuz1x0fducsafgycctzpn` (on the live db).

## Not done yet

- `COOLIFY_TOKEN` GH secret (needs a deploy-scoped token, set by the owner).
- TLS and custom domains: M3 (HTTP sslip.io only).
- Production mailer: set the SMTP secrets above (M3).
- `COMPANY_LEAD_INBOX` is the placeholder `leads@2trueprice.invalid` until a real inbox is set.
- Production resources are created but NOT deployed or started. SMTP secrets still needed before deploy.
- Orphan DB `nkll2akjdaznxt5hvtcqdxeb` (stopped duplicate `staging-db`): the API token lacks delete permission, delete it in the UI.
- Remote log reads (`coolify app logs`, deployment logs) need a token with `read:sensitive`.
- `/app/uploads` volume ownership vs the non-root uid 10001 is unverified; uploads may need a chown.
- Dockerfile HEALTHCHECK still hits `/` (TODO to switch to `/healthz`).

## Production (created, not deployed)

Environment `production` (`fycgiup91t1s24agq2dcztmf`). Both apps use branch `main`, auto-deploy off, no instant deploy.

| Resource | Name | UUID | URLs |
|---|---|---|---|
| api | `prod-api` (base `/Backend`, port 8000) | `buzd5kdm4jirw2bjjtulnmtc` | LAN: http://api-prod.192.168.31.141.sslip.io · Tailscale: http://api-prod.100.64.188.35.sslip.io |
| web | `prod-web` (base `/Bike-Lo`, port 80) | `wi7hiuejhtriiellkpszfhoh` | LAN: http://prod.192.168.31.141.sslip.io · Tailscale: http://prod.100.64.188.35.sslip.io |
| db | `prod-db` (PostgreSQL, not public) | `m5pggnldrrezje5ympzefxof` | internal only; backup `0 2 * * *`, keep 7 |

- api volume `2trueprice-prod-uploads` at `/app/uploads`. Coolify healthcheck disabled (Dockerfile HEALTHCHECK used).
- api env set: `DATABASE_URL` and `JWT_SECRET_KEY` (secrets, generated straight into Coolify), `DEPLOYMENT`, `CORS_ORIGINS`, `API_BASE_URL`, `UPLOAD_DIR`, `FORWARDED_ALLOW_IPS`, `WEB_CONCURRENCY`, `COMPANY_LEAD_INBOX` (placeholder), `MAIL_BACKEND=console`, `MAIL_ALLOW_CONSOLE=true`.
- web build arg `VITE_API_URL` = Tailscale prod API.
- Not set: `ADMIN_*`, SMTP vars. Console mail is a placeholder: with `DEPLOYMENT=true` it does not log OTP bodies, so switch to `MAIL_BACKEND=smtp` (see Mailer) before real users.
- Check: `bash deploy/prod-check.sh` (read-only).

## Staging auto-deploy (local, no runner)

The repo is public and this host is LAN-only, so there is no self-hosted GitHub runner: a fork PR could otherwise run code on the machine that also hosts production. Instead the owner's crontab polls GitHub (outbound only):

```
*/2 * * * * $HOME/.local/bin/2trueprice-autodeploy-staging
```

Install: `install -m 755 deploy/autodeploy-staging.sh ~/.local/bin/2trueprice-autodeploy-staging` (re-run after changing the script).

`deploy/autodeploy-staging.sh` compares `origin/develop` with the last deployed sha in `~/.local/state/2trueprice/staging.sha`; when it moved, it runs `coolify deploy uuid` for staging api + web, waits until both containers run the new image and answer, then records the sha. A sha that fails is retried at most every 30 min. Log: `~/.local/state/2trueprice/autodeploy.log`. A `flock` keeps runs from overlapping.

`deploy-staging.yml` and `deploy-production.yml` are `workflow_dispatch` only (they need a runner that can reach Coolify). Production deploys are run on the host after the owner's go.
