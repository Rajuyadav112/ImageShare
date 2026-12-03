from fastapi import APIRouter, Depends, Request
from sqlmodel import Session
from app.db.database import get_session
from app.schemas.ai_chat import ChatInstructionRequest, ChatInstructionResponse
from app.services.ai_chat_service import AIChatService
from app.services.storage_service import StorageService
from app.services.image_processing import ImageProcessingService
from app.api.dependencies import get_current_user
from app.models.user import User
from app.core.rate_limit import enforce_rate_limit

router = APIRouter(tags=["AI Chat"])


def get_ai_chat_service(session: Session = Depends(get_session)) -> AIChatService:
    return AIChatService(
        session=session,
        storage_service=StorageService(),
        image_processor=ImageProcessingService(),
    )


@router.post("/instruction", response_model=ChatInstructionResponse)
async def send_instruction(
    payload: ChatInstructionRequest,
    request: Request,
    current_user: User = Depends(get_current_user),
    ai_service: AIChatService = Depends(get_ai_chat_service),
):
    enforce_rate_limit(
        request,
        scope="ai_chat",
        limit=10,
        window_seconds=600,
        identity=f"user:{current_user.id}",
    )
    host = request.headers.get("host", "localhost:8000")
    scheme = request.headers.get("x-forwarded-proto", request.url.scheme)
    base_url = f"{scheme}://{host}"

    result = await ai_service.process_instruction(
        instruction=payload.instruction,
        user=current_user,
        base_image_url=payload.base_image_url,
        base_url=base_url,
    )
    return ChatInstructionResponse(**result)
