import base64
import hashlib
import hmac
import json
import time
from typing import Optional

import httpx
import structlog
from fastapi import APIRouter, BackgroundTasks, Depends, Request, status
from pydantic import BaseModel
from sqlmodel import Session, select

from app.api.dependencies import get_current_user
from app.core.config import settings
from app.core.exceptions import AuraException
from app.core.rate_limit import enforce_rate_limit
from app.db.database import get_session
from app.models.billing import BillingTransaction, UpgradeRequest
from app.models.user import User
from app.services.email_service import EmailService

logger = structlog.get_logger()
router = APIRouter(tags=["Billing & Global Payments"])
email_service = EmailService()


class CheckoutRequest(BaseModel):
    plan: str  # "PRO" or "BUSINESS"
    billing_cycle: str = "monthly"  # "monthly" or "yearly"


class UpgradeRequestCreate(BaseModel):
    plan: str  # "PRO" or "BUSINESS"
    billing_cycle: str = "monthly"
    currency: str = "INR"
    contact_note: Optional[str] = None


class CheckoutResponse(BaseModel):
    checkout_url: str
    session_id: str
    environment: str


def _dodo_base_url() -> str:
    env = (settings.DODO_PAYMENTS_ENV or "test_mode").strip().lower()
    if env in ("live", "live_mode", "production"):
        return "https://live.dodopayments.com"
    return "https://test.dodopayments.com"


def _get_product_id(plan: str, billing_cycle: str) -> Optional[str]:
    plan_u = plan.upper()
    cycle_l = billing_cycle.lower()
    mapping = {
        ("PRO", "monthly"): settings.DODO_PRODUCT_PRO_MONTHLY,
        ("PRO", "yearly"): settings.DODO_PRODUCT_PRO_YEARLY or settings.DODO_PRODUCT_PRO_MONTHLY,
        ("BUSINESS", "monthly"): settings.DODO_PRODUCT_BUSINESS_MONTHLY,
        ("BUSINESS", "yearly"): settings.DODO_PRODUCT_BUSINESS_YEARLY or settings.DODO_PRODUCT_BUSINESS_MONTHLY,
        ("ADDON_1GB", "monthly"): settings.DODO_PRODUCT_ADDON_1GB,
        ("ADDON_1GB", "yearly"): settings.DODO_PRODUCT_ADDON_1GB,
        ("ADDON_5GB", "monthly"): settings.DODO_PRODUCT_ADDON_5GB,
        ("ADDON_5GB", "yearly"): settings.DODO_PRODUCT_ADDON_5GB,
    }
    pid = mapping.get((plan_u, cycle_l))
    return pid.strip() if pid and pid.strip() else None


