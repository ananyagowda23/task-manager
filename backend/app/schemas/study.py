"""Pydantic v2 schemas for study sessions & learning roadmap."""

from datetime import date, datetime
from decimal import Decimal
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator


class StudySessionStart(BaseModel):
    mode: Literal["deep", "quick", "reading", "revision"] = "quick"
    target_seconds: int = Field(default=1500, ge=60, le=10800)
    linked_topic_id: UUID | None = None


class StudySessionCompleteRequest(BaseModel):
    cap_to_target: bool = False


class StudySessionRead(BaseModel):
    id: UUID
    user_id: UUID
    linked_topic_id: UUID | None
    mode: str
    target_seconds: int
    status: str
    started_at: datetime
    paused_at: datetime | None
    ended_at: datetime | None
    paused_duration_seconds: int
    duration_seconds: int
    elapsed_seconds: int
    is_overdue: bool
    log_date: date
    created_at: datetime
    updated_at: datetime


class StudyDailyStatRead(BaseModel):
    log_date: date
    total_seconds: int
    session_count: int


class TrackCreate(BaseModel):
    slug: str = Field(..., min_length=1, max_length=80)
    number_label: str = Field(default="08", min_length=1, max_length=10)
    title: str = Field(..., min_length=1, max_length=120)
    short_title: str = Field(..., min_length=1, max_length=40)
    theme_id: str = Field(default="sky", max_length=24)
    display_order: int = Field(default=0, ge=0)

    @field_validator("title", "short_title", "slug")
    @classmethod
    def strip_required(cls, v: str) -> str:
        s = v.strip()
        if not s:
            raise ValueError("Field cannot be empty.")
        return s


class TrackRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    user_id: UUID | None
    slug: str
    number_label: str
    title: str
    short_title: str
    theme_id: str
    display_order: int
    is_custom: bool
    created_at: datetime


class TopicCreate(BaseModel):
    track_id: UUID
    slug: str = Field(..., min_length=1, max_length=100)
    title: str = Field(..., min_length=1, max_length=160)
    description: str | None = Field(default=None, max_length=600)
    tier: Literal["core", "job-ready", "advanced"] = "core"
    level: Literal["beginner", "intermediate", "advanced"] = "beginner"
    estimated_hours: Decimal = Field(default=Decimal("1.0"), ge=0, le=500)
    default_subtopics: list[str] = Field(default_factory=list)
    prerequisite_topic_ids: list[UUID] = Field(default_factory=list)
    display_order: int = Field(default=0, ge=0)


class TopicRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    track_id: UUID
    user_id: UUID | None
    slug: str
    title: str
    description: str | None
    tier: str
    level: str
    estimated_hours: Decimal
    default_subtopics: list[str]
    display_order: int
    is_custom: bool
    created_at: datetime


class TopicProgressUpsert(BaseModel):
    status: Literal["not-started", "learning", "practising", "completed"]
    completed_subtopics: list[str] = Field(default_factory=list)
    custom_subtopics: list[str] | None = None
    notes: str | None = Field(default=None, max_length=4000)
    user_links: list[str] = Field(default_factory=list)


class TopicProgressRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    user_id: UUID
    topic_id: UUID
    status: str
    completed_subtopics: list[str]
    custom_subtopics: list[str] | None
    notes: str | None
    user_links: list[str]
    started_at: datetime | None
    completed_at: datetime | None
    created_at: datetime
    updated_at: datetime
