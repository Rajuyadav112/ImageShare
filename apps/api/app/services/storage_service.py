import os
import uuid
import secrets
import boto3
import httpx
from botocore.exceptions import ClientError
from fastapi import status
import structlog

from app.core.config import settings
from app.core.exceptions import AuraException

logger = structlog.get_logger()

MIME_TO_EXT = {
    "image/jpeg": "jpg",
    "image/jpg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "image/gif": "gif",
}

class StorageService:
    def __init__(self):
        self.bucket = settings.R2_BUCKET_NAME
        self.allowed_mime_types = list(MIME_TO_EXT.keys())

        # 1. Check Cloudflare R2 credentials
        r2_placeholders = {
            "",
            "your_cloudflare_account_id",
            "your_real_cloudflare_account_id",
            "your_r2_access_key",
            "your_real_r2_access_key_id",
            "your_r2_secret_key",
            "your_real_r2_secret_access_key",
        }
        is_r2_placeholder = (
            (settings.R2_ACCOUNT_ID or "").strip() in r2_placeholders
            or (settings.R2_ACCESS_KEY_ID or "").strip() in r2_placeholders
            or (settings.R2_SECRET_ACCESS_KEY or "").strip() in r2_placeholders
        )

        if is_r2_placeholder:
            self.r2_configured = False
            self.s3_client = None
        else:
            try:
                self.s3_client = boto3.client(
                    service_name="s3",
                    endpoint_url=f"https://{settings.R2_ACCOUNT_ID}.r2.cloudflarestorage.com",
                    aws_access_key_id=settings.R2_ACCESS_KEY_ID,
                    aws_secret_access_key=settings.R2_SECRET_ACCESS_KEY,
                    region_name="auto",
                )
                self.r2_configured = True
            except Exception as e:
                logger.error("r2_init_failed", error=str(e))
                self.r2_configured = False
                self.s3_client = None

        # 2. Check Supabase Storage credentials (optional alternative to R2)
        self.supabase_configured = bool(
            not self.r2_configured
            and settings.SUPABASE_URL
            and settings.SUPABASE_SERVICE_ROLE_KEY
            and "placeholder" not in settings.SUPABASE_URL
        )

        if not self.r2_configured and not self.supabase_configured:
            logger.warning("cloud_storage_not_configured_using_local_fallback")

    def sanitize_object_name(self, object_name: str) -> str:
        # Prevent path traversal attacks
        return os.path.basename(object_name)

    def generate_presigned_upload(
        self,
        filename: str,
        mime_type: str,
        size: int,
        user_tier: str = "FREE",
        is_anonymous: bool = False,
        base_url: str = "http://localhost:8000",
        is_bg_removed: bool = False,
    ) -> dict:
        if mime_type not in self.allowed_mime_types:
            raise AuraException(
                f"Unsupported file type: {mime_type}. Allowed: JPEG, PNG, WEBP, GIF.",
                status.HTTP_400_BAD_REQUEST,
            )

        if size <= 0:
            raise AuraException("Invalid file size.", status.HTTP_400_BAD_REQUEST)

        if is_anonymous:
            max_size = settings.MAX_UPLOAD_SIZE_ANONYMOUS
        elif user_tier.upper() == "BUSINESS":
            max_size = settings.MAX_UPLOAD_SIZE_BUSINESS
        elif user_tier.upper() == "PRO":
            max_size = settings.MAX_UPLOAD_SIZE_PRO
        else:
            max_size = settings.MAX_UPLOAD_SIZE_FREE

        if size > max_size:
            max_mb = int(max_size / (1024 * 1024))
            raise AuraException(
                f"File size exceeds limit of {max_mb}MB for your plan.",
                status.HTTP_400_BAD_REQUEST,
            )

        raw_id = str(uuid.uuid4())[:8]
        image_id = f"{raw_id}_nobg" if is_bg_removed else raw_id
        # Always derive extension from validated MIME type to avoid spoofed extensions
        extension = MIME_TO_EXT.get(mime_type, "bin")
        object_name = f"{image_id}.{extension}"
        delete_token = secrets.token_urlsafe(16)

        if self.r2_configured:
            try:
                presigned_url = self.s3_client.generate_presigned_url(
                    "put_object",
                    Params={
                        "Bucket": self.bucket,
                        "Key": object_name,
                        "ContentType": mime_type,
                    },
                    ExpiresIn=600,  # 10 minutes
                )
            except ClientError as e:
                logger.error("r2_presign_failed", error=str(e))
                raise AuraException(
                    "Failed to generate cloud upload URL",
                    status.HTTP_500_INTERNAL_SERVER_ERROR,
                )

            return {
                "image_id": image_id,
                "object_name": object_name,
                "upload_url": presigned_url,
                "public_url": f"{settings.R2_PUBLIC_URL_PREFIX.rstrip('/')}/{object_name}",
                "delete_token": delete_token,
            }

        if self.supabase_configured:
            # Direct proxy upload via our backend endpoint -> Supabase Storage
            public_url = (
                f"{settings.SUPABASE_URL.rstrip('/')}/storage/v1/object/public/"
                f"{settings.SUPABASE_STORAGE_BUCKET}/{object_name}"
            )
            return {
                "image_id": image_id,
                "object_name": object_name,
                "upload_url": f"{base_url.rstrip('/')}/api/v1/images/direct-upload/{object_name}",
                "public_url": public_url,
                "delete_token": delete_token,
            }

        # Local development fallback
        return {
            "image_id": image_id,
            "object_name": object_name,
            "upload_url": f"{base_url.rstrip('/')}/api/v1/images/mock-upload/{object_name}",
            "public_url": f"{base_url.rstrip('/')}/static/uploads/{object_name}",
            "delete_token": delete_token,
        }

    def generate_presigned_replace(
        self,
        object_name: str,
        mime_type: str,
        size: int,
        user_tier: str = "PRO",
        base_url: str = "http://localhost:8000",
    ) -> dict:
        """Issue a direct presigned PUT URL overwriting the exact existing R2 object (keeps live URL unchanged)."""
        if mime_type not in self.allowed_mime_types:
            raise AuraException(
                f"Unsupported file type: {mime_type}. Allowed: JPEG, PNG, WEBP, GIF.",
                status.HTTP_400_BAD_REQUEST,
            )
        if size <= 0:
            raise AuraException("Invalid file size.", status.HTTP_400_BAD_REQUEST)

        tier_u = (user_tier or "FREE").upper()
        max_size = (
            settings.MAX_UPLOAD_SIZE_BUSINESS
            if tier_u == "BUSINESS"
            else (settings.MAX_UPLOAD_SIZE_PRO if tier_u == "PRO" else settings.MAX_UPLOAD_SIZE_FREE)
        )
        if size > max_size:
            max_mb = int(max_size / (1024 * 1024))
            raise AuraException(
                f"File size exceeds limit of {max_mb}MB for your plan.",
                status.HTTP_400_BAD_REQUEST,
            )

        safe_name = self.sanitize_object_name(object_name)

        if self.r2_configured:
            try:
                presigned_url = self.s3_client.generate_presigned_url(
                    "put_object",
                    Params={
                        "Bucket": self.bucket,
                        "Key": safe_name,
                        "ContentType": mime_type,
                    },
                    ExpiresIn=600,
                )
            except ClientError as e:
                logger.error("r2_replace_presign_failed", error=str(e))
                raise AuraException(
                    "Failed to generate replacement upload URL",
                    status.HTTP_500_INTERNAL_SERVER_ERROR,
                )
            return {
                "object_name": safe_name,
                "upload_url": presigned_url,
                "public_url": f"{settings.R2_PUBLIC_URL_PREFIX.rstrip('/')}/{safe_name}",
            }

        if self.supabase_configured:
            public_url = (
                f"{settings.SUPABASE_URL.rstrip('/')}/storage/v1/object/public/"
                f"{settings.SUPABASE_STORAGE_BUCKET}/{safe_name}"
            )
            return {
                "object_name": safe_name,
                "upload_url": f"{base_url.rstrip('/')}/api/v1/images/direct-upload/{safe_name}",
                "public_url": public_url,
            }

        return {
            "object_name": safe_name,
            "upload_url": f"{base_url.rstrip('/')}/api/v1/images/mock-upload/{safe_name}",
            "public_url": f"{base_url.rstrip('/')}/static/uploads/{safe_name}",
        }

    def upload_bytes(
        self,
        object_name: str,
        data: bytes,
        content_type: str,
        base_url: str = "http://localhost:8000",
    ) -> str:
        safe_name = self.sanitize_object_name(object_name)

        if self.r2_configured:
            try:
                self.s3_client.put_object(
                    Bucket=self.bucket,
                    Key=safe_name,
                    Body=data,
                    ContentType=content_type,
                )
                return f"{settings.R2_PUBLIC_URL_PREFIX.rstrip('/')}/{safe_name}"
            except Exception as e:
                logger.error("r2_upload_bytes_failed", error=str(e))
                raise AuraException(
                    f"Failed to upload to cloud storage: {str(e)}",
                    status.HTTP_500_INTERNAL_SERVER_ERROR,
                )

        if self.supabase_configured:
            url = (
                f"{settings.SUPABASE_URL.rstrip('/')}/storage/v1/object/"
                f"{settings.SUPABASE_STORAGE_BUCKET}/{safe_name}"
            )
            headers = {
                "apikey": settings.SUPABASE_SERVICE_ROLE_KEY,
                "Authorization": f"Bearer {settings.SUPABASE_SERVICE_ROLE_KEY}",
                "Content-Type": content_type,
                "x-upsert": "true",
            }
            resp = httpx.post(url, content=data, headers=headers, timeout=30.0)
            if resp.status_code not in (200, 201):
                logger.error("supabase_upload_failed", status=resp.status_code, body=resp.text)
                raise AuraException(
                    "Failed to upload image to Supabase Storage",
                    status.HTTP_500_INTERNAL_SERVER_ERROR,
                )
            return (
                f"{settings.SUPABASE_URL.rstrip('/')}/storage/v1/object/public/"
                f"{settings.SUPABASE_STORAGE_BUCKET}/{safe_name}"
            )

        # Local disk fallback
        os.makedirs("static/uploads", exist_ok=True)
        file_path = os.path.join("static/uploads", safe_name)
        with open(file_path, "wb") as f:
            f.write(data)
        return f"{base_url.rstrip('/')}/static/uploads/{safe_name}"

    def download_bytes(self, object_name: str, fallback_url: str | None = None) -> bytes:
        safe_name = self.sanitize_object_name(object_name)

        if self.r2_configured:
            try:
                response = self.s3_client.get_object(Bucket=self.bucket, Key=safe_name)
                return response["Body"].read()
            except Exception as e:
                logger.warning("r2_download_failed_trying_http", error=str(e))

        if not self.r2_configured and not self.supabase_configured:
            file_path = os.path.join("static/uploads", safe_name)
            if os.path.exists(file_path):
                with open(file_path, "rb") as f:
                    return f.read()

        if fallback_url:
            try:
                resp = httpx.get(fallback_url, timeout=30.0)
                if resp.status_code == 200:
                    return resp.content
            except Exception as e:
                logger.error("fallback_http_download_failed", error=str(e))

        raise AuraException("Physical image file not found in storage", status.HTTP_404_NOT_FOUND)

    def delete_image(self, object_name: str) -> bool:
        safe_name = self.sanitize_object_name(object_name)

        if self.r2_configured:
            try:
                self.s3_client.delete_object(Bucket=self.bucket, Key=safe_name)
                return True
            except ClientError as e:
                logger.error("r2_delete_failed", error=str(e))
                return False

        if self.supabase_configured:
            url = (
                f"{settings.SUPABASE_URL.rstrip('/')}/storage/v1/object/"
                f"{settings.SUPABASE_STORAGE_BUCKET}/{safe_name}"
            )
            headers = {
                "apikey": settings.SUPABASE_SERVICE_ROLE_KEY,
                "Authorization": f"Bearer {settings.SUPABASE_SERVICE_ROLE_KEY}",
            }
            try:
                resp = httpx.delete(url, headers=headers, timeout=15.0)
                return resp.status_code in (200, 204, 404)
            except Exception as e:
                logger.error("supabase_delete_failed", error=str(e))
                return False

        try:
            file_path = os.path.join("static/uploads", safe_name)
            if os.path.exists(file_path):
                os.remove(file_path)
            return True
        except Exception as e:
            logger.error("local_delete_failed", error=str(e))
            return False
