# Security triage

Run 2026-12-04 against `develop`. Tools: bandit 1.9.4, pip-audit, npm audit.

## Backend: bandit

Command: `cd Backend && uvx bandit -r . -x ./tests,./.venv -q`

| ID | Severity | Location | Finding | Disposition |
|----|----------|----------|---------|-------------|
| B104 | Medium (confidence Medium) | `Backend/main.py:119` | `uvicorn.run(host="0.0.0.0")` binds all interfaces | Accept. Runs in a container where binding all interfaces is required; exposure is controlled by nginx and the Docker network. |

No High or Low findings. 4 findings are already suppressed with `# nosec`; review those annotations when touching the code.

## Backend: pip-audit

Command: `cd Backend && uvx pip-audit`

No known vulnerabilities found. Caveat: pip-audit ran via uvx against the project directory; `Backend/uv.lock` was not exported and audited separately.

## Frontend: npm audit

Command: `cd Bike-Lo && npm audit --omit=dev`

| Package | Severity | Finding | Disposition |
|---------|----------|---------|-------------|
| react-router 6.0.0 - 7.18.4 | High | 20 advisories (open redirect and XSS, DoS, ReDoS, prototype pollution, turbo-stream deserialization). Many apply only to SSR, RSC or framework mode. | Fix. `npm audit fix` is available; bump `react-router` and `react-router-dom` in `Bike-Lo/package.json`. The app is a client-side Vite SPA, so the SSR/RSC advisories are likely unreachable, but the open-redirect and ReDoS advisories can apply. |
| react-router-dom 7.0.0-pre.0 - 7.11.0 | High | Depends on vulnerable react-router | Fix with the same bump. |

2 high severity vulnerabilities in total, both fixed by the same upgrade. This task cannot change `Bike-Lo/**`; its owner should run `npm audit fix`, or merge the Dependabot PR (npm updates target `develop`).

## Ongoing

- CodeQL (`.github/workflows/codeql.yml`) scans python, javascript-typescript and actions on PRs, pushes to develop/main and weekly.
- Dependabot (`.github/dependabot.yml`) opens weekly grouped PRs against `develop`.
