"""Vision Board categories and items (metadata only; images live in Storage)."""

from datetime import date, datetime
from decimal import Decimal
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
    Numeric,
    SmallInteger,
    Text,
    UniqueConstraint,
    func,
    text,
)
from sqlalchemy.dialects.postgresql import UUID as PG_UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class VisionCategory(Base):
    """User-owned Vision Board category."""

    __tablename__ = "vision_categories"

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    user_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("profiles.id", ondelete="CASCADE"),
        nullable=False,
    )
    slug: Mapped[str] = mapped_column(Text, nullable=False)
    label: Mapped[str] = mapped_column(Text, nullable=False)
    color: Mapped[str] = mapped_column(Text, nullable=False)
    is_custom: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("false")
    )
    display_order: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default=text("0")
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )

    __table_args__ = (
        UniqueConstraint("id", "user_id", name="uq_vision_categories_id_user_id"),
        UniqueConstraint("user_id", "slug", name="uq_vision_categories_user_slug"),
        CheckConstraint("length(trim(label)) > 0", name="label_not_empty"),
        CheckConstraint("display_order >= 0", name="display_order_non_negative"),
    )


class VisionItem(Base):
    """Vision Board card metadata; image files live in Supabase Storage."""

    __tablename__ = "vision_items"

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    user_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("profiles.id", ondelete="CASCADE"),
        nullable=False,
    )
    category_id: Mapped[UUID | None] = mapped_column(
        PG_UUID(as_uuid=True), nullable=True
    )
    title: Mapped[str] = mapped_column(Text, nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    # Path inside private `vision-board` Supabase Storage bucket: `{user_id}/{item_id}.<ext>`
    storage_path: Mapped[str | None] = mapped_column(Text, nullable=True)
    target_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    favorite: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("false")
    )
    layout: Mapped[str] = mapped_column(
        Text, nullable=False, server_default="standard"
    )
    tint: Mapped[str] = mapped_column(Text, nullable=False, server_default="cream")
    sticker: Mapped[str] = mapped_column(Text, nullable=False, server_default="none")
    track_progress: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("false")
    )
    progress_pct: Mapped[int] = mapped_column(
        SmallInteger, nullable=False, server_default=text("0")
    )
    x_pos: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default=text("0")
    )
    y_pos: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default=text("0")
    )
    width: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default=text("260")
    )
    height: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default=text("260")
    )
    z_index: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default=text("0")
    )
    rotation: Mapped[Decimal] = mapped_column(
        Numeric(4, 2), nullable=False, server_default=text("0")
    )
    order_index: Mapped[int] = mapped_column(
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
        ForeignKeyConstraint(
            ["category_id", "user_id"],
            ["vision_categories.id", "vision_categories.user_id"],
            name="fk_vision_items_category_owner",
            ondelete="SET NULL",
        ),
        CheckConstraint("length(trim(title)) > 0", name="title_not_empty"),
        CheckConstraint(
            "layout IN ('standard','tall','wide','quote')", name="layout_valid"
        ),
        CheckConstraint(
            "tint IN ('cream','pink','sage','butter','sky','lavender')",
            name="tint_valid",
        ),
        CheckConstraint(
            "sticker IN ('none','star','flower','heart','sparkle','moon')",
            name="sticker_valid",
        ),
        CheckConstraint("progress_pct BETWEEN 0 AND 100", name="progress_pct_range"),
        CheckConstraint("width > 0 AND height > 0", name="dimensions_positive"),
        CheckConstraint("rotation BETWEEN -45 AND 45", name="rotation_range"),
        CheckConstraint("order_index >= 0", name="order_index_non_negative"),
        Index("ix_vision_items_user_order", "user_id", "order_index"),
        Index(
            "ix_vision_items_user_favorites",
            "user_id",
            "order_index",
            postgresql_where=text("favorite = true"),
        ),
    )
