# Backend tests

The suite runs against a real PostgreSQL database. Tables are dropped and recreated once per session, and truncated after every test.

## Run

From the repository root:

    bash Backend/scripts/test.sh

With no `TEST_DATABASE_URL` set, the script starts a throwaway `postgres:16` container on a free `127.0.0.1` port, waits until a real query succeeds, runs `uv run pytest "$@"`, and removes the container on exit. Docker must be running. Extra arguments are passed to pytest, for example `bash Backend/scripts/test.sh tests/auth -k otp`.

To use an existing database instead, set `TEST_DATABASE_URL` and run the tests directly from `Backend/`:

    cd Backend
    TEST_DATABASE_URL=postgresql://postgres:postgres@localhost:5432/test uv run pytest

Point it only at a disposable database. The schema is dropped at the start and end of the session.

`conftest.py` refuses to start without `TEST_DATABASE_URL`. It also sets `DATABASE_URL`, a test `JWT_SECRET_KEY`, `DEPLOYMENT=false`, `MAIL_BACKEND=console` and a temporary `UPLOAD_DIR` before the app is imported.

## Mail outbox fixture

Tests never send real mail. The `outbox` fixture monkeypatches `services.mail_service._deliver`, so every message is captured in memory instead of reaching SMTP. Useful helpers:

- `outbox.messages`: all captured messages.
- `outbox.to(addr)`: messages addressed to `addr`.
- `outbox.last_code(addr)`: the 6-digit OTP from the newest plain-text mail to `addr`.
- `outbox.fail = True`: simulates a mail outage (raises `MailError`).

## Lint

Ruff is configured in `Backend/pyproject.toml` (line length 120, rules E, F, I, B, UP). It is a dev dependency:

    cd Backend
    uv run ruff check .

CI runs the same `ruff check .` step (`.github/workflows/ci.yml`). The test script does not run ruff for you.

## Layout

- `auth/`: signup, OTP, password reset, rate limiting.
- `domain/`: bikes, sell listings and leads, users, config and migration checks.
- `mail/`: mail delivery and OTP service.
- `smoke/`: quick checks, including the outbox fixture.
