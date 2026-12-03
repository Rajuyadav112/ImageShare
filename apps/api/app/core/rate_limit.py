import time
import threading
from collections import deque
from typing import Callable, Optional
from fastapi import Request, status
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import JSONResponse
import structlog

from app.core.exceptions import AuraException

logger = structlog.get_logger()


def get_client_ip(request: Request) -> str:
    """Extract real client IP behind Render / Cloudflare / Vercel reverse proxies."""
    cf_ip = request.headers.get("cf-connecting-ip")
    if cf_ip:
        return cf_ip.strip()
    forwarded_for = request.headers.get("x-forwarded-for")
    if forwarded_for:
        return forwarded_for.split(",")[0].strip()
    real_ip = request.headers.get("x-real-ip")
    if real_ip:
        return real_ip.strip()
    if request.client and request.client.host:
        return request.client.host
    return "unknown"


class SlidingWindowRateLimiter:
    """
    Thread-safe, memory-bounded in-memory sliding-window rate limiter.
    Designed for low-RAM cloud instances (e.g. Render 512MB) with zero external infra.
    """

    def __init__(self, max_buckets: int = 10000):
        self._buckets: dict[str, deque[float]] = {}
        self._lock = threading.Lock()
        self._max_buckets = max_buckets
        self._last_cleanup = time.monotonic()

    def _cleanup_locked(self, now: float) -> None:
        # Periodically evict stale empty buckets to guarantee bounded RAM usage
        if now - self._last_cleanup < 120 and len(self._buckets) < self._max_buckets:
            return
        stale_keys = [k for k, dq in self._buckets.items() if not dq or (now - dq[-1]) > 3600]
        for k in stale_keys:
            self._buckets.pop(k, None)
        # Hard cap safeguard against IP-spoofing floods
        if len(self._buckets) >= self._max_buckets:
            overflow = len(self._buckets) - (self._max_buckets // 2)
            for k in list(self._buckets.keys())[:overflow]:
                self._buckets.pop(k, None)
        self._last_cleanup = now

    def check(self, key: str, limit: int, window_seconds: int) -> tuple[bool, int, int]:
        """
        Returns (allowed, remaining, retry_after_seconds).
        """
        now = time.monotonic()
        cutoff = now - window_seconds

        with self._lock:
            self._cleanup_locked(now)
            dq = self._buckets.get(key)
            if dq is None:
                dq = deque()
                self._buckets[key] = dq

            while dq and dq[0] <= cutoff:
                dq.popleft()

            if len(dq) >= limit:
                retry_after = max(1, int(window_seconds - (now - dq[0])) + 1)
                return False, 0, retry_after

            dq.append(now)
            remaining = max(0, limit - len(dq))
            return True, remaining, 0


# Shared singleton instance
rate_limiter = SlidingWindowRateLimiter()


def enforce_rate_limit(
    request: Request,
    scope: str,
    limit: int,
    window_seconds: int,
    identity: Optional[str] = None,
) -> None:
    """Enforce a strict rate limit for a specific endpoint/scope; raises 429 AuraException if exceeded."""
    actor = identity or get_client_ip(request)
    key = f"{scope}:{actor}"
    allowed, _, retry_after = rate_limiter.check(key, limit, window_seconds)
    if not allowed:
        logger.warning(
            "rate_limit_exceeded",
            scope=scope,
            actor=actor,
            limit=limit,
            window_seconds=window_seconds,
            retry_after=retry_after,
        )
        raise AuraException(
            f"Too many requests. Please wait {retry_after} seconds and try again.",
            status.HTTP_429_TOO_MANY_REQUESTS,
        )


def rate_limit_dependency(scope: str, limit: int, window_seconds: int) -> Callable:
    """FastAPI Depends() factory for IP-based route rate limiting."""
    def _dependency(request: Request):
        enforce_rate_limit(request, scope=scope, limit=limit, window_seconds=window_seconds)
    return _dependency


class GlobalRateLimitMiddleware(BaseHTTPMiddleware):
    """
    Global IP shield: blocks flood/DDoS bursts before requests hit route handlers or DB.
    Exempts /health and CORS preflight OPTIONS requests.
    """

    def __init__(self, app, limit: int = 120, window_seconds: int = 60):
        super().__init__(app)
        self.limit = limit
        self.window_seconds = window_seconds

    async def dispatch(self, request: Request, call_next):
        if request.method == "OPTIONS" or request.url.path in ("/health", "/docs", "/redoc"):
            return await call_next(request)

        ip = get_client_ip(request)
        allowed, remaining, retry_after = rate_limiter.check(
            f"global:{ip}", self.limit, self.window_seconds
        )
        if not allowed:
            logger.warning("global_rate_limit_blocked", ip=ip, path=request.url.path, retry_after=retry_after)
            origin = request.headers.get("origin", "*")
            return JSONResponse(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                content={
                    "success": False,
                    "error": f"Too many requests from your IP. Please retry in {retry_after} seconds.",
                },
                headers={
                    "Retry-After": str(retry_after),
                    "X-RateLimit-Limit": str(self.limit),
                    "X-RateLimit-Remaining": "0",
                    "Access-Control-Allow-Origin": origin,
                    "Access-Control-Allow-Credentials": "true",
                },
            )

        response = await call_next(request)
        response.headers["X-RateLimit-Limit"] = str(self.limit)
        response.headers["X-RateLimit-Remaining"] = str(remaining)
        return response
