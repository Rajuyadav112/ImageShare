from urllib.parse import urlparse
import httpx
import structlog
from fastapi import APIRouter, Depends, status, BackgroundTasks
from sqlmodel import Session
from app.db.database import get_session
from app.schemas.user import (
    UserCreate,
    UserLogin,
    UserResponse,
    Token,
    RefreshTokenRequest,
    GoogleSyncRequest,
    GoogleExchangeRequest,
)
from app.services.auth_service import AuthService
from app.api.dependencies import get_current_user
from app.models.user import User
from app.services.email_service import EmailService
from app.core.config import settings
from app.core.exceptions import AuraException
from app.core.security import create_access_token, create_refresh_token
from app.core.rate_limit import rate_limit_dependency

logger = structlog.get_logger()
router = APIRouter(tags=["Authentication"])
email_service = EmailService()


def _is_direct_google_oauth_enabled() -> bool:
    cid = (settings.GOOGLE_CLIENT_ID or "").strip()
    secret = (settings.GOOGLE_CLIENT_SECRET or "").strip()
    return bool(cid and secret)


def _is_allowed_redirect_uri(uri: str) -> bool:
    try:
        parsed = urlparse(uri)
    except Exception:
        return False
    if parsed.path.rstrip("/") != "/auth/callback":
        return False
    origin = f"{parsed.scheme}://{parsed.netloc}".lower()
    allowed = {
        "https://www.getimageshare.com",
        "https://getimageshare.com",
        "https://image-share-bay.vercel.app",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        settings.FRONTEND_URL.rstrip("/").lower(),
    }
    return origin in allowed


def get_auth_service(session: Session = Depends(get_session)) -> AuthService:
    return AuthService(session=session)


@router.get("/google/config")
def google_oauth_config():
    """Returns whether direct domain Google OAuth (getimageshare.com) is active."""
    enabled = _is_direct_google_oauth_enabled()
    return {
        "direct_oauth_enabled": enabled,
        "client_id": settings.GOOGLE_CLIENT_ID.strip() if enabled else None,
    }


@router.post(
    "/google/exchange",
    response_model=Token,
    dependencies=[Depends(rate_limit_dependency("auth_google_exchange", limit=15, window_seconds=300))],
)
async def google_oauth_exchange(
    payload: GoogleExchangeRequest,
    background_tasks: BackgroundTasks,
    auth_service: AuthService = Depends(get_auth_service),
):
    if not _is_direct_google_oauth_enabled():
        raise AuraException(
            "Direct Google sign-in is not configured on the server yet.",
            status.HTTP_503_SERVICE_UNAVAILABLE,
        )

    if not _is_allowed_redirect_uri(payload.redirect_uri):
        raise AuraException("Invalid redirect URI.", status.HTTP_400_BAD_REQUEST)

    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            token_resp = await client.post(
                "https://oauth2.googleapis.com/token",
                data={
                    "code": payload.code,
                    "client_id": settings.GOOGLE_CLIENT_ID.strip(),
                    "client_secret": settings.GOOGLE_CLIENT_SECRET.strip(),
                    "redirect_uri": payload.redirect_uri,
                    "grant_type": "authorization_code",
                },
                headers={"Content-Type": "application/x-www-form-urlencoded"},
            )
            if token_resp.status_code != 200:
                logger.warning("google_token_exchange_failed", status=token_resp.status_code, body=token_resp.text[:300])
                raise AuraException(
                    "Google authentication expired or invalid. Please try signing in again.",
                    status.HTTP_401_UNAUTHORIZED,
                )

            token_data = token_resp.json()
            google_access_token = token_data.get("access_token")
            if not google_access_token:
                raise AuraException("Google did not return an access token.", status.HTTP_401_UNAUTHORIZED)

            userinfo_resp = await client.get(
                "https://www.googleapis.com/oauth2/v3/userinfo",
                headers={"Authorization": f"Bearer {google_access_token}"},
            )
            if userinfo_resp.status_code != 200:
                raise AuraException("Could not fetch Google account profile.", status.HTTP_401_UNAUTHORIZED)

            profile = userinfo_resp.json()
    except AuraException:
        raise
    except Exception as e:
        logger.error("google_oauth_network_error", error=str(e))
        raise AuraException("Unable to reach Google authentication servers.", status.HTTP_502_BAD_GATEWAY)

    email = profile.get("email")
    if not email or profile.get("email_verified") is False:
        raise AuraException("A verified Google email address is required.", status.HTTP_400_BAD_REQUEST)

    full_name = profile.get("name") or email.split("@")[0]
    google_sub = str(profile.get("sub") or email)

    user, is_new = auth_service.google_sync_user(
        email=email,
        name=full_name,
        external_id=google_sub,
    )
    if is_new:
        background_tasks.add_task(email_service.send_welcome_email, user.email, user.name or user.email)
        background_tasks.add_task(
            email_service.send_owner_alert,
            f"[ImageShare] New Google Signup: {user.email}",
            "New User Signed Up (Google)",
            {
                "Name": user.name or "N/A",
                "Email": user.email,
                "Method": "Direct Google OAuth",
                "Plan": user.tier,
            },
            user.email,
        )

    return Token(
        access_token=create_access_token(subject=user.id),
        refresh_token=create_refresh_token(subject=user.id),
    )

