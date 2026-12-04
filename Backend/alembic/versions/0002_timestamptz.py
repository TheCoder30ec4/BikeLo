"""timezone-aware timestamp columns (existing values are naive UTC)

Revision ID: 0002_timestamptz
Revises: 0001_baseline
"""
from alembic import op
import sqlalchemy as sa

revision = '0002_timestamptz'
down_revision = '0001_baseline'
branch_labels = None
depends_on = None

COLUMNS = [
    ("bikes", "created_at"), ("bikes", "updated_at"),
    ("bike_images", "created_at"),
    ("refresh_tokens", "expires_at"), ("refresh_tokens", "created_at"),
    ("sell_bikes", "created_at"), ("sell_bikes", "updated_at"),
    ("sell_listings", "created_at"),
    ("spare_parts", "created_at"), ("spare_parts", "updated_at"),
    ("spare_part_images", "created_at"),
    ("users", "created_at"), ("users", "updated_at"),
]


def _convert(to_tz: bool) -> None:
    insp = sa.inspect(op.get_bind())
    target = "WITH" if to_tz else "WITHOUT"
    for table, col in COLUMNS:
        cur = next((c["type"] for c in insp.get_columns(table) if c["name"] == col), None)
        if cur is None:
            continue  # legacy DB never had this column
        if bool(getattr(cur, "timezone", False)) == to_tz:
            continue  # already converted (e.g. table created from current models)
        op.execute(
            f"ALTER TABLE {table} ALTER COLUMN {col} "
            f"TYPE TIMESTAMP {target} TIME ZONE USING {col} AT TIME ZONE 'UTC'"
        )


def upgrade() -> None:
    _convert(True)


def downgrade() -> None:
    _convert(False)
