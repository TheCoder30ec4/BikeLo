"""bikes.description as TEXT

Legacy databases already store it as TEXT; fresh ones got VARCHAR from the baseline.

Revision ID: 0003_bike_description_text
Revises: 0002_timestamptz
"""
from alembic import op
import sqlalchemy as sa

revision = '0003_bike_description_text'
down_revision = '0002_timestamptz'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.alter_column('bikes', 'description', type_=sa.Text(), existing_type=sa.String(), existing_nullable=True)


def downgrade() -> None:
    op.alter_column('bikes', 'description', type_=sa.String(), existing_type=sa.Text(), existing_nullable=True)
