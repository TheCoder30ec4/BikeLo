"""Schema owner: creates missing tables, adds missing columns, rewrites legacy URLs. Exits 1 on any failure.

Sell-bike documents: files stay on disk under UPLOAD_DIR/sell_bikes/<id>/ but that folder is no longer
mounted at /static. Rows holding legacy `/static/sell_bikes/...` URLs are rewritten to the API path
`/sell-bikes/<id>/documents/<invoice|rc_card>` (served to owner/admin only). No file move is needed.
"""
import logging
import sys
import time

from DataBase.core import get_psycopg2_connection, init_db
from tables import otp_codes  # noqa: F401  registers otp_codes with Base so init_db creates it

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


def run_migrations(max_retries: int = 30) -> None:
    logger.info("Waiting for database to be ready...")
    for _ in range(max_retries):
        try:
            get_psycopg2_connection().close()
            logger.info("Database is ready")
            break
        except Exception:
            time.sleep(1)
    else:
        logger.error("Database connection timed out")
        sys.exit(1)

    try:
        init_db()
    except Exception:
        logger.exception("Creating tables failed")
        sys.exit(1)

    conn = get_psycopg2_connection()
    conn.autocommit = True
    cursor = conn.cursor()
    try:
        for stmt in STATEMENTS:
            try:
                cursor.execute(stmt)
                logger.info("OK: %s", stmt[:80])
            except Exception:
                logger.exception("Migration statement failed: %s", stmt[:80])
                sys.exit(1)
    finally:
        cursor.close()
        conn.close()


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")
    run_migrations()
    logger.info("Migration complete")
