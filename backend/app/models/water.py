"""Hydration goal and individual water-glass entries."""

from datetime import date, datetime
from uuid import UUID

from sqlalchemy import (
    CheckConstraint,
    Date,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    Text,
    func,
    text,
)
from sqlalchemy.dialects.postgresql import UUID as PG_UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class HydrationGoal(Base):
    """Per-user daily hydration target (one row per user prevents drift)."""

    __tablename__ = "hydration_goals"

    user_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("profiles.id", ondelete="CASCADE"),
        primary_key=True,
    )
    daily_goal_ml: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default=text("2500")
    )
    glass_size_ml: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default=text("250")
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        onupdate=func.now(),
    )

    __table_args__ = (
        CheckConstraint(
            "daily_goal_ml BETWEEN 500 AND 10000",
            name="daily_goal_range",
        ),
        CheckConstraint(
            "glass_size_ml BETWEEN 50 AND 2000",
            name="glass_size_range",
        ),
    )


class WaterEntry(Base):
    """Individual water intake entry; daily totals are summed dynamically."""

    __tablename__ = "water_entries"

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    user_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("profiles.id", ondelete="CASCADE"),
        nullable=False,
    )
    amount_ml: Mapped[int] = mapped_column(Integer, nullable=False)
    log_date: Mapped[date] = mapped_column(Date, nullable=False)
    client_entry_key: Mapped[str | None] = mapped_column(Text, nullable=True)
    entry_time: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    undone_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    __table_args__ = (
        CheckConstraint(
            "amount_ml > 0 AND amount_ml <= 2000",
            name="amount_ml_positive",
        ),
        Index(
            "uq_water_entries_user_client_key",
            "user_id",
            "client_entry_key",
            unique=True,
            postgresql_where=text("client_entry_key IS NOT NULL"),
        ),
        Index(
            "ix_water_entries_user_log_date_active",
            "user_id",
            text("log_date DESC"),
            postgresql_where=text("undone_at IS NULL"),
        ),
    )
