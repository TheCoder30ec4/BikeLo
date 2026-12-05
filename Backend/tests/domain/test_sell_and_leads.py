import logging

from tests.domain.conftest import JPEG, PDF, PNG


def _submit(client, headers, kind="existing", **files):
    if kind == "existing":
        data = {"vehicle_type": "existing", "registration_no": "KA01AB1234", "brand": "H", "model": "M", "year": "2020"}
    else:
        data = {"vehicle_type": "new", "ex_showroom": "1000", "brand": "H", "model": "M", "year": "2024"}
    return client.post("/sell-bikes/", headers=headers, data=data, files=files)


def test_documents_owner_admin_only(client, make_user, admin_user, auth_headers):
    owner, other = make_user(), make_user()
    r = _submit(client, auth_headers(owner), rc_card=("rc.pdf", PDF, "application/pdf"))
    assert r.status_code == 200, r.text
    sid = r.json()["id"]
    assert r.json()["rc_card_url"] == f"/sell-bikes/{sid}/documents/rc_card"
    assert r.json()["invoice_url"] is None
    url = f"/sell-bikes/{sid}/documents/rc_card"

    ok = client.get(url, headers=auth_headers(owner))
    assert ok.status_code == 200 and ok.content == PDF
    assert ok.headers["cache-control"] == "private, no-store"
    assert ok.headers["content-disposition"].startswith("inline")
    assert client.get(url, headers=auth_headers(admin_user)).status_code == 200
    assert client.get(url, headers=auth_headers(other)).status_code == 403
    assert client.get(url).status_code == 401
    # missing document / submission / bad kind
    assert client.get(f"/sell-bikes/{sid}/documents/invoice", headers=auth_headers(owner)).status_code == 404
    assert client.get("/sell-bikes/9999/documents/rc_card", headers=auth_headers(owner)).status_code == 404
    assert client.get(f"/sell-bikes/{sid}/documents/other", headers=auth_headers(owner)).status_code == 422


def test_sell_bike_document_wrong_magic_415(client, make_user, auth_headers):
    r = _submit(client, auth_headers(make_user()), rc_card=("rc.pdf", b"nope nope", "application/pdf"))
    assert r.status_code == 415


def test_new_vehicle_invoice_png(client, make_user, auth_headers):
    r = _submit(client, auth_headers(make_user()), kind="new", invoice=("i.png", PNG, "image/png"))
    assert r.status_code == 200
    assert r.json()["invoice_url"].endswith("/documents/invoice")


def test_admin_lists_paginated_with_total(client, make_user, admin_user, auth_headers):
    u = make_user()
    for _ in range(3):
        assert _submit(client, auth_headers(u), rc_card=("rc.jpg", JPEG, "image/jpeg")).status_code == 200
    body = {"model": "X", "year": 2020, "no_of_owners": 1, "insurance_available": True,
            "finance_hypothecation": False, "original_rc_available": True}
    for _ in range(3):
        assert client.post("/sell-listings/", headers=auth_headers(u), json=body).status_code == 200

    for path in ("/sell-bikes/", "/sell-listings/"):
        r = client.get(path, headers=auth_headers(admin_user), params={"limit": 2, "offset": 1})
        assert r.status_code == 200
        assert len(r.json()) == 2
        assert r.headers["x-total-count"] == "3"
        assert [x["id"] for x in r.json()] == [2, 1]  # newest first
        assert client.get(path, headers=auth_headers(admin_user), params={"limit": 101}).status_code == 422
        assert client.get(path, headers=auth_headers(admin_user), params={"offset": -1}).status_code == 422
        assert client.get(path, headers=auth_headers(u)).status_code == 403
        assert client.get(path).status_code == 401


# ---- leads

import uuid

import pytest

from config import settings

LEAD = {"name": "Ann <b>", "phone": "9999999999", "message": "<script>x</script>"}
INBOX = "leads@example.com"


@pytest.fixture
def inbox(monkeypatch):
    monkeypatch.setattr(settings, "COMPANY_LEAD_INBOX", INBOX)


@pytest.fixture
def make_part(client, admin_h):
    def _make(**over):
        r = client.post("/spare-parts/", headers=admin_h, data={"name": "Brake <i>Pad</i>", "price": "5", **over})
        assert r.status_code == 200, r.text
        return r.json()

    return _make


def _html(msg):
    return msg.get_body(("html",)).get_content()


