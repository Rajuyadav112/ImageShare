from __future__ import annotations
from typing import Optional
from sqlmodel import SQLModel, Field
from datetime import datetime, timezone
import uuid


class Folder(SQLModel, table=True):
    id: str = Field(default_factory=lambda: str(uuid.uuid4())[:10], primary_key=True)
    user_id: str = Field(index=True, foreign_key="user.id")
    name: str = Field(max_length=64)
    is_public: bool = Field(default=False)
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class ImageBase(SQLModel):
    user_id: Optional[str] = Field(default=None, foreign_key="user.id")
    folder_id: Optional[str] = Field(default=None, index=True)
    url: str
    mime_type: str
    size: int
    is_public: bool = Field(default=True)


class Image(ImageBase, table=True):
    # Using a short nano ID or CUID is preferred, but for scaffolding we use a short string
    id: str = Field(primary_key=True)
    delete_token: Optional[str] = Field(default=None, unique=True)
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
