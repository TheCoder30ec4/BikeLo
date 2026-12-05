from fastapi import Request
from slowapi import Limiter

from config import settings


def client_ip_key(request: Request) -> str:
    """Rate-limit bucket key.

    Default: `request.client.host` only. Under `uvicorn --proxy-headers` with
    FORWARDED_ALLOW_IPS trusting the proxy (Coolify), uvicorn already rewrites
    the peer to the address the proxy saw.

    Behind a Cloudflare Tunnel that address is the tunnel itself, so every
    visitor would share one bucket. With TRUST_CF_CONNECTING_IP=true (set only
    where the public path is Cloudflare, which overwrites the header) the
    CF-Connecting-IP value is used instead. Off by default: any client could
    spoof the header to dodge limits.
    """
    if settings.TRUST_CF_CONNECTING_IP and (cf := request.headers.get("cf-connecting-ip", "").strip()):
        return cf
    return request.client.host if request.client else "unknown"


limiter = Limiter(key_func=client_ip_key)
