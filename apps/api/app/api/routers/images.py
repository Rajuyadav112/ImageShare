from datetime import datetime, timezone
from fastapi import APIRouter, Depends, status, Request
from fastapi.responses import Response
from sqlmodel import Session, select, func
from app.db.database import get_session
from app.schemas.image import (
    PresignRequest,
    PresignResponse,
    ImageConfirmRequest,
    ImageResponse,
    FolderCreateRequest,
    FolderResponse,
    MoveImageFolderRequest,
    ReplacePresignRequest,
    ReplaceConfirmRequest,
)
from app.services.storage_service import StorageService
from app.models.image import Image, Folder
from app.models.user import User
from app.api.dependencies import get_current_user
from app.core.exceptions import AuraException
from app.core.config import settings
from app.core.rate_limit import enforce_rate_limit, rate_limit_dependency
import os
import uuid
import secrets

router = APIRouter(tags=["Images"])

FREE_DAILY_AI_LIMIT = 3
PRO_MAX_FOLDERS = 5
BUSINESS_MAX_FOLDERS = 100


def get_storage_service() -> StorageService:
    return StorageService()


def get_user_storage_limit(user: User) -> int:
    tier = (user.tier or "FREE").upper()
    if user.is_superadmin or tier == "BUSINESS":
        base_limit = settings.BUSINESS_STORAGE_LIMIT_BYTES
    elif tier == "PRO":
        base_limit = settings.PRO_STORAGE_LIMIT_BYTES
    else:
        base_limit = settings.FREE_STORAGE_LIMIT_BYTES
    extra = max(0, int(getattr(user, "extra_storage_bytes", 0) or 0))
    return base_limit + extra


def _quota_exceeded_message(user: User, storage_limit: int) -> str:
    limit_mb = int(storage_limit / (1024 * 1024))
    limit_label = f"{limit_mb / 1024:.1f} GB".replace(".0 ", " ") if limit_mb >= 1024 else f"{limit_mb} MB"
    tier = (user.tier or "FREE").upper()
    if tier == "FREE":
        return f"Storage quota reached ({limit_label} limit). Delete unused images, add +1 GB extra storage, or upgrade to Pro."
    if tier == "PRO":
        return f"Storage quota reached ({limit_label} limit). Delete unused images, add +1 GB / +5 GB extra storage, or upgrade to Business (5 GB)."
    return f"Storage quota reached ({limit_label} limit). Delete unused images or add a +5 GB extra storage pack."


def _is_paid_tier(user: User) -> bool:
    tier = (user.tier or "FREE").upper()
    return bool(user.is_superadmin or tier in ("PRO", "BUSINESS"))


def _get_daily_ai_usage(session: Session, user_id: str) -> int:
    start_of_day = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
    count = session.exec(
        select(func.count(Image.id)).where(
            Image.user_id == user_id,
            Image.id.contains("_nobg"),
            Image.created_at >= start_of_day,
        )
    ).one()
    return int(count or 0)


def get_base_url(request: Request) -> str:
    host = request.headers.get("host", "localhost:8000")
    scheme = request.headers.get("x-forwarded-proto", request.url.scheme)
    return f"{scheme}://{host}"


