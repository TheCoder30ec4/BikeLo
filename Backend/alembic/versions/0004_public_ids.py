"""public uuid ids for bikes and spare_parts

Existing rows are backfilled by the gen_random_uuid() server default.

Revision ID: 0004_public_ids
Revises: 0003_bike_description_text
"""
from alembic import op

revision = '0004_public_ids'
down_revision = '0003_bike_description_text'
branch_labels = None
depends_on = None

TABLES = ('bikes', 'spare_parts')


def upgrade() -> None:
    # IF NOT EXISTS: legacy-DB bootstrap may already have created these tables from current metadata.
    for t in TABLES:
        op.execute(f'ALTER TABLE {t} ADD COLUMN IF NOT EXISTS public_id UUID NOT NULL DEFAULT gen_random_uuid()')
        op.execute(f'CREATE UNIQUE INDEX IF NOT EXISTS ix_{t}_public_id ON {t} (public_id)')


def downgrade() -> None:
    for t in TABLES:
        op.drop_index(op.f(f'ix_{t}_public_id'), table_name=t)
        op.drop_column(t, 'public_id')
