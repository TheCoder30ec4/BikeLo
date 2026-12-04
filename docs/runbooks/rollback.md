# Rollback runbook

Pick the fastest path that fits. Api and web are separate Coolify apps; roll back whichever broke.

## 1. Fast path: redeploy previous build in Coolify

1. Coolify > project `2trueprice` > environment (`staging` or `production`) > app (`api` / `web`) > Deployments.
2. Find the last healthy deployment and click **Redeploy**.
3. Verify (section 4).

The next push to `develop` or `main` redeploys the broken code again unless you also do section 2.

## 2. Code path: revert PR

1. `git switch -c fix/revert-<slug> origin/develop`, then `git revert <merge-sha>` (add `-m 1` for merge commits).
2. PR to `develop` titled `revert: <original title>`. After merge, staging redeploys.
3. Production: release PR `develop` to `main`, or for urgency a `hotfix/<slug>` PR to `main` carrying the revert, then back-merge `main` into `develop`. Approve the `deploy-production` run.

## 3. Database

Migrations are additive only, so a code rollback needs no schema downgrade. For data loss or corruption:

1. Coolify > the Postgres resource > Backups; pick the latest good backup.
2. Restore into a **new** database and inspect it.
3. Point the api `DATABASE_URL` at it, redeploy the api, verify. Keep the old DB until confirmed.

Uploaded files live on the `/app/uploads` volume and survive redeploys.

## 4. Smoke verification

```bash
curl -fsS "$API_URL/healthz"                              # {"status":"ok","db":"ok"}
curl -fsS -o /dev/null -w '%{http_code}\n' "$WEB_URL/"    # 200
```

Or re-run the `deploy-<env>` workflow (`workflow_dispatch`); its smoke step does the same checks. Record cause and fix in the revert PR.