def _validate_addon_eligibility(user: User, plan: str) -> None:
    """Storage add-ons are strictly for active Pro/Business subscribers (prevents Free users bypassing Pro)."""
    if plan not in ("ADDON_1GB", "ADDON_5GB"):
        return
    tier = (user.tier or "FREE").upper()
    if not (user.is_superadmin or tier in ("PRO", "BUSINESS")):
        raise AuraException(
            "Extra Storage Add-Ons are exclusive to Pro and Business subscribers. Upgrade to Pro (₹499/mo) first.",
            status.HTTP_403_FORBIDDEN,
        )
    if tier == "PRO" and not user.is_superadmin:
        if plan == "ADDON_5GB":
            raise AuraException(
                "Need +5 GB? Upgrade to Business (₹999/mo) for 5 GB storage plus exclusive Business tools.",
                status.HTTP_403_FORBIDDEN,
            )
        current_extra_gb = int((user.extra_storage_bytes or 0) // (1024 * 1024 * 1024))
        if current_extra_gb >= 2:
            raise AuraException(
                "Pro supports up to +2 GB in storage add-ons (3 GB total). Upgrade to Business (₹999/mo) for 5 GB+.",
                status.HTTP_403_FORBIDDEN,
            )
def _is_dodo_configured() -> bool:
    key = (settings.DODO_PAYMENTS_API_KEY or "").strip()
    return bool(key and "placeholder" not in key.lower())


def _verify_standard_webhook(raw_body: bytes, webhook_id: str, webhook_ts: str, webhook_sig: str, secret: str) -> bool:
    """
    Verify Dodo Payments webhook signature following the Standard Webhooks spec:
    signed_content = "{webhook_id}.{webhook_timestamp}.{raw_body}"
    secret format: "whsec_<base64>"
    """
    if not webhook_id or not webhook_ts or not webhook_sig or not secret:
        return False

    # Replay attack protection (5 minute tolerance)
    try:
        ts_int = int(webhook_ts)
        if abs(int(time.time()) - ts_int) > 300:
            return False
    except ValueError:
        return False

    secret_part = secret.split("whsec_", 1)[1] if secret.startswith("whsec_") else secret
    try:
        key_bytes = base64.b64decode(secret_part)
    except Exception:
        key_bytes = secret_part.encode("utf-8")

    signed_payload = f"{webhook_id}.{webhook_ts}.".encode("utf-8") + raw_body
    expected_digest = base64.b64encode(
        hmac.new(key_bytes, signed_payload, hashlib.sha256).digest()
    ).decode("utf-8")

    # Header can contain space-delimited versioned signatures like "v1,<b64> v1,<b64>"
    for token in webhook_sig.split(" "):
        parts = token.strip().split(",", 1)
        if len(parts) == 2 and parts[0] == "v1":
            if hmac.compare_digest(expected_digest, parts[1]):
                return True
    return False


@router.get("/config")
def get_billing_config():
    """Public billing capability check so frontend knows if live/test checkout is active."""
    enabled = _is_dodo_configured() and bool(
        _get_product_id("PRO", "monthly") or _get_product_id("BUSINESS", "monthly")
    )
    return {
        "provider": "dodo_payments",
        "payments_enabled": enabled,
        "environment": settings.DODO_PAYMENTS_ENV,
        "plans_available": {
            "PRO": bool(_get_product_id("PRO", "monthly")),
            "BUSINESS": bool(_get_product_id("BUSINESS", "monthly")),
            "ADDON_1GB": bool(_get_product_id("ADDON_1GB", "monthly")),
            "ADDON_5GB": bool(_get_product_id("ADDON_5GB", "monthly")),
        },
    }


@router.post("/checkout", response_model=CheckoutResponse)
async def create_checkout_session(
    payload: CheckoutRequest,
    request: Request,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    enforce_rate_limit(
        request,
        scope="billing_checkout",
        limit=10,
        window_seconds=300,
        identity=f"user:{current_user.id}",
    )

    plan = payload.plan.strip().upper()
    cycle = payload.billing_cycle.strip().lower()
    if plan not in ("PRO", "BUSINESS", "ADDON_1GB", "ADDON_5GB"):
        raise AuraException("Invalid plan selected.", status.HTTP_400_BAD_REQUEST)
    if cycle not in ("monthly", "yearly"):
        raise AuraException("Invalid billing cycle. Choose monthly or yearly.", status.HTTP_400_BAD_REQUEST)

    _validate_addon_eligibility(current_user, plan)

    if not _is_dodo_configured():
        raise AuraException(
            "Online checkout is being activated. Please use Request Upgrade or check back shortly.",
            status.HTTP_503_SERVICE_UNAVAILABLE,
        )

    product_id = _get_product_id(plan, cycle)
    if not product_id:
        raise AuraException(
            f"Product ID for {plan} ({cycle}) is not configured yet on the server.",
            status.HTTP_503_SERVICE_UNAVAILABLE,
        )

    frontend_base = settings.FRONTEND_URL.rstrip("/")
    return_url = f"{frontend_base}/dashboard?payment=success&plan={plan}"

    addon_gb = "1" if plan == "ADDON_1GB" else ("5" if plan == "ADDON_5GB" else "")

    request_body = {
        "product_cart": [
            {
                "product_id": product_id,
                "quantity": 1,
            }
        ],
        "customer": {
            "email": current_user.email,
            "name": current_user.name or current_user.email.split("@")[0],
        },
        "metadata": {
            "user_id": str(current_user.id),
            "user_email": current_user.email,
            "target_tier": plan,
            "billing_cycle": cycle,
            "addon_gb": addon_gb,
        },
        "return_url": return_url,
    }

    url = f"{_dodo_base_url()}/checkouts"
    headers = {
        "Authorization": f"Bearer {settings.DODO_PAYMENTS_API_KEY}",
        "Content-Type": "application/json",
    }

    try:
        async with httpx.AsyncClient(timeout=20.0) as client:
            resp = await client.post(url, json=request_body, headers=headers)
    except Exception as e:
        logger.error("dodo_checkout_network_error", error=str(e))
        raise AuraException("Unable to reach payment gateway. Please try again.", status.HTTP_502_BAD_GATEWAY)

    if resp.status_code not in (200, 201):
        logger.error("dodo_checkout_failed", status_code=resp.status_code, body=resp.text[:500])
        raise AuraException(
            "Failed to initialize checkout session. Please try again shortly.",
            status.HTTP_502_BAD_GATEWAY,
        )

    data = resp.json()
    checkout_url = data.get("checkout_url")
    session_id = data.get("session_id") or data.get("id") or ""
    if not checkout_url:
        raise AuraException("Payment gateway did not return a checkout URL.", status.HTTP_502_BAD_GATEWAY)

    tx = BillingTransaction(
        user_id=current_user.id,
        user_email=current_user.email,
        provider="dodo_payments",
        event_type="checkout.created",
        external_id=session_id,
        plan_tier=plan,
        billing_cycle=cycle,
        status="pending",
    )
    session.add(tx)
    session.commit()

    return CheckoutResponse(
        checkout_url=checkout_url,
        session_id=session_id,
        environment=settings.DODO_PAYMENTS_ENV,
    )


@router.post("/upgrade-request", status_code=status.HTTP_201_CREATED)
def create_upgrade_request(
    payload: UpgradeRequestCreate,
    request: Request,
    background_tasks: BackgroundTasks,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """Save a manual upgrade request to DB and immediately notify the site owner."""
    enforce_rate_limit(
        request,
        scope="billing_upgrade_request",
        limit=5,
        window_seconds=600,
        identity=f"user:{current_user.id}",
    )

    plan = payload.plan.strip().upper()
    cycle = payload.billing_cycle.strip().lower()
    currency = payload.currency.strip().upper()
    if plan not in ("PRO", "BUSINESS", "ADDON_1GB", "ADDON_5GB"):
        raise AuraException("Invalid plan or storage add-on selected.", status.HTTP_400_BAD_REQUEST)
    _validate_addon_eligibility(current_user, plan)
    if cycle not in ("monthly", "yearly"):
        cycle = "monthly"
    if currency not in ("INR", "USD"):
        currency = "INR"

    clean_note = (payload.contact_note or "").strip()[:300] or None

    req_row = UpgradeRequest(
        user_id=current_user.id,
        user_email=current_user.email,
        user_name=current_user.name,
        requested_plan=plan,
        billing_cycle=cycle,
        currency=currency,
        contact_note=clean_note,
        status="pending",
    )
    session.add(req_row)
    session.commit()
    session.refresh(req_row)

    background_tasks.add_task(
        email_service.send_owner_alert,
        f"[ImageShare] Upgrade Request: {plan} ({cycle}) — {current_user.email}",
        f"New {plan} Plan Upgrade Request",
        {
            "User Name": current_user.name or "N/A",
            "User Email": current_user.email,
            "User Phone": current_user.phone or "N/A",
            "Requested Plan": f"{plan} ({cycle.title()} / {currency})",
            "Contact / Note": clean_note or "None provided",
            "Current Tier": current_user.tier,
        },
        current_user.email,
    )

    return {
        "id": req_row.id,
        "status": req_row.status,
        "requested_plan": req_row.requested_plan,
        "billing_cycle": req_row.billing_cycle,
        "message": "Upgrade request recorded. Our team will contact you shortly.",
    }


@router.post("/webhook")
async def dodo_payments_webhook(
    request: Request,
    background_tasks: BackgroundTasks,
    session: Session = Depends(get_session),
):
    raw_body = await request.body()
    webhook_secret = (settings.DODO_PAYMENTS_WEBHOOK_KEY or "").strip()

    if not webhook_secret:
        logger.error("dodo_webhook_secret_missing")
        raise AuraException("Webhook verification secret not configured", status.HTTP_503_SERVICE_UNAVAILABLE)

    webhook_id = request.headers.get("webhook-id", "")
    webhook_ts = request.headers.get("webhook-timestamp", "")
    webhook_sig = request.headers.get("webhook-signature", "")

    if not _verify_standard_webhook(raw_body, webhook_id, webhook_ts, webhook_sig, webhook_secret):
        logger.warning("dodo_webhook_invalid_signature", webhook_id=webhook_id)
        raise AuraException("Invalid webhook signature", status.HTTP_400_BAD_REQUEST)

    try:
        payload = json.loads(raw_body.decode("utf-8"))
    except Exception:
        raise AuraException("Malformed JSON payload", status.HTTP_400_BAD_REQUEST)

    event_type = str(payload.get("type") or "")
    data = payload.get("data") or {}
    metadata = data.get("metadata") or {}
    customer = data.get("customer") or {}

    user_id = metadata.get("user_id")
    user_email = metadata.get("user_email") or customer.get("email")
    target_tier = str(metadata.get("target_tier") or "").strip().upper()
    billing_cycle = str(metadata.get("billing_cycle") or "monthly").lower()
    external_id = str(
        data.get("subscription_id") or data.get("payment_id") or webhook_id or ""
    )

    # Locate user by user_id first, then fallback to customer email
    user = session.get(User, user_id) if user_id else None
    if not user and user_email:
        user = session.exec(select(User).where(User.email == user_email)).first()

    # Determine tier or storage add-on from product_id / product_cart if metadata wasn't attached
    addon_gb_raw = str(metadata.get("addon_gb") or "").strip()
    addon_gb_int = int(addon_gb_raw) if addon_gb_raw.isdigit() else 0

    pid = str(data.get("product_id") or "")
    if not pid and isinstance(data.get("product_cart"), list) and data["product_cart"]:
        first_item = data["product_cart"][0]
        if isinstance(first_item, dict):
            pid = str(first_item.get("product_id") or "")

    if addon_gb_int == 0:
        if target_tier == "ADDON_1GB" or (pid and settings.DODO_PRODUCT_ADDON_1GB and pid == settings.DODO_PRODUCT_ADDON_1GB.strip()):
            addon_gb_int = 1
            target_tier = "ADDON_1GB"
        elif target_tier == "ADDON_5GB" or (pid and settings.DODO_PRODUCT_ADDON_5GB and pid == settings.DODO_PRODUCT_ADDON_5GB.strip()):
            addon_gb_int = 5
            target_tier = "ADDON_5GB"

    if addon_gb_int == 0 and target_tier not in ("PRO", "BUSINESS"):
        business_ids = {
            p.strip()
            for p in (settings.DODO_PRODUCT_BUSINESS_MONTHLY, settings.DODO_PRODUCT_BUSINESS_YEARLY)
            if p and p.strip()
        }
        target_tier = "BUSINESS" if (pid and pid in business_ids) else "PRO"

    tx_status = "received"

    # Idempotency check so retried webhooks never double-credit storage add-ons
    already_processed = False
    if external_id:
        existing_tx = session.exec(
            select(BillingTransaction).where(
                BillingTransaction.external_id == external_id,
                BillingTransaction.event_type == event_type,
                BillingTransaction.status.in_(("succeeded", "cancelled")),
            )
        ).first()
        already_processed = existing_tx is not None

    if event_type in ("subscription.active", "subscription.renewed", "payment.succeeded"):
        tx_status = "succeeded"
        if user and not already_processed:
            if addon_gb_int > 0:
                if event_type in ("subscription.active", "payment.succeeded"):
                    user.extra_storage_bytes = max(0, int(user.extra_storage_bytes or 0)) + (
                        addon_gb_int * 1024 * 1024 * 1024
                    )
                    session.add(user)
                    logger.info("dodo_storage_addon_credited", user_id=user.id, addon_gb=addon_gb_int, event=event_type)
            else:
                user.tier = target_tier
                session.add(user)
                logger.info("dodo_user_upgraded", user_id=user.id, tier=target_tier, event=event_type)
            background_tasks.add_task(
                email_service.send_owner_alert,
                f"[ImageShare] Paid Upgrade: {target_tier} — {user.email}",
                f"Payment Confirmed ({event_type})",
                {
                    "User Name": user.name or "N/A",
                    "User Email": user.email,
                    "Product": f"+{addon_gb_int} GB Extra Storage" if addon_gb_int > 0 else target_tier,
                    "Billing Cycle": billing_cycle,
                    "Dodo Event": event_type,
                },
                user.email,
            )

    elif event_type in ("subscription.cancelled", "subscription.expired", "subscription.failed"):
        tx_status = "cancelled"
        if user and not already_processed:
            if addon_gb_int > 0:
                user.extra_storage_bytes = max(
                    0,
                    int(user.extra_storage_bytes or 0) - (addon_gb_int * 1024 * 1024 * 1024),
                )
                session.add(user)
                logger.info("dodo_storage_addon_removed", user_id=user.id, addon_gb=addon_gb_int, event=event_type)
            elif not user.is_superadmin:
                user.tier = "FREE"
                session.add(user)
                logger.info("dodo_user_downgraded", user_id=user.id, event=event_type)

    tx = BillingTransaction(
        user_id=user.id if user else None,
        user_email=user.email if user else user_email,
        provider="dodo_payments",
        event_type=event_type,
        external_id=external_id,
        plan_tier=target_tier,
        billing_cycle=billing_cycle,
        status=tx_status,
    )
    session.add(tx)
    session.commit()

    return {"status": "ok", "event": event_type}


@router.get("/history")
def get_my_billing_history(
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    rows = session.exec(
        select(BillingTransaction)
        .where(BillingTransaction.user_id == current_user.id)
        .order_by(BillingTransaction.created_at.desc())
    ).all()
    return [
        {
            "id": r.id,
            "event_type": r.event_type,
            "plan_tier": r.plan_tier,
            "billing_cycle": r.billing_cycle,
            "status": r.status,
            "created_at": r.created_at.isoformat(),
        }
        for r in rows
    ]
