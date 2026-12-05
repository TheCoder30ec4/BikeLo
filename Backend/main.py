import logging
import os
from contextlib import asynccontextmanager
from pathlib import Path

_IS_DEV = os.getenv("DEPLOYMENT", "False").lower() not in ("true", "1", "yes")


def _configure_logging() -> None:
    """Configure application logging after the server initialises handlers."""
    fmt = "%(asctime)s [%(levelname)s] %(name)s: %(message)s"
    level = logging.DEBUG if _IS_DEV else logging.INFO
    root = logging.getLogger()
    log_level = getattr(logging, settings.LOG_LEVEL, logging.INFO)
    root.setLevel(log_level)
    if not root.handlers:
        handler = logging.StreamHandler()
        handler.setFormatter(logging.Formatter(fmt))
        root.addHandler(handler)


from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from sqlalchemy import text
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from slowapi.errors import RateLimitExceeded
from slowapi.middleware import SlowAPIMiddleware

from config import settings, validate_runtime_settings
from controllers.auth_controller import router as auth_router
from controllers.bike_controller import router as bike_router
from controllers.sell_bike_controller import router as sell_bike_router
from controllers.sell_listing_controller import router as sell_listing_router
from controllers.user_controller import router as user_router
from controllers.lead_controller import router as lead_router
from controllers.spare_part_controller import router as spare_part_router
from DataBase.core import db_dependency
from services.mail_service import MailError
from tables import otp_codes  # noqa: F401
from utils.rate_limit import limiter

_configure_logging()


@asynccontextmanager
async def lifespan(app: FastAPI):
    _configure_logging()
    validate_runtime_settings()
    Path(settings.UPLOAD_DIR).mkdir(parents=True, exist_ok=True)
    (Path(settings.UPLOAD_DIR) / "bikes").mkdir(parents=True, exist_ok=True)
    (Path(settings.UPLOAD_DIR) / "spare_parts").mkdir(parents=True, exist_ok=True)
    (Path(settings.UPLOAD_DIR) / "sell_bikes").mkdir(parents=True, exist_ok=True)
    yield


# Interactive docs and the schema are for dev/staging; production does not publish them.
_docs = {} if _IS_DEV else {"docs_url": None, "redoc_url": None, "openapi_url": None}
app = FastAPI(title="2TruePrice API", lifespan=lifespan, **_docs)

# CORS: allow frontend (Vite default dev origin) to call the API
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=False,  # auth is Bearer header, not cookies
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["X-Total-Count"],
)

# Rate limiting (login/signup: 5/minute per IP)
app.state.limiter = limiter
app.add_middleware(SlowAPIMiddleware)


async def _rate_limited(request: Request, exc: RateLimitExceeded) -> JSONResponse:
    return JSONResponse(status_code=429, content={"detail": "Too many requests"})


app.add_exception_handler(RateLimitExceeded, _rate_limited)


async def _mail_failed(request: Request, exc: MailError) -> JSONResponse:
    logging.getLogger(__name__).error("Mail delivery failed: %s", exc)
    return JSONResponse(status_code=503, content={"detail": "Email service is temporarily unavailable. Please try again."})


app.add_exception_handler(MailError, _mail_failed)

# Auth routes: /auth/signup, /auth/login, /auth/refresh, /auth/me
app.include_router(auth_router)
# Bike routes (admin-only create): /bikes
app.include_router(bike_router)
# Sell-bike form (authenticated user): /sell-bikes
app.include_router(sell_bike_router)
# Simple sell listing: /sell-listings
app.include_router(sell_listing_router)
# User Data (admin & self)
app.include_router(user_router)
# Lead routes
app.include_router(lead_router)
# Spare Part routes
app.include_router(spare_part_router)

# Serve ONLY public images. sell_bikes/ (owner documents) is never mounted; see /sell-bikes/{id}/documents/{kind}.
for _sub in ("bikes", "spare_parts"):
    (Path(settings.UPLOAD_DIR) / _sub).mkdir(parents=True, exist_ok=True)
    app.mount(f"/static/{_sub}", StaticFiles(directory=Path(settings.UPLOAD_DIR) / _sub), name=f"static_{_sub}")


@app.get("/")
def root():
    return {"message": "BikeLo API", "docs": "/docs"}


@app.get("/healthz")
def healthz(db: db_dependency):
    try:
        db.execute(text("SELECT 1"))
    except Exception:
        logging.getLogger(__name__).exception("healthz DB check failed")
        return JSONResponse(status_code=503, content={"status": "degraded", "db": "error"})
    return {"status": "ok", "db": "ok"}


def main():
    import uvicorn

    # reload only when DEPLOYMENT is explicitly set to a false value; unset = safe (no reload)
    reload = os.getenv("DEPLOYMENT", "").strip().lower() in ("false", "0", "no")
    uvicorn.run("main:app", host="0.0.0.0", port=settings.APP_PORT, reload=reload)


if __name__ == "__main__":
    main()
