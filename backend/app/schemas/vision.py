"""Pydantic v2 schemas for Vision Board categories & items."""

from datetime import date, datetime
from decimal import Decimal
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

VisionLayoutLiteral = Literal["standard", "tall", "wide", "quote"]
VisionTintLiteral = Literal["cream", "pink", "sage", "butter", "sky", "lavender"]
VisionStickerLiteral = Literal["none", "star", "flower", "heart", "sparkle", "moon"]


class VisionCategoryCreate(BaseModel):
    slug: str = Field(..., min_length=1, max_length=60)
    label: str = Field(..., min_length=1, max_length=80)
    color: str = Field(default="#E07AB5", max_length=24)
    is_custom: bool = True
    display_order: int = Field(default=0, ge=0)


class VisionCategoryUpdate(BaseModel):
    label: str | None = Field(default=None, min_length=1, max_length=80)
    color: str | None = Field(default=None, max_length=24)
    display_order: int | None = Field(default=None, ge=0)


class VisionCategoryRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    user_id: UUID
    slug: str
    label: str
    color: str
    is_custom: bool
    display_order: int
    created_at: datetime


class VisionItemCreate(BaseModel):
    category_id: UUID | None = None
    title: str = Field(..., min_length=1, max_length=160)
    description: str | None = Field(default=None, max_length=600)
    storage_path: str | None = Field(default=None, max_length=300)
    target_date: date | None = None
    notes: str | None = Field(default=None, max_length=2000)
    favorite: bool = False
    layout: VisionLayoutLiteral = "standard"
    tint: VisionTintLiteral = "cream"
    sticker: VisionStickerLiteral = "none"
    track_progress: bool = False
    progress_pct: int = Field(default=0, ge=0, le=100)
    x_pos: int = 0
    y_pos: int = 0
    width: int = Field(default=260, gt=0, le=4000)
    height: int = Field(default=260, gt=0, le=4000)
    z_index: int = 0
    rotation: Decimal = Field(default=Decimal("0"), ge=-45, le=45)
    order_index: int = Field(default=0, ge=0)


class VisionItemUpdate(BaseModel):
    category_id: UUID | None = None
    title: str | None = Field(default=None, min_length=1, max_length=160)
    description: str | None = Field(default=None, max_length=600)
    storage_path: str | None = Field(default=None, max_length=300)
    target_date: date | None = None
    notes: str | None = Field(default=None, max_length=2000)
    favorite: bool | None = None
    layout: VisionLayoutLiteral | None = None
    tint: VisionTintLiteral | None = None
    sticker: VisionStickerLiteral | None = None
    track_progress: bool | None = None
    progress_pct: int | None = Field(default=None, ge=0, le=100)
    x_pos: int | None = None
    y_pos: int | None = None
    width: int | None = Field(default=None, gt=0, le=4000)
    height: int | None = Field(default=None, gt=0, le=4000)
    z_index: int | None = None
    rotation: Decimal | None = Field(default=None, ge=-45, le=45)
    order_index: int | None = Field(default=None, ge=0)


class VisionItemRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    user_id: UUID
    category_id: UUID | None
    title: str
    description: str | None
    storage_path: str | None
    target_date: date | None
    notes: str | None
    favorite: bool
    layout: str
    tint: str
    sticker: str
    track_progress: bool
    progress_pct: int
    x_pos: int
    y_pos: int
    width: int
    height: int
    z_index: int
    rotation: Decimal
    order_index: int
    created_at: datetime
    updated_at: datetime


class VisionReorderRequest(BaseModel):
    ordered_ids: list[UUID] = Field(..., min_length=1)


class VisionUploadUrlRequest(BaseModel):
    content_type: str = Field(..., min_length=1, max_length=64)
    file_size_bytes: int | None = Field(default=None, gt=0, le=5 * 1024 * 1024)


class VisionUploadUrlResponse(BaseModel):
    bucket: str
    storage_path: str
    signed_url: str
    token: str | None = None
    max_bytes: int


class VisionImageUrlResponse(BaseModel):
    bucket: str
    storage_path: str
    signed_url: str
    expires_in: int

