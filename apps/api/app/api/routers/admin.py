from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select, func
from app.db.database import get_session
from app.api.dependencies import get_current_superadmin
from app.models.user import User
from app.models.image import Image, Folder
from app.models.billing import BillingTransaction, UpgradeRequest
from app.schemas.user import UserResponse
from app.services.storage_service import StorageService
from pydantic import BaseModel
from typing import List, Optional

router = APIRouter(prefix="/admin", tags=["Superadmin Dashboard"])
storage_service = StorageService()

class SystemStatsResponse(BaseModel):
    total_users: int
    total_images: int
    total_storage_bytes: int
    pending_upgrade_requests: int = 0

class UserStatusUpdateRequest(BaseModel):
    is_active: bool

class UserTierUpdateRequest(BaseModel):
    tier: str


class ExtraStorageUpdateRequest(BaseModel):
    delta_gb: int = 0
    reset: bool = False

class UpgradeRequestResponse(BaseModel):
    id: str
    user_id: str
    user_email: str
    user_name: Optional[str] = None
    requested_plan: str
    billing_cycle: str
    currency: str
    contact_note: Optional[str] = None
    status: str
    created_at: str

class AdminOverviewResponse(BaseModel):
    profile: UserResponse
    stats: SystemStatsResponse
    users: List[UserResponse]
    upgrade_requests: List[UpgradeRequestResponse]


@router.get("/overview", response_model=AdminOverviewResponse)
def get_admin_overview(
    session: Session = Depends(get_session),
    current_admin: User = Depends(get_current_superadmin),
):
    """
    Single-shot Admin dashboard payload (replaces 4 separate HTTP calls & extra auth queries).
    """
    users = session.exec(select(User).order_by(User.created_at.desc())).all()
    upgrade_rows = session.exec(
        select(UpgradeRequest).order_by(UpgradeRequest.created_at.desc())
    ).all()

    img_row = session.exec(select(func.count(Image.id), func.sum(Image.size))).one()
    total_images = int(img_row[0] or 0)
    total_storage_bytes = int(img_row[1] or 0)
    pending_count = sum(1 for r in upgrade_rows if r.status == "pending")

    return AdminOverviewResponse(
        profile=current_admin,
        stats=SystemStatsResponse(
            total_users=len(users),
            total_images=total_images,
            total_storage_bytes=total_storage_bytes,
            pending_upgrade_requests=pending_count,
        ),
        users=users,
        upgrade_requests=[
            UpgradeRequestResponse(
                id=r.id,
                user_id=r.user_id,
                user_email=r.user_email,
                user_name=r.user_name,
                requested_plan=r.requested_plan,
                billing_cycle=r.billing_cycle,
                currency=r.currency,
                contact_note=r.contact_note,
                status=r.status,
                created_at=r.created_at.isoformat(),
            )
            for r in upgrade_rows
        ],
    )


@router.get("/users", response_model=List[UserResponse])
def get_all_users(
    session: Session = Depends(get_session),
    current_admin = Depends(get_current_superadmin)
):
    """
    Get all users registered in the system, newest signups first (Admin only)
    """
    users = session.exec(select(User).order_by(User.created_at.desc())).all()
    return users

