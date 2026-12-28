"""Pydantic v2 schemas for Mochi catalogue, stats, and inventory."""

from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class MochiCatalogueItemRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    slug: str
    name: str
    description: str | None
    category: str
    coin_cost: int
    icon_path: str | None
    created_at: datetime


class MochiStatsRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    user_id: UUID
    happiness: int
    affection: int
    pet_count: int
    bonus_coins: int
    spent_coins: int
    room_positions: dict
    updated_at: datetime


class MochiStatsUpdate(BaseModel):
    happiness: int | None = Field(default=None, ge=0, le=100)
    room_positions: dict | None = None


class InventoryItemRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    user_id: UUID
    item_id: UUID
    quantity: int
    is_equipped: bool
    acquired_at: datetime


class BuyItemRequest(BaseModel):
    item_id: UUID


class EquipToggleRequest(BaseModel):
    is_equipped: bool
