from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.staticfiles import StaticFiles
import os

from app.core.config import settings
from app.core.logging import setup_logging
from app.core.exceptions import AuraException, aura_exception_handler, global_exception_handler
from app.core.rate_limit import GlobalRateLimitMiddleware
from app.db.database import init_db
from app.api.routers import auth, images, ai_chat, analytics, admin, billing

setup_logging()

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    openapi_url=f"{settings.API_V1_STR}/openapi.json",
)

# Build allowed CORS origins cleanly
cors_origins = list(settings.BACKEND_CORS_ORIGINS) if isinstance(settings.BACKEND_CORS_ORIGINS, list) else []
if settings.FRONTEND_URL and settings.FRONTEND_URL not in cors_origins:
    cors_origins.append(settings.FRONTEND_URL.rstrip("/"))

cors_kwargs = {
    "allow_origins": cors_origins,
    "allow_credentials": True,
    "allow_methods": ["*"],
    "allow_headers": ["*"],
}
if settings.ENVIRONMENT.lower() != "production":
    cors_kwargs["allow_origin_regex"] = r"https?://.*"

app.add_middleware(GZipMiddleware, minimum_size=500)
app.add_middleware(GlobalRateLimitMiddleware, limit=120, window_seconds=60)
app.add_middleware(CORSMiddleware, **cors_kwargs)

# Mount static files to serve local fallback uploads
os.makedirs("static/uploads", exist_ok=True)
app.mount("/static", StaticFiles(directory="static"), name="static")

# Exception Handlers
app.add_exception_handler(AuraException, aura_exception_handler)
app.add_exception_handler(Exception, global_exception_handler)


@app.on_event("startup")
def on_startup():
    init_db()


@app.get("/health")
def health_check():
    return {
        "status": "ok",
        "version": settings.VERSION,
        "environment": settings.ENVIRONMENT,
    }


# Include routers
app.include_router(auth.router, prefix=f"{settings.API_V1_STR}/auth")
app.include_router(images.router, prefix=f"{settings.API_V1_STR}/images")
app.include_router(ai_chat.router, prefix=f"{settings.API_V1_STR}/chat")
app.include_router(analytics.router, prefix=f"{settings.API_V1_STR}/analytics")
app.include_router(admin.router, prefix=f"{settings.API_V1_STR}")
app.include_router(billing.router, prefix=f"{settings.API_V1_STR}/billing")
