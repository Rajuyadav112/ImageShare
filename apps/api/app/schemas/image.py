from pydantic import BaseModel
from typing import Optional


class PresignRequest(BaseModel):
    filename: str
    mime_type: str
    size: int
    is_bg_removed: bool = False


class PresignResponse(BaseModel):
    image_id: str
    upload_url: str
    public_url: str
    delete_token: Optional[str] = None


class ImageConfirmRequest(BaseModel):
    image_id: str
    delete_token: Optional[str] = None
    public_url: Optional[str] = None
    size: Optional[int] = 0
    mime_type: Optional[str] = "image/unknown"
    folder_id: Optional[str] = None


class ImageResponse(BaseModel):
    id: str
    url: str
    mime_type: str
    size: int
    created_at: str
    delete_token: Optional[str] = None
    folder_id: Optional[str] = None


class FolderCreateRequest(BaseModel):
    name: str


class FolderResponse(BaseModel):
    id: str
    name: str
    is_public: bool = False
    image_count: int = 0
    created_at: str


class MoveImageFolderRequest(BaseModel):
    folder_id: Optional[str] = None


class ReplacePresignRequest(BaseModel):
    mime_type: str
    size: int


class ReplaceConfirmRequest(BaseModel):
    size: int
    mime_type: str