def _assert_branded(msg):
    html = _html(msg)
    assert 'src="cid:logo"' in html and "#E10600" in html and "+91 9177877996" in html
    (img,) = [p for p in msg.walk() if p.get_content_maintype() == "image"]
    assert img["Content-ID"] == "<logo>" and img.get_content_type() == "image/png"
    assert msg.get_body(("plain",)) is not None


def test_lead_renders_server_side_and_escapes(client, make_bike, make_user, auth_headers, outbox, inbox):
    bike = make_bike(make="<i>Honda</i>")
    user = make_user()
    r = client.post("/leads/capture", headers=auth_headers(user), json={**LEAD, "bike_id": bike["id"]})
    assert r.status_code == 202, r.text
    (msg,) = outbox.to(INBOX)
    html = _html(msg)
    assert "<script>" not in html and "&lt;script&gt;" in html
    assert "&lt;b&gt;" in html and "<i>Honda" not in html
    assert user.email in html
    assert msg["Reply-To"] == user.email
    _assert_branded(msg)


def test_lead_sends_company_and_confirmation(client, make_bike, make_user, auth_headers, outbox, inbox):
    bike = make_bike()
    user = make_user()
    assert client.post("/leads/capture", headers=auth_headers(user), json={**LEAD, "bike_id": bike["id"]}).status_code == 202
    assert sorted(m["To"] for m in outbox.messages) == sorted([INBOX, user.email])
    conf = outbox.to(user.email)[0]
    assert "<script>" not in _html(conf)
    _assert_branded(conf)


def test_part_lead(client, make_part, make_user, auth_headers, outbox, inbox):
    part = make_part()
    user = make_user()
    r = client.post("/leads/capture", headers=auth_headers(user), json={**LEAD, "part_id": part["id"]})
    assert r.status_code == 202, r.text
    assert len(outbox.messages) == 2
    for m in outbox.messages:
        assert "Brake" in m.get_body(("plain",)).get_content()
        assert "<i>Pad" not in _html(m)


def test_lead_validation(client, make_bike, make_part, make_user, auth_headers, outbox, inbox):
    bike, part = make_bike(), make_part()
    h = auth_headers(make_user())
    for extra in ({"html": "<x>"}, {"subject": "s"}, {"recipient": "evil@x.com"}, {"to": "e@x.com"}):
        assert client.post("/leads/capture", headers=h, json={**LEAD, "bike_id": bike["id"], **extra}).status_code == 422
    # xor: none, both, non-uuid
    assert client.post("/leads/capture", headers=h, json=LEAD).status_code == 422
    both = {**LEAD, "bike_id": bike["id"], "part_id": part["id"]}
    assert client.post("/leads/capture", headers=h, json=both).status_code == 422
    assert client.post("/leads/capture", headers=h, json={**LEAD, "bike_id": 1}).status_code == 422
    # unknown
    assert client.post("/leads/capture", headers=h, json={**LEAD, "bike_id": str(uuid.uuid4())}).status_code == 404
    assert client.post("/leads/capture", headers=h, json={**LEAD, "part_id": str(uuid.uuid4())}).status_code == 404
    assert outbox.messages == []


def test_lead_requires_auth_and_config(client, make_bike, make_user, auth_headers, outbox, monkeypatch):
    body = {**LEAD, "bike_id": make_bike()["id"]}
    assert client.post("/leads/capture", json=body).status_code == 401
    monkeypatch.setattr(settings, "COMPANY_LEAD_INBOX", "")
    assert client.post("/leads/capture", headers=auth_headers(make_user()), json=body).status_code == 503
    assert outbox.messages == []


def test_lead_background_failure_only_logged(client, make_bike, make_user, auth_headers, outbox, inbox, caplog):
    body = {**LEAD, "bike_id": make_bike()["id"]}
    user = make_user()
    caplog.set_level(logging.DEBUG)
    outbox.fail = True
    r = client.post("/leads/capture", headers=auth_headers(user), json=body)
    assert r.status_code == 202 and "simulated" not in r.text
    assert "Background mail failed" in caplog.text
    outbox.fail = False
    assert client.post("/leads/capture", headers=auth_headers(user), json=body).status_code == 202
    text = caplog.text
    assert user.email not in text and "9999999999" not in text and "Ann" not in text


# ---- sell notifications

LISTING = {"model": "Pulsar <script>", "year": 2020, "no_of_owners": 1, "insurance_available": True,
           "finance_hypothecation": False, "original_rc_available": True}


