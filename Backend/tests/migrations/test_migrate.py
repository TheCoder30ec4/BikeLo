"""Migration tests against throwaway databases on the test Postgres."""
import os
import uuid

import pytest
from alembic.autogenerate import compare_metadata
from alembic.migration import MigrationContext
from sqlalchemy import create_engine, text
from sqlalchemy.engine import make_url

import migrate
from alembic import command
from DataBase.core import Base

HEAD = "0004_public_ids"
ADMIN_URL = make_url(os.environ["TEST_DATABASE_URL"])

LEGACY_DDL = """
CREATE TABLE users (id SERIAL PRIMARY KEY, name VARCHAR NOT NULL, email VARCHAR NOT NULL UNIQUE,
  phone VARCHAR, password_hash VARCHAR NOT NULL);
CREATE TABLE bikes (id SERIAL PRIMARY KEY, make VARCHAR NOT NULL, model_name VARCHAR NOT NULL);
"""


@pytest.fixture
def dburl():
    name = "mig_" + uuid.uuid4().hex[:10]
    admin = create_engine(ADMIN_URL, isolation_level="AUTOCOMMIT")
    with admin.connect() as c:
        c.execute(text(f'CREATE DATABASE "{name}"'))
    yield ADMIN_URL.set(database=name).render_as_string(hide_password=False)
    with admin.connect() as c:
        c.execute(text(f'DROP DATABASE "{name}" WITH (FORCE)'))
    admin.dispose()


def _version(engine):
    with engine.connect() as c:
        return c.execute(text("select version_num from alembic_version")).scalar()


def _diffs(engine):
    with engine.connect() as c:
        return compare_metadata(MigrationContext.configure(c), Base.metadata)


def test_fresh_db_reaches_head_without_diffs(dburl):
    migrate.migrate(dburl)
    eng = create_engine(dburl)
    assert _version(eng) == HEAD
    assert _diffs(eng) == []
    eng.dispose()


def test_legacy_db_is_stamped_and_keeps_data(dburl):
    eng = create_engine(dburl)
    with eng.begin() as c:
        for stmt in LEGACY_DDL.split(";"):
            if stmt.strip():
                c.execute(text(stmt))
        c.execute(text("INSERT INTO users (name, email, phone, password_hash) VALUES ('a','a@x.com','1','h')"))
    migrate.migrate(dburl)
    assert _version(eng) == HEAD
    with eng.connect() as c:
        assert c.execute(text("select email, is_verified from users")).one() == ("a@x.com", False)
        assert c.execute(text("select count(*) from otp_codes")).scalar() == 0
    eng.dispose()


def test_timestamptz_upgrade_keeps_instant(dburl):
    from datetime import datetime, timezone

    cfg = migrate._alembic_config(dburl)
    command.upgrade(cfg, migrate.BASELINE)
    eng = create_engine(dburl)
    with eng.begin() as c:
        c.execute(text("INSERT INTO users (name, email, password, phone, role, status, is_verified, created_at) "
                       "VALUES ('a','a@x.com','h','1','user','active',false,'2024-05-06 07:08:09')"))
    command.upgrade(cfg, "head")
    with eng.connect() as c:
        got = c.execute(text("select created_at from users")).scalar()
    assert got.tzinfo is not None
    assert got == datetime(2024, 5, 6, 7, 8, 9, tzinfo=timezone.utc)
    command.downgrade(cfg, migrate.BASELINE)
    with eng.connect() as c:
        assert c.execute(text("select created_at from users")).scalar() == datetime(2024, 5, 6, 7, 8, 9)
    eng.dispose()


def test_public_ids_backfill_existing_rows(dburl):
    cfg = migrate._alembic_config(dburl)
    command.upgrade(cfg, "0003_bike_description_text")
    eng = create_engine(dburl)
    with eng.begin() as c:
        for _ in range(3):
            c.execute(text("INSERT INTO bikes (make, model_name, year, km_driven, ownership, price, insurance, "
                           "is_new, is_ad, image_count) VALUES ('h','m',2020,0,1,1,false,false,false,0)"))
            c.execute(text("INSERT INTO spare_parts (name, price) VALUES ('p', 1)"))
    command.upgrade(cfg, "head")
    with eng.connect() as c:
        for t in ("bikes", "spare_parts"):
            ids = c.execute(text(f"select public_id from {t}")).scalars().all()
            assert len(ids) == 3 and len(set(ids)) == 3 and all(isinstance(i, uuid.UUID) for i in ids)
    command.downgrade(cfg, "0003_bike_description_text")
    with eng.connect() as c:
        assert c.execute(text("select count(*) from bikes")).scalar() == 3
    eng.dispose()


def test_second_run_is_noop(dburl):
    migrate.migrate(dburl)
    migrate.migrate(dburl)
    eng = create_engine(dburl)
    assert _version(eng) == HEAD
    assert _diffs(eng) == []
    eng.dispose()
