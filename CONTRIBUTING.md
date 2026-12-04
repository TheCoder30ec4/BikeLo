# Contributing

## Branch model

| Branch | Role |
|---|---|
| `main` | Production. Protected: PR only, required checks, 1 review. |
| `develop` | Staging and default branch. Base for all PRs. Protected. |
| `feature/<slug>`, `fix/<slug>`, `chore/<slug>` | Branch from `develop`, PR to `develop`. |
| `hotfix/<slug>` | Branch from `main`, PR to `main`, then back-merge `main` into `develop` via PR. |
| `orch/<run>/<task>` | Orchestrator agent branches, PR to `develop`. |

Never push directly to `main` or `develop`. Never force-push shared branches.
Release: open a PR `develop` to `main` titled `release: vX.Y.Z`.

## Commits

[Conventional Commits](https://www.conventionalcommits.org/): `feat`, `fix`, `chore`, `docs`, `refactor`, `test`, `ci`, `perf`, `build`, with an optional scope (`fix(api): ...`). PR titles use the same format (squash merge uses the title).

## Run tests locally

Backend (Python 3.12, uv). The script starts a throwaway postgres container unless `TEST_DATABASE_URL` is set:

```bash
cd Backend
uv sync --frozen
uv run ruff check .
uv run bandit -q -r . -x ./.venv,./tests -lll
bash scripts/test.sh
```

Frontend (Node 22):

```bash
cd Bike-Lo
npm ci
npm run lint && npm test && npm run build
```

Container smoke: `bash deploy/smoke-local.sh`.

## Required checks

`ci` (aggregate of backend, frontend, docker), `codeql`, and `orch/review` on orchestrator PRs. `pip-audit` is currently advisory (non-blocking).

## Deploy flow

- Merge to `develop`: `deploy-staging` triggers Coolify deploys (api, then web) and runs a smoke test. No approval. It skips with a notice if `COOLIFY_URL` is unset.
- Merge to `main`: `deploy-production` waits for approval by the `production` environment reviewer (`TheCoder30ec4`), then deploys and smoke-tests. It fails clearly if `COOLIFY_PROD_*` is not configured.
- Both can also be run manually (`workflow_dispatch`). Rollback: `docs/runbooks/rollback.md`.

## GitHub variables and secrets (names only)

Repo variables: `COOLIFY_URL`, `DEPLOY_RUNNER` (optional; self-hosted runner label, for when Coolify is not reachable from GitHub-hosted runners).

Environment `staging`: secret `COOLIFY_TOKEN`; variables `COOLIFY_STAGING_API_UUID`, `COOLIFY_STAGING_WEB_UUID`, `STAGING_API_URL`, `STAGING_WEB_URL`.

Environment `production` (required reviewer, branch `main` only): secret `COOLIFY_TOKEN`; variables `COOLIFY_PROD_API_UUID`, `COOLIFY_PROD_WEB_UUID`, `PROD_API_URL`, `PROD_WEB_URL`.

Full list and meaning: `docs/contracts/env.md`. Never commit secret values.
