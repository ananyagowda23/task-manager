"""Habits, habit completions, Tonight reminders, and reminder completions."""

from datetime import date, datetime, time
from uuid import UUID

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Date,
    DateTime,
    ForeignKey,
    ForeignKeyConstraint,
    Index,
    Integer,
    SmallInteger,
    Text,
    Time,
    UniqueConstraint,
    func,
    text,
)
from sqlalchemy.dialects.postgresql import ARRAY, UUID as PG_UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class Habit(Base):
    """User-owned customizable daily habit definition."""

    __tablename__ = "habits"

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    user_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("profiles.id", ondelete="CASCADE"),
        nullable=False,
    )
    title: Mapped[str] = mapped_column(Text, nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    icon: Mapped[str] = mapped_column(Text, nullable=False, server_default="heart")
    category: Mapped[str] = mapped_column(Text, nullable=False, server_default="Other")
    repeat_days: Mapped[list[int]] = mapped_column(
        ARRAY(SmallInteger),
        nullable=False,
        server_default=text("ARRAY[0,1,2,3,4,5,6]::smallint[]"),
    )
    is_active: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("true")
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
    deleted_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    __table_args__ = (
        UniqueConstraint("id", "user_id", name="uq_habits_id_user_id"),
        CheckConstraint("length(trim(title)) > 0", name="title_not_empty"),
        CheckConstraint("display_order >= 0", name="display_order_non_negative"),
        CheckConstraint(
            "cardinality(repeat_days) > 0 AND repeat_days <@ ARRAY[0,1,2,3,4,5,6]::smallint[]",
            name="repeat_days_valid",
        ),
        Index(
            "ix_habits_user_active_order",
            "user_id",
            "is_active",
            "display_order",
            postgresql_where=text("deleted_at IS NULL"),
        ),
    )


class HabitCompletion(Base):
    """Date-specific completion record (Asia/Kolkata log_date) for a habit."""

    __tablename__ = "habit_completions"

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    habit_id: Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), nullable=False)
    user_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("profiles.id", ondelete="CASCADE"),
        nullable=False,
    )
    habit_title_snapshot: Mapped[str] = mapped_column(Text, nullable=False)
    habit_category_snapshot: Mapped[str] = mapped_column(Text, nullable=False)
    log_date: Mapped[date] = mapped_column(Date, nullable=False)
    completed_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )

    __table_args__ = (
        ForeignKeyConstraint(
            ["habit_id", "user_id"],
            ["habits.id", "habits.user_id"],
            name="fk_habit_completions_habit_owner",
            ondelete="RESTRICT",
        ),
        UniqueConstraint("habit_id", "log_date", name="uq_habit_completions_habit_date"),
        Index("ix_habit_completions_user_date", "user_id", text("log_date DESC")),
        Index("ix_habit_completions_habit_date", "habit_id", text("log_date DESC")),
    )


class Reminder(Base):
    """Scheduled Tonight evening reminder (separate from habits)."""

    __tablename__ = "reminders"

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    user_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("profiles.id", ondelete="CASCADE"),
        nullable=False,
    )
    title: Mapped[str] = mapped_column(Text, nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    scheduled_time: Mapped[time] = mapped_column(Time, nullable=False)
    color: Mapped[str] = mapped_column(Text, nullable=False, server_default="#F5D867")
    enabled: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("true")
    )
    repeat_days: Mapped[list[int]] = mapped_column(
        ARRAY(SmallInteger),
        nullable=False,
        server_default=text("ARRAY[0,1,2,3,4,5,6]::smallint[]"),
    )
    recurrence_rule: Mapped[str | None] = mapped_column(Text, nullable=True)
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
    deleted_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    __table_args__ = (
        UniqueConstraint("id", "user_id", name="uq_reminders_id_user_id"),
        CheckConstraint("length(trim(title)) > 0", name="title_not_empty"),
        CheckConstraint("display_order >= 0", name="display_order_non_negative"),
        CheckConstraint(
            "cardinality(repeat_days) > 0 AND repeat_days <@ ARRAY[0,1,2,3,4,5,6]::smallint[]",
            name="repeat_days_valid",
        ),
        Index(
            "ix_reminders_user_enabled_time",
            "user_id",
            "enabled",
            "scheduled_time",
            postgresql_where=text("deleted_at IS NULL"),
        ),
    )


class ReminderCompletion(Base):
    """Date-specific completion record for a Tonight reminder."""

    __tablename__ = "reminder_completions"

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    reminder_id: Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), nullable=False)
    user_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("profiles.id", ondelete="CASCADE"),
        nullable=False,
    )
    reminder_title_snapshot: Mapped[str] = mapped_column(Text, nullable=False)
    log_date: Mapped[date] = mapped_column(Date, nullable=False)
    completed_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )

    __table_args__ = (
        ForeignKeyConstraint(
            ["reminder_id", "user_id"],
            ["reminders.id", "reminders.user_id"],
            name="fk_reminder_completions_reminder_owner",
            ondelete="RESTRICT",
        ),
        UniqueConstraint(
            "reminder_id", "log_date", name="uq_reminder_completions_reminder_date"
        ),
        Index("ix_reminder_completions_user_date", "user_id", text("log_date DESC")),
        Index("ix_reminder_completions_rem_date", "reminder_id", text("log_date DESC")),
    )
