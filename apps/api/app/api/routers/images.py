from fastapi import APIRouter, Depends, status, Request
from fastapi.responses import Response
from sqlmodel import Session, select
from app.db.database import get_session
from app.schemas.image import PresignRequest, PresignResponse, ImageConfirmRequest, ImageResponse
from app.services.storage_service import StorageService
from app.models.image import Image
from app.models.user import User
from app.api.dependencies import get_current_user
from app.core.exceptions import AuraException
from app.core.config import settings
from app.core.rate_limit import enforce_rate_limit, rate_limit_dependency
import os
import uuid
import secrets

router = APIRouter(tags=["Images"])


def get_storage_service() -> StorageService:
    return StorageService()


def get_user_storage_limit(user: User) -> int:
    tier = (user.tier or "FREE").upper()
    if user.is_superadmin or tier == "BUSINESS":
        return settings.BUSINESS_STORAGE_LIMIT_BYTES
    if tier == "PRO":
        return settings.PRO_STORAGE_LIMIT_BYTES
    return settings.FREE_STORAGE_LIMIT_BYTES


def get_base_url(request: Request) -> str:
    host = request.headers.get("host", "localhost:8000")
    scheme = request.headers.get("x-forwarded-proto", request.url.scheme)
    return f"{scheme}://{host}"


@router.post("/presign", response_model=PresignResponse)
def get_presigned_url(
    payload: PresignRequest,
    request: Request,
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

    # Enforce total storage quota before issuing upload URL
    storage_limit = get_user_storage_limit(current_user)
    if (current_user.storage_used + payload.size) > storage_limit:
        limit_mb = int(storage_limit / (1024 * 1024))
        raise AuraException(
            f"Storage quota exceeded ({limit_mb}MB limit). Delete old images or upgrade to PRO.",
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
        limit_mb = int(storage_limit / (1024 * 1024))
        raise AuraException(
            f"Storage quota exceeded ({limit_mb}MB limit).",
            status.HTTP_403_FORBIDDEN,
        )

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
    )
