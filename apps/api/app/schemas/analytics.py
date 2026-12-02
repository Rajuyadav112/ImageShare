from pydantic import BaseModel
from typing import List


class DailyUsageItem(BaseModel):
    date: str
    label: str
    uploads: int
    bytes_uploaded: int


class AnalyticsResponse(BaseModel):
    total_uploads: int
    total_bandwidth_bytes: int
    ai_quota_used: int
    ai_quota_total: int
    storage_limit_bytes: int
    tier: str
    daily_usage: List[DailyUsageItem] = []
