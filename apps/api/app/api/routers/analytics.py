from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, Depends
from sqlmodel import Session, select
from app.db.database import get_session
from app.models.user import User
from app.models.image import Image
from app.api.dependencies import get_current_user
from app.schemas.analytics import AnalyticsResponse, DailyUsageItem
from app.core.config import settings

router = APIRouter(tags=["Analytics"])


@router.get("/me", response_model=AnalyticsResponse)
def get_my_analytics(
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    images = session.exec(
        select(Image).where(Image.user_id == current_user.id)
    ).all()

    total_uploads = len(images)
    total_bytes = sum(img.size for img in images)

    # Storage limit based on tier + any extra storage add-on packs
    tier = (current_user.tier or "FREE").upper()
    extra_bytes = max(0, int(getattr(current_user, "extra_storage_bytes", 0) or 0))
    if current_user.is_superadmin or tier == "BUSINESS":
        storage_limit = settings.BUSINESS_STORAGE_LIMIT_BYTES + extra_bytes
        ai_quota_total = 5000
    elif tier == "PRO":
        storage_limit = settings.PRO_STORAGE_LIMIT_BYTES + extra_bytes
        ai_quota_total = 1000
    else:
        storage_limit = settings.FREE_STORAGE_LIMIT_BYTES + extra_bytes
        ai_quota_total = 3

    # Build real 7-day upload history
    today = datetime.now(timezone.utc).date()
    days = [today - timedelta(days=offset) for offset in range(6, -1, -1)]
    buckets = {
        d.isoformat(): {"uploads": 0, "bytes": 0, "label": d.strftime("%a")}
        for d in days
    }

    for img in images:
        if img.created_at:
            img_date = img.created_at.date().isoformat()
            if img_date in buckets:
                buckets[img_date]["uploads"] += 1
                buckets[img_date]["bytes"] += img.size

    daily_usage = [
        DailyUsageItem(
            date=d.isoformat(),
            label=buckets[d.isoformat()]["label"],
            uploads=buckets[d.isoformat()]["uploads"],
            bytes_uploaded=buckets[d.isoformat()]["bytes"],
        )
        for d in days
    ]

    bg_removed_count = sum(1 for img in images if "_nobg" in img.id)

    return AnalyticsResponse(
        total_uploads=total_uploads,
        total_bandwidth_bytes=total_bytes,
        ai_quota_used=min(bg_removed_count, ai_quota_total),
        ai_quota_total=ai_quota_total,
        storage_limit_bytes=storage_limit,
        tier=current_user.tier,
        daily_usage=daily_usage,
    )
