"""Schema owner: runs Alembic migrations at container start. Exits 1 on any failure.

Legacy databases (app tables present, no alembic_version, e.g. a pg_dump of the old stack) first get missing
tables created, the legacy column ALTERs and the URL rewrites applied, and are then stamped at the baseline.

Sell-bike documents: files stay on disk under UPLOAD_DIR/sell_bikes/<id>/ but that folder is no longer
mounted at /static. Rows holding legacy `/static/sell_bikes/...` URLs are rewritten to the API path
`/sell-bikes/<id>/documents/<invoice|rc_card>` (served to owner/admin only). No file move is needed.
"""
import logging
import sys
import time

from pathlib import Path

from alembic import command
from alembic.config import Config
from sqlalchemy import create_engine, inspect, text

from DataBase.core import DATABASE_URL, Base
from tables import bikes, otp_codes, refresh_tokens, sell_bikes, sell_listings, spare_parts, users  # noqa: F401

BASELINE = "0001_baseline"

logger = logging.getLogger("migrate")

STATEMENTS = [
    "ALTER TABLE users ADD COLUMN IF NOT EXISTS is_verified BOOLEAN NOT NULL DEFAULT FALSE",
    "ALTER TABLE bikes ADD COLUMN IF NOT EXISTS is_new BOOLEAN NOT NULL DEFAULT FALSE",
    "ALTER TABLE bikes ADD COLUMN IF NOT EXISTS description TEXT",
    "ALTER TABLE bikes ADD COLUMN IF NOT EXISTS is_ad BOOLEAN NOT NULL DEFAULT FALSE",
    (
        "UPDATE sell_bikes SET invoice_url = '/sell-bikes/' || id || '/documents/invoice' "
        "WHERE invoice_url LIKE '/static/sell_bikes/%'"
    ),
    (
        "UPDATE sell_bikes SET rc_card_url = '/sell-bikes/' || id || '/documents/rc_card' "
        "WHERE rc_card_url LIKE '/static/sell_bikes/%'"
    ),
]


def _alembic_config(url: str) -> Config:
    cfg = Config(str(Path(__file__).parent / "alembic.ini"))
    # configparser treats % as interpolation; escape it
    cfg.set_main_option("sqlalchemy.url", url.replace("%", "%%"))
    return cfg


def _migrate_legacy(engine) -> None:
    for table in Base.metadata.sorted_tables:
        table.create(bind=engine, checkfirst=True)
    with engine.begin() as conn:
        for stmt in STATEMENTS:
            conn.execute(text(stmt))
            logger.info("OK: %s", stmt[:80])


def migrate(url: str) -> None:
    """Upgrade the DB at `url` to head, stamping legacy (pre-Alembic) DBs at the baseline first."""
    engine = create_engine(url)
    try:
        tables = set(inspect(engine).get_table_names())
        cfg = _alembic_config(url)
        if "users" in tables and "alembic_version" not in tables:
            _migrate_legacy(engine)
            command.stamp(cfg, BASELINE)
        command.upgrade(cfg, "head")
    finally:
        engine.dispose()


def run_migrations(max_retries: int = 30) -> None:
    logger.info("Waiting for database to be ready...")
    for _ in range(max_retries):
        try:
            create_engine(DATABASE_URL).connect().close()
            logger.info("Database is ready")
            break
        except Exception:
            time.sleep(1)
    else:
        logger.error("Database connection timed out")
        sys.exit(1)

    try:
        migrate(DATABASE_URL)
    except Exception:
        logger.exception("Migration failed")
        sys.exit(1)


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")
    run_migrations()
    logger.info("Migration complete")
