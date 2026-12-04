from fastapi import Request
from slowapi import Limiter


def client_ip_key(request: Request) -> str:
    """Rate-limit bucket key = real client IP.

    `request.client.host` is already the real client IP when uvicorn runs with
    `--proxy-headers` and FORWARDED_ALLOW_IPS trusts the proxy (it rewrites the
    peer from X-Forwarded-For). `CF-Connecting-IP` is preferred only when present
    (Cloudflare in front); it is only safe if the origin is reachable solely via
    the proxy/Cloudflare. A missing client (not seen under uvicorn/TestClient)
    falls back to "unknown".
    """
    cf = request.headers.get("cf-connecting-ip", "").strip()
    if cf:
        return cf
    return request.client.host if request.client else "unknown"


limiter = Limiter(key_func=client_ip_key)