@router.post(
    "/signup",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(rate_limit_dependency("auth_signup", limit=5, window_seconds=3600))],
)
def signup(
    user_in: UserCreate, 
    background_tasks: BackgroundTasks,
    auth_service: AuthService = Depends(get_auth_service)
):
    user = auth_service.create_user(user_in)
    background_tasks.add_task(email_service.send_welcome_email, user.email, user.name or user.email)
    background_tasks.add_task(
        email_service.send_owner_alert,
        f"[ImageShare] New Email Signup: {user.email}",
        "New User Signed Up (Email)",
        {
            "Name": user.name or "N/A",
            "Email": user.email,
            "Phone": user.phone or "N/A",
            "Method": "Email & Password",
            "Plan": user.tier,
        },
        user.email,
    )
    return user

@router.post(
    "/login",
    response_model=Token,
    dependencies=[Depends(rate_limit_dependency("auth_login", limit=10, window_seconds=300))],
)
def login(user_in: UserLogin, auth_service: AuthService = Depends(get_auth_service)):
    return auth_service.authenticate_user(user_in)

@router.post(
    "/google-sync",
    response_model=Token,
    dependencies=[Depends(rate_limit_dependency("auth_google_sync", limit=15, window_seconds=300))],
)
def google_sync(
    sync_in: GoogleSyncRequest,
    background_tasks: BackgroundTasks,
    auth_service: AuthService = Depends(get_auth_service)
):
    user, is_new = auth_service.google_sync_user(
        email=sync_in.email,
        name=sync_in.name or sync_in.email,
        external_id=sync_in.id
    )
    if is_new:
        background_tasks.add_task(email_service.send_welcome_email, user.email, user.name or user.email)
        background_tasks.add_task(
            email_service.send_owner_alert,
            f"[ImageShare] New Google Signup: {user.email}",
            "New User Signed Up (Google)",
            {
                "Name": user.name or "N/A",
                "Email": user.email,
                "Method": "Direct Google OAuth",
                "Plan": user.tier,
            },
            user.email,
        )
        
    return Token(
        access_token=create_access_token(subject=user.id),
        refresh_token=create_refresh_token(subject=user.id)
    )

@router.post("/refresh", response_model=Token)
def refresh_token(refresh_request: RefreshTokenRequest, auth_service: AuthService = Depends(get_auth_service)):
    return auth_service.refresh_token(refresh_request.refresh_token)

@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)):
    tier = (current_user.tier or "FREE").upper()
    if current_user.is_superadmin or tier == "BUSINESS":
        base_limit = settings.BUSINESS_STORAGE_LIMIT_BYTES
    elif tier == "PRO":
        base_limit = settings.PRO_STORAGE_LIMIT_BYTES
    else:
        base_limit = settings.FREE_STORAGE_LIMIT_BYTES
    extra_bytes = max(0, int(getattr(current_user, "extra_storage_bytes", 0) or 0))
    return UserResponse(
        id=current_user.id,
        email=current_user.email,
        name=current_user.name,
        phone=current_user.phone,
        tier=current_user.tier,
        storage_used=current_user.storage_used,
        extra_storage_bytes=extra_bytes,
        storage_limit_bytes=base_limit + extra_bytes,
        is_active=current_user.is_active,
        is_superadmin=current_user.is_superadmin,
        created_at=current_user.created_at,
    )

