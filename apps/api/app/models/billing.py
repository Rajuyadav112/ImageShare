from __future__ import annotations
from typing import Optional
from datetime import datetime, timezone
import uuid
from sqlmodel import SQLModel, Field


class BillingTransaction(SQLModel, table=True):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()), primary_key=True)
    user_id: Optional[str] = Field(default=None, index=True, foreign_key="user.id")
    user_email: Optional[str] = Field(default=None, index=True)
    provider: str = Field(default="dodo_payments")
    event_type: str = Field(default="checkout.created")
    external_id: Optional[str] = Field(default=None, index=True)
    plan_tier: str = Field(default="PRO")
    billing_cycle: str = Field(default="monthly")
    status: str = Field(default="pending")
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
