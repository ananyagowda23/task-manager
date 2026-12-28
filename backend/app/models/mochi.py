"""Mochi virtual pet: shared read-only catalogue, user inventory, and pet stats."""

from datetime import datetime
from uuid import UUID

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    SmallInteger,
    Text,
    UniqueConstraint,
    func,
    text,
)
from sqlalchemy.dialects.postgresql import JSONB, UUID as PG_UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class MochiItemCatalogue(Base):
    """Shared read-only catalogue of Mochi accessories, outfits, and room decor."""

    __tablename__ = "mochi_item_catalogue"

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    slug: Mapped[str] = mapped_column(Text, nullable=False, unique=True)
    name: Mapped[str] = mapped_column(Text, nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    category: Mapped[str] = mapped_column(Text, nullable=False)
    coin_cost: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default=text("0")
    )
    icon_path: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )

    __table_args__ = (
        CheckConstraint("length(trim(name)) > 0", name="name_not_empty"),
        CheckConstraint(
            "category IN ('accessory','outfit','decor')", name="category_valid"
        ),
        CheckConstraint("coin_cost >= 0", name="coin_cost_non_negative"),
    )


class UserInventory(Base):
    """Owned Mochi items referencing `mochi_item_catalogue.id`."""

    __tablename__ = "user_inventory"

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    user_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("profiles.id", ondelete="CASCADE"),
        nullable=False,
    )
    item_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("mochi_item_catalogue.id", ondelete="RESTRICT"),
        nullable=False,
    )
    quantity: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default=text("1")
    )
    is_equipped: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("false")
    )
    acquired_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )

    __table_args__ = (
        UniqueConstraint("user_id", "item_id", name="uq_user_inventory_user_item"),
        CheckConstraint("quantity >= 1", name="quantity_positive"),
        Index(
            "ix_user_inventory_user_equipped",
            "user_id",
            postgresql_where=text("is_equipped = true"),
        ),
    )


class MochiStats(Base):
    """Per-user Mochi pet stats, coin counters, and room placement."""

    __tablename__ = "mochi_stats"

    user_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("profiles.id", ondelete="CASCADE"),
        primary_key=True,
    )
    happiness: Mapped[int] = mapped_column(
        SmallInteger, nullable=False, server_default=text("60")
    )
    affection: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default=text("0")
    )
    pet_count: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default=text("0")
    )
    bonus_coins: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default=text("0")
    )
    spent_coins: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default=text("0")
    )
    room_positions: Mapped[dict] = mapped_column(
        JSONB, nullable=False, server_default=text("'{}'::jsonb")
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        onupdate=func.now(),
    )

    __table_args__ = (
        CheckConstraint("happiness BETWEEN 0 AND 100", name="happiness_range"),
        CheckConstraint("affection >= 0", name="affection_non_negative"),
        CheckConstraint("pet_count >= 0", name="pet_count_non_negative"),
        CheckConstraint("bonus_coins >= 0", name="bonus_coins_non_negative"),
        CheckConstraint("spent_coins >= 0", name="spent_coins_non_negative"),
    )
