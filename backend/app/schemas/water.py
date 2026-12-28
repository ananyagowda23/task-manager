"""Pydantic v2 schemas for water tracking & hydration goals."""

from datetime import date, datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class HydrationGoalUpdate(BaseModel):
    daily_goal_ml: int = Field(..., ge=500, le=10000)
    glass_size_ml: int = Field(..., ge=50, le=2000)


class HydrationGoalRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    user_id: UUID
    daily_goal_ml: int
    glass_size_ml: int
    updated_at: datetime


class WaterEntryCreate(BaseModel):
    amount_ml: int = Field(..., gt=0, le=2000)
    log_date: date | None = None
    client_entry_key: str | None = Field(default=None, max_length=120)


class WaterEntryRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    user_id: UUID
    amount_ml: int
    log_date: date
    client_entry_key: str | None
    entry_time: datetime
    created_at: datetime
    undone_at: datetime | None


class WaterDailySummaryRead(BaseModel):
    log_date: date
    total_ml: int
    daily_goal_ml: int
    glass_size_ml: int
    glasses_filled: float
    progress_pct: int
    entries: list[WaterEntryRead]


class WaterHistoryDayRead(BaseModel):
    log_date: date
    total_ml: int
    entry_count: int
