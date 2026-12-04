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

LEAD = {"bike_id": 1, "name": "Ann <b>", "phone": "9999999999", "message": "<script>x</script>"}


def test_lead_renders_server_side_and_escapes(client, make_bike, make_user, auth_headers, n8n, monkeypatch):
    from config import settings

    monkeypatch.setattr(settings, "COMPANY_LEAD_INBOX", "leads@example.com")
    monkeypatch.setattr(settings, "N8N_WEBHOOK_SECRET", "s3cret")
    make_bike(make="<i>Honda</i>")
    user = make_user()
    r = client.post("/leads/capture", headers=auth_headers(user), json=LEAD)
    assert r.status_code == 202, r.text
    (call,) = n8n.calls_to("lead")
    import json

    payload = json.loads(call.request.body)
    assert payload["to"] == "leads@example.com"
    assert "<script>" not in payload["html"] and "&lt;script&gt;" in payload["html"]
    assert "&lt;b&gt;" in payload["html"] and "<i>Honda" not in payload["html"]
    assert user.email in payload["html"]
    assert call.request.headers["X-Webhook-Secret"] == "s3cret"


def test_lead_no_secret_header_when_empty(client, make_bike, make_user, auth_headers, n8n, monkeypatch):
    from config import settings

    monkeypatch.setattr(settings, "COMPANY_LEAD_INBOX", "leads@example.com")
    monkeypatch.setattr(settings, "N8N_WEBHOOK_SECRET", "")
    make_bike()
    assert client.post("/leads/capture", headers=auth_headers(make_user()), json=LEAD).status_code == 202
    assert "X-Webhook-Secret" not in n8n.calls_to("lead")[0].request.headers


def test_lead_rejects_extra_fields_and_unknown_bike(client, make_bike, make_user, auth_headers, n8n):
    make_bike()
    h = auth_headers(make_user())
    for extra in ({"html": "<x>"}, {"subject": "s"}, {"recipient": "evil@x.com"}, {"to": "e@x.com"}):
        assert client.post("/leads/capture", headers=h, json={**LEAD, **extra}).status_code == 422
    assert client.post("/leads/capture", headers=h, json={**LEAD, "bike_id": 99}).status_code == 404
    assert n8n.calls_to("lead") == []


def test_lead_requires_auth_and_config(client, make_bike, make_user, auth_headers, monkeypatch):
    from config import settings

    make_bike()
    assert client.post("/leads/capture", json=LEAD).status_code == 401
    monkeypatch.setattr(settings, "COMPANY_LEAD_INBOX", "")
    assert client.post("/leads/capture", headers=auth_headers(make_user()), json=LEAD).status_code == 502


def test_lead_upstream_failure_502_and_no_pii_in_logs(
    client, make_bike, make_user, auth_headers, n8n, monkeypatch, caplog
):
    from config import settings

    monkeypatch.setattr(settings, "COMPANY_LEAD_INBOX", "leads@example.com")
    make_bike()
    user = make_user()
    caplog.set_level(logging.DEBUG)
    n8n.set("lead", status=500)
    assert client.post("/leads/capture", headers=auth_headers(user), json=LEAD).status_code == 502
    n8n.set("lead", status=200)
    assert client.post("/leads/capture", headers=auth_headers(user), json=LEAD).status_code == 202
    text = caplog.text
    assert user.email not in text and "9999999999" not in text and "Ann" not in text
