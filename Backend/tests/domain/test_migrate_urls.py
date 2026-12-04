from sqlalchemy import text

from migrate import STATEMENTS
from tables.sell_bikes import SellBike


def test_migrate_rewrites_legacy_static_urls(db, make_user):
    u = make_user()
    row = SellBike(
        user_id=u.id, vehicle_type="existing", brand="a", model="b", year=2020,
        invoice_url="/static/sell_bikes/1/invoice_x.pdf", rc_card_url="/static/sell_bikes/1/rc_y.png",
    )
    db.add(row)
    db.commit()
    for stmt in STATEMENTS:
        if stmt.startswith("UPDATE"):
            db.execute(text(stmt))
    db.commit()
    db.refresh(row)
    assert row.invoice_url == f"/sell-bikes/{row.id}/documents/invoice"
    assert row.rc_card_url == f"/sell-bikes/{row.id}/documents/rc_card"
