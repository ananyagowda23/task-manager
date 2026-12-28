"""Study timer sessions and shared/custom learning roadmap models."""

from datetime import date, datetime
from decimal import Decimal
from uuid import UUID

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Date,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    Numeric,
    Text,
    UniqueConstraint,
    func,
    text,
)
from sqlalchemy.dialects.postgresql import JSONB, UUID as PG_UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class LearningTrack(Base):
    """
    Hybrid reference table:
    - `user_id IS NULL, is_custom = false`: shared predefined track (read-only)
    - `user_id = auth.uid(), is_custom = true`: user's private custom track
    """

    __tablename__ = "learning_tracks"

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    user_id: Mapped[UUID | None] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("profiles.id", ondelete="CASCADE"),
        nullable=True,
    )
    slug: Mapped[str] = mapped_column(Text, nullable=False)
    number_label: Mapped[str] = mapped_column(Text, nullable=False)
    title: Mapped[str] = mapped_column(Text, nullable=False)
    short_title: Mapped[str] = mapped_column(Text, nullable=False)
    theme_id: Mapped[str] = mapped_column(Text, nullable=False, server_default="sky")
    display_order: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default=text("0")
    )
    is_custom: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("false")
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )

    __table_args__ = (
        CheckConstraint("length(trim(title)) > 0", name="title_not_empty"),
        CheckConstraint("display_order >= 0", name="display_order_non_negative"),
        CheckConstraint(
            "(is_custom = false AND user_id IS NULL) OR (is_custom = true AND user_id IS NOT NULL)",
            name="custom_requires_owner",
        ),
        Index(
            "uq_learning_tracks_shared_slug",
            "slug",
            unique=True,
            postgresql_where=text("user_id IS NULL"),
        ),
        Index(
            "uq_learning_tracks_user_slug",
            "user_id",
            "slug",
            unique=True,
            postgresql_where=text("user_id IS NOT NULL"),
        ),
        Index("ix_learning_tracks_user_order", "user_id", "display_order"),
    )


class RoadmapTopic(Base):
    """
    Hybrid topic table:
    - `user_id IS NULL, is_custom = false`: shared predefined topic (read-only)
    - `user_id = auth.uid(), is_custom = true`: user's private custom topic
    """

    __tablename__ = "roadmap_topics"

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    track_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("learning_tracks.id", ondelete="CASCADE"),
        nullable=False,
    )
    user_id: Mapped[UUID | None] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("profiles.id", ondelete="CASCADE"),
        nullable=True,
    )
    slug: Mapped[str] = mapped_column(Text, nullable=False)
    title: Mapped[str] = mapped_column(Text, nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    tier: Mapped[str] = mapped_column(Text, nullable=False, server_default="core")
    level: Mapped[str] = mapped_column(Text, nullable=False, server_default="beginner")
    estimated_hours: Mapped[Decimal] = mapped_column(
        Numeric(5, 1), nullable=False, server_default=text("1.0")
    )
    default_subtopics: Mapped[list[str]] = mapped_column(
        JSONB, nullable=False, server_default=text("'[]'::jsonb")
    )
    display_order: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default=text("0")
    )
    is_custom: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("false")
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )

    __table_args__ = (
        UniqueConstraint("track_id", "slug", name="uq_roadmap_topics_track_slug"),
        CheckConstraint("length(trim(title)) > 0", name="title_not_empty"),
        CheckConstraint("tier IN ('core','job-ready','advanced')", name="tier_valid"),
        CheckConstraint(
            "level IN ('beginner','intermediate','advanced')", name="level_valid"
        ),
        CheckConstraint("estimated_hours >= 0", name="estimated_hours_non_negative"),
        CheckConstraint("display_order >= 0", name="display_order_non_negative"),
        CheckConstraint(
            "(is_custom = false AND user_id IS NULL) OR (is_custom = true AND user_id IS NOT NULL)",
            name="custom_requires_owner",
        ),
        Index("ix_roadmap_topics_track_order", "track_id", "display_order"),
    )


