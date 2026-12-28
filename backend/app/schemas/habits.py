"""Pydantic v2 schemas for habits, completions, and streaks."""

from datetime import date, datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator


def _validate_repeat_days(days: list[int]) -> list[int]:
    if not days:
        raise ValueError("repeat_days must contain at least one weekday (0-6).")
    cleaned = sorted({int(d) for d in days})
    if any(d < 0 or d > 6 for d in cleaned):
        raise ValueError("repeat_days entries must be between 0 (Sun) and 6 (Sat).")
    return cleaned


class HabitCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=120)
    description: str | None = Field(default=None, max_length=400)
    icon: str = Field(default="heart", min_length=1, max_length=32)
    category: str = Field(default="Other", min_length=1, max_length=40)
    repeat_days: list[int] = Field(default_factory=lambda: [0, 1, 2, 3, 4, 5, 6])
    is_active: bool = True
    display_order: int = Field(default=0, ge=0)

    @field_validator("title")
    @classmethod
    def strip_title(cls, v: str) -> str:
        s = v.strip()
        if not s:
            raise ValueError("title cannot be empty.")
        return s

    @field_validator("repeat_days")
    @classmethod
    def check_days(cls, v: list[int]) -> list[int]:
        return _validate_repeat_days(v)


class HabitUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=120)
    description: str | None = Field(default=None, max_length=400)
    icon: str | None = Field(default=None, min_length=1, max_length=32)
    category: str | None = Field(default=None, min_length=1, max_length=40)
    repeat_days: list[int] | None = None
    is_active: bool | None = None
    display_order: int | None = Field(default=None, ge=0)

    @field_validator("title")
    @classmethod
    def strip_title(cls, v: str | None) -> str | None:
        if v is None:
            return None
        s = v.strip()
        if not s:
            raise ValueError("title cannot be empty.")
        return s

    @field_validator("repeat_days")
    @classmethod
    def check_days(cls, v: list[int] | None) -> list[int] | None:
        return None if v is None else _validate_repeat_days(v)


class HabitRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    user_id: UUID
    title: str
    description: str | None
    icon: str
    category: str
    repeat_days: list[int]
    is_active: bool
    display_order: int
    created_at: datetime
    updated_at: datetime
    deleted_at: datetime | None


class HabitReorderRequest(BaseModel):
    ordered_ids: list[UUID] = Field(..., min_length=1)


class HabitToggleRequest(BaseModel):
    log_date: date | None = None


class HabitCompletionRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    habit_id: UUID
    user_id: UUID
    habit_title_snapshot: str
    habit_category_snapshot: str
    log_date: date
    completed_at: datetime


class StreakSummaryRead(BaseModel):
    date: date
    current_streak: int
    today_qualifies: bool
    threshold_for_today: int
    today_completed: int
    today_total: int
    completion_pct: int


class HabitWeeklyPointRead(BaseModel):
    log_date: date
    completed_count: int
