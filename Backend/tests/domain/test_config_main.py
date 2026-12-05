import os
import subprocess
import sys
from pathlib import Path

from fastapi.testclient import TestClient

from DataBase.core import get_db
from main import app

BACKEND = Path(__file__).resolve().parents[2]


def _config(**env):
    drop = ("CORS_ORIGINS", "COMPANY_LEAD_INBOX", "MAIL_BACKEND", "MAIL_ALLOW_CONSOLE", "SMTP_HOST", "MAIL_FROM")
    e = {k: v for k, v in os.environ.items() if k not in drop}
    e.update(env)
    return subprocess.run(
        [sys.executable, "-c", "from config import settings as s; print(s.CORS_ORIGINS, s.MAIL_BACKEND)"],
        cwd=BACKEND, env=e, capture_output=True, text=True,
    )


def test_cors_default_list():
    r = _config(DEPLOYMENT="false")
    assert r.returncode == 0, r.stderr
    assert "['http://localhost:5173', 'http://127.0.0.1:5173']" in r.stdout
    assert "console" in r.stdout


def test_cors_csv_parsed_and_trimmed():
    r = _config(DEPLOYMENT="false", CORS_ORIGINS=" https://a.com/ , https://b.com ")
    assert "['https://a.com', 'https://b.com']" in r.stdout


def test_deployment_requires_lead_inbox():
    assert _config(DEPLOYMENT="true", COMPANY_LEAD_INBOX="").returncode != 0
    assert _config(DEPLOYMENT="true", MAIL_ALLOW_CONSOLE="true", COMPANY_LEAD_INBOX="l@example.com").returncode == 0


def test_console_mail_refused_in_deployment():
    ok = {"COMPANY_LEAD_INBOX": "l@example.com"}
    assert _config(DEPLOYMENT="true", **ok).returncode != 0
    assert _config(DEPLOYMENT="true", MAIL_ALLOW_CONSOLE="true", **ok).returncode == 0
    assert _config(DEPLOYMENT="false").returncode == 0


def test_smtp_backend_needs_host_and_sender():
    ok = {"COMPANY_LEAD_INBOX": "l@example.com", "DEPLOYMENT": "true", "MAIL_BACKEND": "smtp"}
    assert _config(**ok).returncode != 0
    assert _config(SMTP_HOST="smtp.example.com", MAIL_FROM="a@example.com", **ok).returncode == 0
    assert _config(MAIL_BACKEND="bogus", DEPLOYMENT="false").returncode != 0


def test_cors_allows_configured_origin_only(client):
    ok = client.get("/", headers={"Origin": "http://localhost:5173"})
    assert ok.headers["access-control-allow-origin"] == "http://localhost:5173"
    assert "access-control-allow-credentials" not in ok.headers
    bad = client.get("/", headers={"Origin": "https://bike-lo-izsi-abc.vercel.app"})
    assert "access-control-allow-origin" not in bad.headers


def test_healthz_ok(client):
    r = client.get("/healthz")
    assert r.status_code == 200
    assert r.json() == {"status": "ok", "db": "ok"}


def test_healthz_db_down():
    class Broken:
        def execute(self, *a, **k):
            raise RuntimeError("db down")

    def _broken():
        yield Broken()

    app.dependency_overrides[get_db] = _broken
    try:
        with TestClient(app) as c:
            r = c.get("/healthz")
    finally:
        app.dependency_overrides.clear()
    assert r.status_code == 503
    assert r.json()["db"] == "error"


def test_rate_limit_body(client):
    for _ in range(120):
        assert client.get("/bikes/").status_code == 200
    r = client.get("/bikes/")
    assert r.status_code == 429
    assert r.json() == {"detail": "Too many requests"}


def test_sell_bike_folder_not_mounted_but_bikes_are(client):
    from config import settings

    d = Path(settings.UPLOAD_DIR) / "sell_bikes" / "999"
    d.mkdir(parents=True, exist_ok=True)
    (d / "rc_x.png").write_bytes(b"secret")
    assert client.get("/static/sell_bikes/999/rc_x.png").status_code == 404
    pub = Path(settings.UPLOAD_DIR) / "bikes" / "pub"
    pub.mkdir(parents=True, exist_ok=True)
    (pub / "a.png").write_bytes(b"x")
    assert client.get("/static/bikes/pub/a.png").status_code == 200


def test_migrate_exits_nonzero_on_db_timeout():
    e = {**os.environ, "DATABASE_URL": "postgresql://x:y@127.0.0.1:1/z"}
    r = subprocess.run(
        [sys.executable, "-c", "import migrate; migrate.run_migrations(max_retries=1)"],
        cwd=BACKEND, env=e, capture_output=True, text=True,
    )
    assert r.returncode == 1


def test_lifespan_does_not_create_schema():
    assert "init_db" not in (BACKEND / "main.py").read_text()


def test_docs_hidden_in_deployment():
    e = dict(os.environ, DEPLOYMENT="true", COMPANY_LEAD_INBOX="leads@example.com",
             MAIL_BACKEND="console", MAIL_ALLOW_CONSOLE="true")
    code = "from main import app; print(app.docs_url, app.redoc_url, app.openapi_url)"
    r = subprocess.run([sys.executable, "-c", code], cwd=BACKEND, env=e, capture_output=True, text=True)
    assert r.returncode == 0, r.stderr
    assert r.stdout.split() == ["None", "None", "None"]


def test_docs_served_outside_deployment(client):
    assert client.get("/openapi.json").status_code == 200