class RoadmapTopicPrerequisite(Base):
    """Many-to-many prerequisite edges between roadmap topics."""

    __tablename__ = "roadmap_topic_prerequisites"

    topic_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("roadmap_topics.id", ondelete="CASCADE"),
        primary_key=True,
    )
    prerequisite_topic_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("roadmap_topics.id", ondelete="CASCADE"),
        primary_key=True,
    )

    __table_args__ = (
        CheckConstraint(
            "topic_id <> prerequisite_topic_id",
            name="no_self_prerequisite",
        ),
    )


class UserRoadmapProgress(Base):
    """Strictly user-owned progress against visible shared or own custom topics."""

    __tablename__ = "user_roadmap_progress"

    user_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("profiles.id", ondelete="CASCADE"),
        primary_key=True,
    )
    topic_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("roadmap_topics.id", ondelete="CASCADE"),
        primary_key=True,
    )
    status: Mapped[str] = mapped_column(
        Text, nullable=False, server_default="not-started"
    )
    completed_subtopics: Mapped[list[str]] = mapped_column(
        JSONB, nullable=False, server_default=text("'[]'::jsonb")
    )
    custom_subtopics: Mapped[list[str] | None] = mapped_column(JSONB, nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    user_links: Mapped[list[str]] = mapped_column(
        JSONB, nullable=False, server_default=text("'[]'::jsonb")
    )
    started_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    completed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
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
            "status IN ('not-started','learning','practising','completed')",
            name="status_valid",
        ),
        CheckConstraint(
            "status <> 'completed' OR completed_at IS NOT NULL",
            name="completed_requires_timestamp",
        ),
        Index("ix_user_roadmap_progress_user_status", "user_id", "status"),
    )


class StudySession(Base):
    """Focus/study timer session with strict pause/resume state invariants."""

    __tablename__ = "study_sessions"

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    user_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("profiles.id", ondelete="CASCADE"),
        nullable=False,
    )
    linked_topic_id: Mapped[UUID | None] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("roadmap_topics.id", ondelete="SET NULL"),
        nullable=True,
    )
    mode: Mapped[str] = mapped_column(Text, nullable=False, server_default="quick")
    target_seconds: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default=text("1500")
    )
    status: Mapped[str] = mapped_column(Text, nullable=False, server_default="active")
    started_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False
    )
    paused_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    ended_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    paused_duration_seconds: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default=text("0")
    )
    duration_seconds: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default=text("0")
    )
    log_date: Mapped[date] = mapped_column(Date, nullable=False)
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
            "mode IN ('deep','quick','reading','revision')", name="mode_valid"
        ),
        CheckConstraint(
            "status IN ('active','paused','completed','cancelled')",
            name="status_valid",
        ),
        CheckConstraint(
            "target_seconds BETWEEN 60 AND 10800", name="target_seconds_range"
        ),
        CheckConstraint(
            "paused_duration_seconds >= 0", name="paused_duration_non_negative"
        ),
        CheckConstraint("duration_seconds >= 0", name="duration_non_negative"),
        CheckConstraint(
            "(status = 'active' AND paused_at IS NULL AND ended_at IS NULL) OR "
            "(status = 'paused' AND paused_at IS NOT NULL AND ended_at IS NULL) OR "
            "(status IN ('completed','cancelled') AND ended_at IS NOT NULL AND paused_at IS NULL)",
            name="state_timestamps_consistent",
        ),
        CheckConstraint(
            "ended_at IS NULL OR ended_at >= started_at", name="ended_after_start"
        ),
        CheckConstraint(
            "paused_at IS NULL OR paused_at >= started_at", name="paused_after_start"
        ),
        CheckConstraint(
            "ended_at IS NULL OR duration_seconds <= EXTRACT(EPOCH FROM (ended_at - started_at))::int + 1",
            name="duration_within_wall_clock",
        ),
        Index(
            "uq_study_sessions_one_live_per_user",
            "user_id",
            unique=True,
            postgresql_where=text("status IN ('active','paused')"),
        ),
        Index(
            "ix_study_sessions_user_log_date_completed",
            "user_id",
            text("log_date DESC"),
            postgresql_where=text("status = 'completed'"),
        ),
    )