@router.put("/users/{user_id}/status", response_model=UserResponse)
def update_user_status(
    user_id: str,
    payload: UserStatusUpdateRequest,
    session: Session = Depends(get_session),
    current_admin = Depends(get_current_superadmin)
):
    """
    Ban (deactivate) or activate a user account
    """
    user = session.get(User, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Protect owner from being deactivated
    if user.email == "rajuyadav84211@gmail.com" and not payload.is_active:
        raise HTTPException(status_code=400, detail="Cannot deactivate the system owner account")
        
    user.is_active = payload.is_active
    session.add(user)
    session.commit()
    session.refresh(user)
    return user

@router.put("/users/{user_id}/tier", response_model=UserResponse)
def update_user_tier(
    user_id: str,
    payload: UserTierUpdateRequest,
    session: Session = Depends(get_session),
    current_admin = Depends(get_current_superadmin)
):
    """
    Modify a user's subscription tier (FREE, PRO, BUSINESS)
    """
    tier_upper = payload.tier.upper()
    if tier_upper not in ["FREE", "PRO", "BUSINESS"]:
        raise HTTPException(status_code=400, detail="Invalid tier. Allowed values: FREE, PRO, BUSINESS")
        
    user = session.get(User, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
        
    user.tier = tier_upper
    session.add(user)
    session.commit()
    session.refresh(user)
    return user


@router.put("/users/{user_id}/extra-storage", response_model=UserResponse)
def update_user_extra_storage(
    user_id: str,
    payload: ExtraStorageUpdateRequest,
    session: Session = Depends(get_session),
    current_admin = Depends(get_current_superadmin),
):
    """Grant (+1 GB / +5 GB) or reset extra storage add-on bytes for a user."""
    user = session.get(User, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    if payload.reset:
        user.extra_storage_bytes = 0
    else:
        if payload.delta_gb < -100 or payload.delta_gb > 100:
            raise HTTPException(status_code=400, detail="delta_gb must be between -100 and 100")
        current_extra = int(getattr(user, "extra_storage_bytes", 0) or 0)
        user.extra_storage_bytes = max(0, current_extra + (payload.delta_gb * 1024 * 1024 * 1024))

    session.add(user)
    session.commit()
    session.refresh(user)
    return user


@router.delete("/users/{user_id}")
def delete_user(
    user_id: str,
    session: Session = Depends(get_session),
    current_admin = Depends(get_current_superadmin),
):
    """
    Permanently delete a user, their hosted images (R2 + DB), and billing records.
    Owner account cannot be deleted.
    """
    user = session.get(User, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    if user.email == "rajuyadav84211@gmail.com" or user.id == current_admin.id:
        raise HTTPException(status_code=400, detail="Cannot delete the system owner account")

    # 1. Remove all user images from cloud storage + DB
    user_images = session.exec(select(Image).where(Image.user_id == user_id)).all()
    freed_bytes = 0
    for img in user_images:
        freed_bytes += img.size or 0
        try:
            object_name = img.url.split("/")[-1]
            storage_service.delete_image(object_name)
        except Exception:
            pass
        session.delete(img)

    # 1b. Remove user folders
    folder_rows = session.exec(select(Folder).where(Folder.user_id == user_id)).all()
    for folder in folder_rows:
        session.delete(folder)

    # 2. Remove dependent billing & upgrade request rows to satisfy FK constraints
    upgrade_rows = session.exec(select(UpgradeRequest).where(UpgradeRequest.user_id == user_id)).all()
    for row in upgrade_rows:
        session.delete(row)

    tx_rows = session.exec(select(BillingTransaction).where(BillingTransaction.user_id == user_id)).all()
    for row in tx_rows:
        session.delete(row)

    # 3. Delete the user
    session.delete(user)
    session.commit()

    return {
        "status": "deleted",
        "deleted_user_id": user_id,
        "deleted_images": len(user_images),
        "freed_bytes": freed_bytes,
    }

@router.get("/stats", response_model=SystemStatsResponse)
def get_system_stats(
    session: Session = Depends(get_session),
    current_admin = Depends(get_current_superadmin)
):
    """
    Fetch global platform statistics
    """
    # Total Users
    total_users = session.exec(select(func.count(User.id))).one()
    
    # Total Images
    total_images = session.exec(select(func.count(Image.id))).one()
    
    # Total Storage Bytes
    sum_size = session.exec(select(func.sum(Image.size))).one()
    total_storage_bytes = sum_size if sum_size is not None else 0

    # Pending Upgrade Requests
    pending_upgrades = session.exec(
        select(func.count(UpgradeRequest.id)).where(UpgradeRequest.status == "pending")
    ).one()
    
    return SystemStatsResponse(
        total_users=total_users,
        total_images=total_images,
        total_storage_bytes=total_storage_bytes,
        pending_upgrade_requests=pending_upgrades or 0,
    )


@router.get("/upgrade-requests", response_model=List[UpgradeRequestResponse])
def list_upgrade_requests(
    session: Session = Depends(get_session),
    current_admin = Depends(get_current_superadmin),
):
    rows = session.exec(
        select(UpgradeRequest).order_by(UpgradeRequest.created_at.desc())
    ).all()
    return [
        UpgradeRequestResponse(
            id=r.id,
            user_id=r.user_id,
            user_email=r.user_email,
            user_name=r.user_name,
            requested_plan=r.requested_plan,
            billing_cycle=r.billing_cycle,
            currency=r.currency,
            contact_note=r.contact_note,
            status=r.status,
            created_at=r.created_at.isoformat(),
        )
        for r in rows
    ]


@router.post("/upgrade-requests/{request_id}/approve")
def approve_upgrade_request(
    request_id: str,
    session: Session = Depends(get_session),
    current_admin = Depends(get_current_superadmin),
):
    req_row = session.get(UpgradeRequest, request_id)
    if not req_row:
        raise HTTPException(status_code=404, detail="Upgrade request not found")

    user = session.get(User, req_row.user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    plan = req_row.requested_plan.upper()
    if plan == "ADDON_1GB":
        user.extra_storage_bytes = max(0, int(user.extra_storage_bytes or 0)) + (1 * 1024 * 1024 * 1024)
    elif plan == "ADDON_5GB":
        user.extra_storage_bytes = max(0, int(user.extra_storage_bytes or 0)) + (5 * 1024 * 1024 * 1024)
    else:
        if plan not in ("PRO", "BUSINESS"):
            plan = "PRO"
        user.tier = plan

    req_row.status = "approved"
    session.add(user)
    session.add(req_row)
    session.commit()
    return {
        "status": "approved",
        "user_id": user.id,
        "new_tier": user.tier,
        "extra_storage_bytes": int(user.extra_storage_bytes or 0),
    }


@router.post("/upgrade-requests/{request_id}/dismiss")
def dismiss_upgrade_request(
    request_id: str,
    session: Session = Depends(get_session),
    current_admin = Depends(get_current_superadmin),
):
    req_row = session.get(UpgradeRequest, request_id)
    if not req_row:
        raise HTTPException(status_code=404, detail="Upgrade request not found")

    req_row.status = "dismissed"
    session.add(req_row)
    session.commit()
    return {"status": "dismissed", "id": req_row.id}
