"""Pydantic v2 schemas for Tonight scheduled reminders & completions."""

from datetime import date, datetime, time
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator


def _check_days(days: list[int]) -> list[int]:
    if not days:
        raise ValueError("repeat_days must contain at least one weekday (0-6).")
    cleaned = sorted({int(d) for d in days})
    if any(d < 0 or d > 6 for d in cleaned):
        raise ValueError("repeat_days must be between 0 (Sun) and 6 (Sat).")
    return cleaned


class ReminderCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=140)
    description: str | None = Field(default=None, max_length=400)
    scheduled_time: time
    color: str = Field(default="#F5D867", max_length=20)
    enabled: bool = True
    repeat_days: list[int] = Field(default_factory=lambda: [0, 1, 2, 3, 4, 5, 6])
    recurrence_rule: str | None = Field(default=None, max_length=200)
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
    def validate_days(cls, v: list[int]) -> list[int]:
        return _check_days(v)


class ReminderUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=140)
    description: str | None = Field(default=None, max_length=400)
    scheduled_time: time | None = None
    color: str | None = Field(default=None, max_length=20)
    enabled: bool | None = None
    repeat_days: list[int] | None = None
    recurrence_rule: str | None = Field(default=None, max_length=200)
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
    def validate_days(cls, v: list[int] | None) -> list[int] | None:
        return None if v is None else _check_days(v)


class ReminderRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    user_id: UUID
    title: str
    description: str | None
    scheduled_time: time
    color: str
    enabled: bool
    repeat_days: list[int]
    recurrence_rule: str | None
    display_order: int
    created_at: datetime
    updated_at: datetime
    deleted_at: datetime | None


class ReminderToggleRequest(BaseModel):
    log_date: date | None = None


class ReminderCompletionRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    reminder_id: UUID
    user_id: UUID
    reminder_title_snapshot: str
    log_date: date
    completed_at: datetime
