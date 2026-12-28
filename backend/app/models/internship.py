"""Internship applications, interview rounds, prep checklists, and weekly goals."""

from datetime import date, datetime
from uuid import UUID

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Date,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    Text,
    UniqueConstraint,
    func,
    text,
)
from sqlalchemy.dialects.postgresql import JSONB, UUID as PG_UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class InternshipApplication(Base):
    """User-owned internship application record."""

    __tablename__ = "internship_applications"

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    user_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("profiles.id", ondelete="CASCADE"),
        nullable=False,
    )
    company_name: Mapped[str] = mapped_column(Text, nullable=False)
    role: Mapped[str] = mapped_column(Text, nullable=False)
    status: Mapped[str] = mapped_column(
        Text, nullable=False, server_default="interested"
    )
    application_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    deadline: Mapped[date | None] = mapped_column(Date, nullable=True)
    location: Mapped[str | None] = mapped_column(Text, nullable=True)
    work_mode: Mapped[str] = mapped_column(
        Text, nullable=False, server_default="Remote"
    )
    duration: Mapped[str | None] = mapped_column(Text, nullable=True)
    stipend: Mapped[str | None] = mapped_column(Text, nullable=True)
    application_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    required_skills: Mapped[list[str]] = mapped_column(
        JSONB, nullable=False, server_default=text("'[]'::jsonb")
    )
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    follow_up_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        onupdate=func.now(),
    )

    __table_args__ = (
        CheckConstraint("length(trim(company_name)) > 0", name="company_not_empty"),
        CheckConstraint("length(trim(role)) > 0", name="role_not_empty"),
        CheckConstraint(
            "status IN ('interested','preparing','applied','oa','interview','offer','rejected','withdrawn')",
            name="status_valid",
        ),
        CheckConstraint(
            "work_mode IN ('Remote','Hybrid','On-site')",
            name="work_mode_valid",
        ),
        CheckConstraint(
            "application_url IS NULL OR application_url ~* '^https?://'",
            name="application_url_http",
        ),
        Index("ix_internship_apps_user_status", "user_id", "status"),
        Index("ix_internship_apps_user_deadline", "user_id", "deadline"),
        Index("ix_internship_apps_user_follow_up", "user_id", "follow_up_date"),
    )


class InterviewRound(Base):
    """Interview round linked strictly via parent `internship_applications`."""

    __tablename__ = "interview_rounds"

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    application_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("internship_applications.id", ondelete="CASCADE"),
        nullable=False,
    )
    round_number: Mapped[int] = mapped_column(Integer, nullable=False)
    title: Mapped[str | None] = mapped_column(Text, nullable=True)
    scheduled_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    result: Mapped[str | None] = mapped_column(Text, nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        onupdate=func.now(),
    )

    __table_args__ = (
        UniqueConstraint(
            "application_id", "round_number", name="uq_interview_rounds_app_round"
        ),
        CheckConstraint("round_number > 0", name="round_number_positive"),
        CheckConstraint(
            "result IS NULL OR result IN ('pending','passed','failed','rescheduled')",
            name="result_valid",
        ),
        Index("ix_interview_rounds_app_scheduled", "application_id", "scheduled_at"),
    )


class PrepChecklistItem(Base):
    """Interview & career preparation checklist item."""

    __tablename__ = "prep_checklist_items"

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    user_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("profiles.id", ondelete="CASCADE"),
        nullable=False,
    )
    category: Mapped[str] = mapped_column(Text, nullable=False)
    label: Mapped[str] = mapped_column(Text, nullable=False)
    subtitle: Mapped[str | None] = mapped_column(Text, nullable=True)
    done: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("false")
    )
    is_custom: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("false")
    )
    display_order: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default=text("0")
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        onupdate=func.now(),
    )

    __table_args__ = (
        CheckConstraint(
            "category IN ('resume','coding','technical','professional','apply_network','interview_offer')",
            name="category_valid",
        ),
        CheckConstraint("length(trim(label)) > 0", name="label_not_empty"),
        CheckConstraint("display_order >= 0", name="display_order_non_negative"),
        Index(
            "ix_prep_checklist_user_cat_order",
            "user_id",
            "category",
            "display_order",
        ),
    )


class WeeklyCareerGoal(Base):
    """Customizable weekly career target."""

    __tablename__ = "weekly_career_goals"

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    user_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("profiles.id", ondelete="CASCADE"),
        nullable=False,
    )
    title: Mapped[str] = mapped_column(Text, nullable=False)
    current_value: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default=text("0")
    )
    target_value: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default=text("1")
    )
    unit: Mapped[str] = mapped_column(Text, nullable=False, server_default="items")
    week_start_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        onupdate=func.now(),
    )

    __table_args__ = (
        CheckConstraint("length(trim(title)) > 0", name="title_not_empty"),
        CheckConstraint("current_value >= 0", name="current_non_negative"),
        CheckConstraint("target_value > 0", name="target_positive"),
        Index("ix_weekly_career_goals_user_week", "user_id", "week_start_date"),
    )
