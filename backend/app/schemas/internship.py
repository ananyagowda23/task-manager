"""Pydantic v2 schemas for internships, interview rounds, prep checklists, & weekly goals."""

from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator

ApplicationStatusLiteral = Literal[
    "interested",
    "preparing",
    "applied",
    "oa",
    "interview",
    "offer",
    "rejected",
    "withdrawn",
]
WorkModeLiteral = Literal["Remote", "Hybrid", "On-site"]
RoundResultLiteral = Literal["pending", "passed", "failed", "rescheduled"]
PrepCategoryLiteral = Literal[
    "resume",
    "coding",
    "technical",
    "professional",
    "apply_network",
    "interview_offer",
]


def _check_http_url(v: str | None) -> str | None:
    if v is None:
        return None
    s = v.strip()
    if not s:
        return None
    if not s.lower().startswith(("http://", "https://")):
        raise ValueError("application_url must start with http:// or https://")
    return s


class ApplicationCreate(BaseModel):
    company_name: str = Field(..., min_length=1, max_length=140)
    role: str = Field(..., min_length=1, max_length=140)
    status: ApplicationStatusLiteral = "interested"
    application_date: date | None = None
    deadline: date | None = None
    location: str | None = Field(default=None, max_length=140)
    work_mode: WorkModeLiteral = "Remote"
    duration: str | None = Field(default=None, max_length=80)
    stipend: str | None = Field(default=None, max_length=80)
    application_url: str | None = Field(default=None, max_length=500)
    description: str | None = Field(default=None, max_length=4000)
    required_skills: list[str] = Field(default_factory=list)
    notes: str | None = Field(default=None, max_length=4000)
    follow_up_date: date | None = None

    @field_validator("application_url")
    @classmethod
    def validate_url(cls, v: str | None) -> str | None:
        return _check_http_url(v)


class ApplicationUpdate(BaseModel):
    company_name: str | None = Field(default=None, min_length=1, max_length=140)
    role: str | None = Field(default=None, min_length=1, max_length=140)
    status: ApplicationStatusLiteral | None = None
    application_date: date | None = None
    deadline: date | None = None
    location: str | None = Field(default=None, max_length=140)
    work_mode: WorkModeLiteral | None = None
    duration: str | None = Field(default=None, max_length=80)
    stipend: str | None = Field(default=None, max_length=80)
    application_url: str | None = Field(default=None, max_length=500)
    description: str | None = Field(default=None, max_length=4000)
    required_skills: list[str] | None = None
    notes: str | None = Field(default=None, max_length=4000)
    follow_up_date: date | None = None

    @field_validator("application_url")
    @classmethod
    def validate_url(cls, v: str | None) -> str | None:
        return _check_http_url(v)


class InterviewRoundCreate(BaseModel):
    round_number: int = Field(..., ge=1, le=20)
    title: str | None = Field(default=None, max_length=140)
    scheduled_at: datetime | None = None
    result: RoundResultLiteral | None = None
    notes: str | None = Field(default=None, max_length=2000)


class InterviewRoundUpdate(BaseModel):
    title: str | None = Field(default=None, max_length=140)
    scheduled_at: datetime | None = None
    result: RoundResultLiteral | None = None
    notes: str | None = Field(default=None, max_length=2000)


class InterviewRoundRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    application_id: UUID
    round_number: int
    title: str | None
    scheduled_at: datetime | None
    result: str | None
    notes: str | None
    created_at: datetime
    updated_at: datetime


class ApplicationRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    user_id: UUID
    company_name: str
    role: str
    status: str
    application_date: date | None
    deadline: date | None
    location: str | None
    work_mode: str
    duration: str | None
    stipend: str | None
    application_url: str | None
    description: str | None
    required_skills: list[str]
    notes: str | None
    follow_up_date: date | None
    created_at: datetime
    updated_at: datetime


class PrepItemCreate(BaseModel):
    category: PrepCategoryLiteral
    label: str = Field(..., min_length=1, max_length=200)
    subtitle: str | None = Field(default=None, max_length=240)
    done: bool = False
    is_custom: bool = True
    display_order: int = Field(default=0, ge=0)


class PrepItemUpdate(BaseModel):
    label: str | None = Field(default=None, min_length=1, max_length=200)
    subtitle: str | None = Field(default=None, max_length=240)
    done: bool | None = None
    display_order: int | None = Field(default=None, ge=0)


class PrepItemRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    user_id: UUID
    category: str
    label: str
    subtitle: str | None
    done: bool
    is_custom: bool
    display_order: int
    created_at: datetime
    updated_at: datetime


class WeeklyGoalCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=140)
    current_value: int = Field(default=0, ge=0)
    target_value: int = Field(default=1, ge=1)
    unit: str = Field(default="items", max_length=40)
    week_start_date: date | None = None


class WeeklyGoalUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=140)
    current_value: int | None = Field(default=None, ge=0)
    target_value: int | None = Field(default=None, ge=1)
    unit: str | None = Field(default=None, max_length=40)
    week_start_date: date | None = None


class WeeklyGoalRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    user_id: UUID
    title: str
    current_value: int
    target_value: int
    unit: str
    week_start_date: date | None
    created_at: datetime
    updated_at: datetime


class InternshipSummaryRead(BaseModel):
    total: int
    in_progress: int
    interviews: int
    offers: int
    follow_ups: int