@router.get("/ai-quota")
def get_ai_quota(
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """Returns today's AI background removal usage & tier cap so UI stays in sync with backend enforcement."""
    unlimited = _is_paid_tier(current_user)
    used_today = _get_daily_ai_usage(session, current_user.id)
    return {
        "used_today": used_today,
        "daily_limit": None if unlimited else FREE_DAILY_AI_LIMIT,
        "remaining": None if unlimited else max(0, FREE_DAILY_AI_LIMIT - used_today),
        "unlimited": unlimited,
        "tier": (current_user.tier or "FREE").upper(),
    }


@router.get("/folders", response_model=list[FolderResponse])
def list_folders(
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    folders = session.exec(
        select(Folder)
        .where(Folder.user_id == current_user.id)
        .order_by(Folder.created_at.desc())
    ).all()

    counts_rows = session.exec(
        select(Image.folder_id, func.count(Image.id))
        .where(Image.user_id == current_user.id, Image.folder_id.is_not(None))
        .group_by(Image.folder_id)
    ).all()
    count_map = {row[0]: int(row[1]) for row in counts_rows if row[0]}

    return [
        FolderResponse(
            id=f.id,
            name=f.name,
            is_public=f.is_public,
            image_count=count_map.get(f.id, 0),
            created_at=f.created_at.isoformat(),
        )
        for f in folders
    ]


@router.post("/folders", response_model=FolderResponse, status_code=status.HTTP_201_CREATED)
def create_folder(
    payload: FolderCreateRequest,
    request: Request,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    enforce_rate_limit(
        request,
        scope="folders_create",
        limit=20,
        window_seconds=600,
        identity=f"user:{current_user.id}",
    )

    tier = (current_user.tier or "FREE").upper()
    if not _is_paid_tier(current_user):
        raise AuraException(
            "Folders & Collections are available on Pro (₹499/mo) and Business plans. Upgrade to organize your catalog.",
            status.HTTP_403_FORBIDDEN,
        )

    clean_name = " ".join((payload.name or "").strip().split())
    if len(clean_name) < 1 or len(clean_name) > 50:
        raise AuraException("Folder name must be between 1 and 50 characters.", status.HTTP_400_BAD_REQUEST)

    existing_count = int(
        session.exec(select(func.count(Folder.id)).where(Folder.user_id == current_user.id)).one() or 0
    )
    max_folders = BUSINESS_MAX_FOLDERS if (current_user.is_superadmin or tier == "BUSINESS") else PRO_MAX_FOLDERS
    if existing_count >= max_folders:
        if tier == "PRO" and not current_user.is_superadmin:
            raise AuraException(
                f"Pro plan supports up to {PRO_MAX_FOLDERS} folders. Upgrade to Business (₹999/mo) for unlimited folders.",
                status.HTTP_403_FORBIDDEN,
            )
        raise AuraException("Maximum folder limit reached.", status.HTTP_403_FORBIDDEN)

    folder = Folder(user_id=current_user.id, name=clean_name)
    session.add(folder)
    session.commit()
    session.refresh(folder)

    return FolderResponse(
        id=folder.id,
        name=folder.name,
        is_public=folder.is_public,
        image_count=0,
        created_at=folder.created_at.isoformat(),
    )


@router.delete("/folders/{folder_id}")
def delete_folder(
    folder_id: str,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    folder = session.get(Folder, folder_id)
    if not folder:
        raise AuraException("Folder not found", status.HTTP_404_NOT_FOUND)
    if folder.user_id != current_user.id and not current_user.is_superadmin:
        raise AuraException("You do not have permission to delete this folder", status.HTTP_403_FORBIDDEN)

    # Safely unassign images (never delete user's photos when deleting a folder)
    folder_images = session.exec(select(Image).where(Image.folder_id == folder.id)).all()
    for img in folder_images:
        img.folder_id = None
        session.add(img)

    session.delete(folder)
    session.commit()
    return {"status": "ok", "deleted_folder_id": folder_id}


@router.post("/presign", response_model=PresignResponse)
def get_presigned_url(
    payload: PresignRequest,
    request: Request,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_user),
    storage: StorageService = Depends(get_storage_service),
):
    # Tier-aware upload rate limit per user (10-minute sliding window)
    tier = (current_user.tier or "FREE").upper()
    upload_limit = 300 if (current_user.is_superadmin or tier == "BUSINESS") else (100 if tier == "PRO" else 15)
    enforce_rate_limit(
        request,
        scope="images_presign",
        limit=upload_limit,
        window_seconds=600,
        identity=f"user:{current_user.id}",
    )

    # Enforce Free tier 3/day AI background removal cap on server
    if payload.is_bg_removed and not _is_paid_tier(current_user):
        used_today = _get_daily_ai_usage(session, current_user.id)
        if used_today >= FREE_DAILY_AI_LIMIT:
            raise AuraException(
                f"Free plan includes {FREE_DAILY_AI_LIMIT} AI background removals per day. Upgrade to Pro (₹499/mo) for unlimited HD removals.",
                status.HTTP_403_FORBIDDEN,
            )

    # Enforce total storage quota before issuing upload URL
    storage_limit = get_user_storage_limit(current_user)
    if (current_user.storage_used + payload.size) > storage_limit:
        raise AuraException(
            _quota_exceeded_message(current_user, storage_limit),
            status.HTTP_403_FORBIDDEN,
        )

    base_url = get_base_url(request)
    data = storage.generate_presigned_upload(
        filename=payload.filename,
        mime_type=payload.mime_type,
        size=payload.size,
        user_tier=current_user.tier or "FREE",
        is_anonymous=False,
        base_url=base_url,
        is_bg_removed=payload.is_bg_removed,
    )
    return PresignResponse(**data)


@router.post("/confirm", response_model=ImageResponse, status_code=status.HTTP_201_CREATED)
def confirm_upload(
    request: ImageConfirmRequest,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    existing = session.get(Image, request.image_id)
    if existing:
        raise AuraException("Image ID already exists.", status.HTTP_409_CONFLICT)

    file_size = max(0, request.size or 0)
    storage_limit = get_user_storage_limit(current_user)
    if (current_user.storage_used + file_size) > storage_limit:
        raise AuraException(
            _quota_exceeded_message(current_user, storage_limit),
            status.HTTP_403_FORBIDDEN,
        )

    valid_folder_id = None
    if request.folder_id:
        folder = session.get(Folder, request.folder_id)
        if folder and (folder.user_id == current_user.id or current_user.is_superadmin):
            valid_folder_id = folder.id

    image_url = (
        request.public_url
        if request.public_url
        else f"{settings.R2_PUBLIC_URL_PREFIX.rstrip('/')}/{request.image_id}"
    )

    db_image = Image(
        id=request.image_id,
        url=image_url,
        mime_type=request.mime_type or "image/unknown",
        size=file_size,
        user_id=current_user.id,
        folder_id=valid_folder_id,
        delete_token=request.delete_token,
    )

    session.add(db_image)
    current_user.storage_used += db_image.size
    session.add(current_user)

    session.commit()
    session.refresh(db_image)

    return ImageResponse(
        id=db_image.id,
        url=db_image.url,
        mime_type=db_image.mime_type,
        size=db_image.size,
        created_at=db_image.created_at.isoformat(),
        delete_token=db_image.delete_token,
        folder_id=db_image.folder_id,
    )


@router.put("/direct-upload/{object_name}")
async def direct_upload(
    object_name: str,
    request: Request,
    storage: StorageService = Depends(get_storage_service),
):
    content = await request.body()
    content_type = request.headers.get("content-type", "application/octet-stream")
    if content_type not in storage.allowed_mime_types:
        raise AuraException(f"Unsupported content type: {content_type}", status.HTTP_400_BAD_REQUEST)
    if len(content) > settings.MAX_UPLOAD_SIZE_BUSINESS:
        raise AuraException("Uploaded payload exceeds maximum allowed size.", status.HTTP_400_BAD_REQUEST)

    base_url = get_base_url(request)
    public_url = storage.upload_bytes(object_name, content, content_type, base_url=base_url)
    return {"status": "ok", "public_url": public_url}


@router.put("/mock-upload/{object_name}")
async def mock_upload(
    object_name: str,
    request: Request,
    storage: StorageService = Depends(get_storage_service),
):
    safe_name = storage.sanitize_object_name(object_name)
    content = await request.body()
    if len(content) > settings.MAX_UPLOAD_SIZE_BUSINESS:
        raise AuraException("Uploaded payload exceeds maximum allowed size.", status.HTTP_400_BAD_REQUEST)

    os.makedirs("static/uploads", exist_ok=True)
    file_path = os.path.join("static/uploads", safe_name)
    with open(file_path, "wb") as f:
        f.write(content)

    return {"status": "ok", "message": "Mock upload successful"}


@router.get("/me", response_model=list[ImageResponse])
def get_my_images(
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    images = session.exec(
        select(Image)
        .where(Image.user_id == current_user.id)
        .order_by(Image.created_at.desc())
    ).all()

    return [
        ImageResponse(
            id=img.id,
            url=img.url,
            mime_type=img.mime_type,
            size=img.size,
            created_at=img.created_at.isoformat(),
            delete_token=img.delete_token,
            folder_id=img.folder_id,
        )
        for img in images
    ]


@router.get(
    "/public/{image_id}",
    response_model=ImageResponse,
    dependencies=[Depends(rate_limit_dependency("images_public", limit=60, window_seconds=60))],
)
def get_public_image(
    image_id: str,
    session: Session = Depends(get_session),
):
    image = session.get(Image, image_id)
    if not image or not image.is_public:
        raise AuraException("Image not found", status.HTTP_404_NOT_FOUND)

    return ImageResponse(
        id=image.id,
        url=image.url,
        mime_type=image.mime_type,
        size=image.size,
        created_at=image.created_at.isoformat(),
    )


@router.patch("/{image_id}/folder", response_model=ImageResponse)
def move_image_to_folder(
    image_id: str,
    payload: MoveImageFolderRequest,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    image = session.get(Image, image_id)
    if not image:
        raise AuraException("Image not found", status.HTTP_404_NOT_FOUND)
    if image.user_id != current_user.id and not current_user.is_superadmin:
        raise AuraException("You do not have permission to organize this image", status.HTTP_403_FORBIDDEN)

    target_folder_id = payload.folder_id
    if target_folder_id:
        if not _is_paid_tier(current_user):
            raise AuraException(
                "Folders are a Pro & Business feature. Upgrade to organize images into collections.",
                status.HTTP_403_FORBIDDEN,
            )
        folder = session.get(Folder, target_folder_id)
        if not folder or (folder.user_id != current_user.id and not current_user.is_superadmin):
            raise AuraException("Target folder not found", status.HTTP_404_NOT_FOUND)
        image.folder_id = folder.id
    else:
        image.folder_id = None

    session.add(image)
    session.commit()
    session.refresh(image)

    return ImageResponse(
        id=image.id,
        url=image.url,
        mime_type=image.mime_type,
        size=image.size,
        created_at=image.created_at.isoformat(),
        delete_token=image.delete_token,
        folder_id=image.folder_id,
    )


@router.post("/{image_id}/replace-presign")
def replace_image_presign(
    image_id: str,
    payload: ReplacePresignRequest,
    request: Request,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_user),
    storage: StorageService = Depends(get_storage_service),
):
    """Pro/Business exclusive: overwrite an existing hosted image while keeping the exact same live URL."""
    enforce_rate_limit(
        request,
        scope="images_replace",
        limit=30,
        window_seconds=600,
        identity=f"user:{current_user.id}",
    )

    if not _is_paid_tier(current_user):
        raise AuraException(
            "Replace Image (Keep Same URL) is a Pro & Business feature. Upgrade to Pro (₹499/mo).",
            status.HTTP_403_FORBIDDEN,
        )

    image = session.get(Image, image_id)
    if not image:
        raise AuraException("Image not found", status.HTTP_404_NOT_FOUND)
    if image.user_id != current_user.id and not current_user.is_superadmin:
        raise AuraException("You do not have permission to replace this image", status.HTTP_403_FORBIDDEN)

    size_delta = max(0, payload.size - (image.size or 0))
    storage_limit = get_user_storage_limit(current_user)
    if (current_user.storage_used + size_delta) > storage_limit:
        raise AuraException(
            _quota_exceeded_message(current_user, storage_limit),
            status.HTTP_403_FORBIDDEN,
        )

    object_name = image.url.split("/")[-1]
    base_url = get_base_url(request)
    data = storage.generate_presigned_replace(
        object_name=object_name,
        mime_type=payload.mime_type,
        size=payload.size,
        user_tier=current_user.tier or "PRO",
        base_url=base_url,
    )
    return {
        "image_id": image.id,
        "upload_url": data["upload_url"],
        "public_url": image.url,
    }


@router.post("/{image_id}/replace-confirm", response_model=ImageResponse)
def replace_image_confirm(
    image_id: str,
    payload: ReplaceConfirmRequest,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    if not _is_paid_tier(current_user):
        raise AuraException("Replace Image is a Pro & Business feature.", status.HTTP_403_FORBIDDEN)

    image = session.get(Image, image_id)
    if not image:
        raise AuraException("Image not found", status.HTTP_404_NOT_FOUND)
    if image.user_id != current_user.id and not current_user.is_superadmin:
        raise AuraException("You do not have permission to modify this image", status.HTTP_403_FORBIDDEN)

    old_size = image.size or 0
    new_size = max(0, payload.size)
    image.size = new_size
    image.mime_type = payload.mime_type or image.mime_type

    current_user.storage_used = max(0, (current_user.storage_used or 0) - old_size + new_size)
    session.add(image)
    session.add(current_user)
    session.commit()
    session.refresh(image)

    return ImageResponse(
        id=image.id,
        url=image.url,
        mime_type=image.mime_type,
        size=image.size,
        created_at=image.created_at.isoformat(),
        delete_token=image.delete_token,
        folder_id=image.folder_id,
    )


@router.get("/{image_id}/raw")
def get_raw_image_bytes(
    image_id: str,
    request: Request,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_user),
    storage: StorageService = Depends(get_storage_service),
):
    """Lightweight CORS-safe image proxy so browser-side AI can read any user image cleanly."""
    enforce_rate_limit(
        request,
        scope="images_raw_proxy",
        limit=30,
        window_seconds=300,
        identity=f"user:{current_user.id}",
    )
    image = session.get(Image, image_id)
    if not image:
        raise AuraException("Image not found", status.HTTP_404_NOT_FOUND)

    if image.user_id != current_user.id and not current_user.is_superadmin:
        raise AuraException("You do not have permission to access this image", status.HTTP_403_FORBIDDEN)

    object_name = image.url.split("/")[-1]
    raw_bytes = storage.download_bytes(object_name, fallback_url=image.url)
    return Response(content=raw_bytes, media_type=image.mime_type or "application/octet-stream")


@router.delete("/{image_id}")
def delete_image(
    image_id: str,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_user),
    storage: StorageService = Depends(get_storage_service),
):
    image = session.get(Image, image_id)
    if not image:
        raise AuraException("Image not found", status.HTTP_404_NOT_FOUND)

    if image.user_id != current_user.id and not current_user.is_superadmin:
        raise AuraException(
            "You do not have permission to delete this image",
            status.HTTP_403_FORBIDDEN,
        )

    object_name = image.url.split("/")[-1]
    storage.delete_image(object_name)

    owner = current_user
    if image.user_id and image.user_id != current_user.id:
        owner = session.get(User, image.user_id)

    if owner:
        owner.storage_used = max(0, owner.storage_used - image.size)
        session.add(owner)

    session.delete(image)
    session.commit()

    return {"status": "ok", "message": "Image deleted successfully"}


@router.post("/{image_id}/remove-bg", response_model=ImageResponse)
def remove_image_background(
    image_id: str,
    request: Request,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_user),
    storage: StorageService = Depends(get_storage_service),
):
    enforce_rate_limit(
        request,
        scope="images_remove_bg",
        limit=5,
        window_seconds=600,
        identity=f"user:{current_user.id}",
    )
    image = session.get(Image, image_id)
    if not image:
        raise AuraException("Image not found", status.HTTP_404_NOT_FOUND)

    if image.user_id != current_user.id and not current_user.is_superadmin:
        raise AuraException(
            "You do not have permission to modify this image",
            status.HTTP_403_FORBIDDEN,
        )

    object_name = image.url.split("/")[-1]
    input_bytes = storage.download_bytes(object_name, fallback_url=image.url)

    try:
        import rembg
        output_bytes = rembg.remove(input_bytes)
    except Exception as e:
        raise AuraException(
            f"Failed to remove background: {str(e)}",
            status.HTTP_500_INTERNAL_SERVER_ERROR,
        )

    owner = current_user
    if image.user_id and image.user_id != current_user.id:
        owner = session.get(User, image.user_id)

    if owner:
        storage_limit = get_user_storage_limit(owner)
        if (owner.storage_used + len(output_bytes)) > storage_limit:
            raise AuraException(
                "Storage quota exceeded. Please free up space before processing.",
                status.HTTP_403_FORBIDDEN,
            )

    new_id = f"{image_id}_nobg"
    if session.get(Image, new_id):
        new_id = f"{image_id}_nobg_{str(uuid.uuid4())[:4]}"

    base_name = object_name.rsplit(".", 1)[0]
    new_object_name = f"{base_name}_nobg_{str(uuid.uuid4())[:4]}.png"

    base_url = get_base_url(request)
    public_url = storage.upload_bytes(
        new_object_name,
        output_bytes,
        "image/png",
        base_url=base_url,
    )

    new_db_image = Image(
        id=new_id,
        url=public_url,
        mime_type="image/png",
        size=len(output_bytes),
        user_id=current_user.id,
        folder_id=image.folder_id,
        delete_token=secrets.token_urlsafe(16),
    )

    session.add(new_db_image)
    if owner:
        owner.storage_used += new_db_image.size
        session.add(owner)

    session.commit()
    session.refresh(new_db_image)

    return ImageResponse(
        id=new_db_image.id,
        url=new_db_image.url,
        mime_type=new_db_image.mime_type,
        size=new_db_image.size,
        created_at=new_db_image.created_at.isoformat(),
        delete_token=new_db_image.delete_token,
        folder_id=new_db_image.folder_id,
    )