def test_sell_listing_sends_company_and_user_mail(client, make_user, auth_headers, outbox, inbox):
    user = make_user(name="Sam <b>")
    r = client.post("/sell-listings/", headers=auth_headers(user), json=LISTING)
    assert r.status_code == 200, r.text
    (co,) = outbox.to(INBOX)
    (me,) = outbox.to(user.email)
    assert co["Reply-To"] == user.email
    html = _html(co)
    assert "Pulsar" in html and "<script>" not in html and "&lt;script&gt;" in html
    assert user.email in html and user.phone in html and "Sam &lt;b&gt;" in html
    _assert_branded(co)
    _assert_branded(me)


def test_sell_bike_sends_company_and_user_mail(client, make_user, auth_headers, outbox, inbox):
    user = make_user()
    r = _submit(client, auth_headers(user), rc_card=("rc.pdf", PDF, "application/pdf"))
    assert r.status_code == 200, r.text
    (co,) = outbox.to(INBOX)
    assert "KA01AB1234" in co.get_body(("plain",)).get_content()
    assert co["Reply-To"] == user.email
    assert len(outbox.to(user.email)) == 1


def test_sell_saves_without_inbox_and_survives_mail_failure(client, make_user, auth_headers, outbox, monkeypatch):
    user = make_user()
    monkeypatch.setattr(settings, "COMPANY_LEAD_INBOX", "")
    assert client.post("/sell-listings/", headers=auth_headers(user), json=LISTING).status_code == 200
    assert outbox.messages == []
    monkeypatch.setattr(settings, "COMPANY_LEAD_INBOX", INBOX)
    outbox.fail = True
    assert client.post("/sell-listings/", headers=auth_headers(user), json=LISTING).status_code == 200


def test_sell_rate_limited(client, make_user, auth_headers, outbox, inbox):
    h = auth_headers(make_user())
    codes = [client.post("/sell-listings/", headers=h, json=LISTING).status_code for _ in range(6)]
    assert codes[:5] == [200] * 5 and codes[5] == 429


# ---- insurance mails

def test_insurance_mails(client, make_user, auth_headers, outbox, monkeypatch):
    from config import settings

    monkeypatch.setattr(settings, "COMPANY_LEAD_INBOX", "co@example.com")
    u = make_user()
    data = {"vehicle_type": "existing", "registration_no": "KA01", "brand": "Hon\r\nBcc: x@y.z", "model": "M", "year": "2020"}
    r = client.post("/sell-bikes/", headers=auth_headers(u), data=data, files={"rc_card": ("x.pdf", PDF, "application/pdf")})
    assert r.status_code == 200, r.text
    (co,) = outbox.to("co@example.com")
    assert co["Subject"] == "New insurance quote request: Hon Bcc: x@y.z M (Used)"
    assert co["Bcc"] is None and co["Reply-To"] == u.email
    (att,) = list(co.iter_attachments())
    assert att.get_filename() == "rc_card.pdf" and att.get_content_type() == "application/pdf"
    assert att.get_payload(decode=True) == PDF
    (conf,) = outbox.to(u.email)
    assert conf["Subject"] == "We received your insurance request - 2rueprice.com"
    assert "insurance quote" in conf.get_body(("plain",)).get_content()
    assert not list(conf.iter_attachments())


def test_insurance_new_invoice_attachment(client, make_user, auth_headers, outbox, monkeypatch):
    from config import settings

    monkeypatch.setattr(settings, "COMPANY_LEAD_INBOX", "co@example.com")
    r = _submit(client, auth_headers(make_user()), kind="new", invoice=("i.png", PNG, "image/png"))
    assert r.status_code == 200
    (co,) = outbox.to("co@example.com")
    assert co["Subject"].endswith("(New)")
    (att,) = list(co.iter_attachments())
    assert att.get_filename() == "invoice.png" and att.get_content_type() == "image/png"


def test_saving_document_replaces_stale_file_for_reused_id():
    import io

    from fastapi import UploadFile

    from utils.upload import find_sell_bike_document, save_sell_bike_document

    save_sell_bike_document(UploadFile(io.BytesIO(JPEG), filename="old.jpg"), 987654, "rc_card")
    save_sell_bike_document(UploadFile(io.BytesIO(PDF), filename="new.pdf"), 987654, "rc_card")
    path = find_sell_bike_document(987654, "rc_card")
    assert path is not None and path.suffix == ".pdf"
    assert len([n for n in path.parent.iterdir() if n.name.startswith(path.name[:3])]) == 1
