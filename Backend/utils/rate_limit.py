from fastapi import Request
from slowapi import Limiter


def client_ip_key(request: Request) -> str:
    """Rate-limit bucket key = `request.client.host` only.

    Under `uvicorn --proxy-headers` with FORWARDED_ALLOW_IPS trusting the proxy
    (Coolify), uvicorn already rewrites the peer to the real client IP from
    X-Forwarded-For. Client-supplied headers such as CF-Connecting-IP are NOT
    trusted (we are not behind Cloudflare; any client could spoof them to dodge
    limits). A missing client falls back to "unknown".
    """
    return request.client.host if request.client else "unknown"


limiter = Limiter(key_func=client_ip_key)
