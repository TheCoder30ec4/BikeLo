from alembic import context
from sqlalchemy import create_engine, pool

from DataBase.core import DATABASE_URL, Base
from tables import bikes, otp_codes, refresh_tokens, sell_bikes, sell_listings, spare_parts, users  # noqa: F401

config = context.config
target_metadata = Base.metadata


def run_migrations_online() -> None:
    connectable = create_engine(config.get_main_option("sqlalchemy.url") or DATABASE_URL, poolclass=pool.NullPool)
    with connectable.connect() as connection:
        context.configure(connection=connection, target_metadata=target_metadata)
        with context.begin_transaction():
            context.run_migrations()


run_migrations_online()
