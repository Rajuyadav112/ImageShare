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


class UpgradeRequest(SQLModel, table=True):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()), primary_key=True)
    user_id: str = Field(index=True, foreign_key="user.id")
    user_email: str = Field(index=True)
    user_name: Optional[str] = None
    requested_plan: str = Field(default="PRO")
    billing_cycle: str = Field(default="monthly")
    currency: str = Field(default="INR")
    contact_note: Optional[str] = None
    status: str = Field(default="pending", index=True)  # pending | approved | dismissed
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
