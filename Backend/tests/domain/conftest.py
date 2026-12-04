import pytest

PNG = b"\x89PNG\r\n\x1a\n" + b"\x00" * 64
JPEG = b"\xff\xd8\xff\xe0" + b"\x00" * 64
PDF = b"%PDF-1.4\n" + b"0" * 64
GIF = b"GIF89a" + b"\x00" * 64
WEBP = b"RIFF\x00\x00\x00\x00WEBP" + b"\x00" * 32


@pytest.fixture
def admin_h(admin_user, auth_headers):
    return auth_headers(admin_user)


@pytest.fixture
def make_bike(client, admin_h):
    def _make(files=None, **over):
        data = {"make": "Honda", "model_name": "CB350", "description": "nice", "price": "100000", **over}
        r = client.post("/bikes/", headers=admin_h, data=data, files=files)
        assert r.status_code == 200, r.text
        return r.json()

    return _make
