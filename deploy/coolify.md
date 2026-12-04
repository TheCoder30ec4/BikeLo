# Coolify staging (2trueprice)

No secrets in this file. Secret values live only in Coolify env vars.

- Coolify: http://localhost:8000 (v4.7.10, LAN host 192.168.31.141), server `localhost`
- Project `2trueprice` (`81t2vrvtjqg4skhbt4h66h1n`)
  - Environment `production`: EMPTY (provisioned in M3)
  - Environment `staging` (`ldgmyiobiosqwbvx1pq1bqaf`)

| Resource | Name | UUID | URL |
|---|---|---|---|
| api | `staging-api` (public git, `develop`, dockerfile, base `/Backend`, port 8000) | `qz5ym2xfl2tlwu5xfqdwgemq` | http://api-staging.192.168.31.141.sslip.io |
| web | `staging-web` (public git, `develop`, dockerfile, base `/Bike-Lo`, port 80) | `bgt1nledqbxhmzjcpxzwu05m` | http://staging.192.168.31.141.sslip.io |
| db | `staging-db` (PostgreSQL 16, no public port, db `bikelo`, user `app`) | `kcuiypkc35gdeh1eqgclkso6` | internal only |

- api storage: persistent volume `2trueprice-staging-uploads` at `/app/uploads`.
- api env: see `docs/contracts/env.md`. Secrets (`DATABASE_URL`, `JWT_SECRET_KEY`, `ADMIN_PASSWORD`) are runtime-only.
- web build arg: `VITE_API_URL` (build-time only).
- Coolify's own health check is DISABLED on the api: it uses curl, which the python-slim image lacks. The Dockerfile `HEALTHCHECK` is used instead.
- Daily DB backup: schedule `0 3 * * *`, 7 days local retention, backup config `f9teuz1x0fducsafgycctzpn` (on the live db).

## Redeploy

    coolify deploy uuid qz5ym2xfl2tlwu5xfqdwgemq   # api
    coolify deploy uuid bgt1nledqbxhmzjcpxzwu05m   # web
    bash deploy/staging-smoke.sh

CI deploys through `deploy-staging.yml` (GH vars `COOLIFY_URL`, `COOLIFY_STAGING_*_UUID`, `STAGING_*_URL`; secret `COOLIFY_TOKEN` is NOT set yet).

## Not done yet

- `COOLIFY_TOKEN` GH secret (needs a deploy-scoped token, set by the owner).
- TLS and custom domains: M3 (HTTP sslip.io only).
- Mailer: M2. `COMPANY_LEAD_INBOX` is the placeholder `leads@2trueprice.invalid`; OTP/lead webhook URLs and `N8N_WEBHOOK_SECRET` unset (n8n dropped).
- Production environment resources: M3.
- Orphan DB `nkll2akjdaznxt5hvtcqdxeb` (stopped duplicate `staging-db`): the API token lacks delete permission, delete it in the UI.
- Remote log reads (`coolify app logs`, deployment logs) need a token with `read:sensitive`.
- `/app/uploads` volume ownership vs the non-root uid 10001 is unverified; uploads may need a chown.
- Dockerfile HEALTHCHECK still hits `/` (TODO to switch to `/healthz`).
