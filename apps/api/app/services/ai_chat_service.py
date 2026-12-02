import uuid
import secrets
import httpx
from openai import OpenAI
from fastapi import status
import structlog
from sqlmodel import Session

from app.core.config import settings
from app.services.storage_service import StorageService
from app.services.image_processing import ImageProcessingService
from app.core.exceptions import AuraException
from app.models.image import Image
from app.models.user import User

logger = structlog.get_logger()


class AIChatService:
    def __init__(
        self,
        session: Session,
        storage_service: StorageService,
        image_processor: ImageProcessingService,
    ):
        self.session = session
        self.storage = storage_service
        self.processor = image_processor

    async def process_instruction(
        self,
        instruction: str,
        user: User,
        base_image_url: str | None = None,
        base_url: str = "http://localhost:8000",
    ) -> dict:
        logger.info("ai_instruction_received", instruction=instruction, user_id=user.id)

        api_key = (settings.OPENAI_API_KEY or "").strip()
        if not api_key or api_key in ("sk-placeholder", "sk-proj-your-real-openai-api-key"):
            raise AuraException(
                "AI image generation is not configured yet (OPENAI_API_KEY missing on server).",
                status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        try:
            client = OpenAI(api_key=api_key)
            response = client.images.generate(
                model="dall-e-3",
                prompt=instruction,
                size="1024x1024",
                quality="standard",
                n=1,
            )
            openai_image_url = response.data[0].url

            async with httpx.AsyncClient(timeout=30.0) as http_client:
                img_resp = await http_client.get(openai_image_url)
                if img_resp.status_code != 200:
                    raise ValueError("Failed to download image from OpenAI")
                raw_image_bytes = img_resp.content

            optimized_bytes, mime_type = self.processor.process_and_compress(raw_image_bytes)

            image_id = str(uuid.uuid4())[:8]
            ext = "webp" if mime_type == "image/webp" else "jpg"
            object_name = f"{image_id}.{ext}"

            public_url = self.storage.upload_bytes(
                object_name,
                optimized_bytes,
                mime_type,
                base_url=base_url,
            )

            db_image = Image(
                id=image_id,
                user_id=user.id,
                url=public_url,
                mime_type=mime_type,
                size=len(optimized_bytes),
                is_public=True,
                delete_token=secrets.token_urlsafe(16),
            )
            self.session.add(db_image)
            user.storage_used += db_image.size
            self.session.add(user)
            self.session.commit()

            return {
                "message": "I've generated and saved your image to your gallery!",
                "generated_image_url": public_url,
                "image_id": image_id,
            }

        except AuraException:
            raise
        except Exception as e:
            logger.error("ai_chat_error", error=str(e))
            raise AuraException(
                f"Failed to process AI instruction: {str(e)}",
                status.HTTP_500_INTERNAL_SERVER_ERROR,
            )
