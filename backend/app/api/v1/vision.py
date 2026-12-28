"""Vision Board API: categories & item metadata (images stored in Supabase Storage)."""

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_db
from app.core.config import settings
from app.core.security import AuthenticatedUser, get_current_user
from app.core.storage import (
    assert_user_owns_path,
    build_safe_image_path,
    create_signed_download_url,
    create_signed_upload_url,
    delete_storage_object,
)
from app.models.vision import VisionCategory, VisionItem
from app.schemas.vision import (
    VisionCategoryCreate,
    VisionCategoryRead,
    VisionCategoryUpdate,
    VisionImageUrlResponse,
    VisionItemCreate,
    VisionItemRead,
    VisionItemUpdate,
    VisionReorderRequest,
    VisionUploadUrlRequest,
    VisionUploadUrlResponse,
)

router = APIRouter(prefix="/vision", tags=["vision"])


def _validate_storage_path(user_id: UUID, storage_path: str | None) -> str | None:
    if not storage_path:
        return None
    return assert_user_owns_path(user_id, storage_path)


@router.get("/categories", response_model=list[VisionCategoryRead])
def list_categories(
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[VisionCategory]:
    return list(
        db.execute(
            select(VisionCategory)
            .where(VisionCategory.user_id == current_user.id)
            .order_by(VisionCategory.display_order, VisionCategory.label)
        ).scalars()
    )


@router.post("/categories", response_model=VisionCategoryRead, status_code=status.HTTP_201_CREATED)
def create_category(
    payload: VisionCategoryCreate,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> VisionCategory:
    cat = VisionCategory(user_id=current_user.id, **payload.model_dump())
    db.add(cat)
    db.flush()
    db.refresh(cat)
    return cat


@router.patch("/categories/{category_id}", response_model=VisionCategoryRead)
def update_category(
    category_id: UUID,
    payload: VisionCategoryUpdate,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> VisionCategory:
    cat = db.execute(
        select(VisionCategory).where(
            VisionCategory.id == category_id,
            VisionCategory.user_id == current_user.id,
        )
    ).scalar_one_or_none()
    if cat is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Category not found."
        )
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(cat, field, value)
    db.flush()
    db.refresh(cat)
    return cat


@router.delete("/categories/{category_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_category(
    category_id: UUID,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    cat = db.execute(
        select(VisionCategory).where(
            VisionCategory.id == category_id,
            VisionCategory.user_id == current_user.id,
        )
    ).scalar_one_or_none()
    if cat is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Category not found."
        )
    db.delete(cat)
    db.flush()


@router.get("/items", response_model=list[VisionItemRead])
def list_items(
    category_id: UUID | None = Query(default=None),
    favorites_only: bool = Query(default=False),
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[VisionItem]:
    stmt = (
        select(VisionItem)
        .where(VisionItem.user_id == current_user.id)
        .order_by(VisionItem.order_index, VisionItem.created_at)
    )
    if category_id is not None:
        stmt = stmt.where(VisionItem.category_id == category_id)
    if favorites_only:
        stmt = stmt.where(VisionItem.favorite.is_(True))
    return list(db.execute(stmt).scalars())


@router.post("/items", response_model=VisionItemRead, status_code=status.HTTP_201_CREATED)
def create_item(
    payload: VisionItemCreate,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> VisionItem:
    _validate_storage_path(current_user.id, payload.storage_path)
    item = VisionItem(user_id=current_user.id, **payload.model_dump())
    db.add(item)
    db.flush()
    db.refresh(item)
    return item


@router.patch("/items/reorder", response_model=list[VisionItemRead])
def reorder_items(
    payload: VisionReorderRequest,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[VisionItem]:
    items = list(
        db.execute(
            select(VisionItem).where(VisionItem.user_id == current_user.id)
        ).scalars()
    )
    by_id = {i.id: i for i in items}
    for idx, iid in enumerate(payload.ordered_ids):
        if iid in by_id:
            by_id[iid].order_index = idx
    db.flush()
    return sorted(items, key=lambda i: (i.order_index, i.created_at))


@router.patch("/items/{item_id}", response_model=VisionItemRead)
def update_item(
    item_id: UUID,
    payload: VisionItemUpdate,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> VisionItem:
    item = db.execute(
        select(VisionItem).where(
            VisionItem.id == item_id,
            VisionItem.user_id == current_user.id,
        )
    ).scalar_one_or_none()
    if item is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Vision item not found."
        )
    updates = payload.model_dump(exclude_unset=True)
    if "storage_path" in updates:
        _validate_storage_path(current_user.id, updates["storage_path"])
    for field, value in updates.items():
        setattr(item, field, value)
    db.flush()
    db.refresh(item)
    return item


@router.delete("/items/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_item(
    item_id: UUID,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    item = db.execute(
        select(VisionItem).where(
            VisionItem.id == item_id,
            VisionItem.user_id == current_user.id,
        )
    ).scalar_one_or_none()
    if item is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Vision item not found."
        )
    db.delete(item)
    db.flush()


@router.post("/upload-url", response_model=VisionUploadUrlResponse)
def request_vision_upload_url(
    payload: VisionUploadUrlRequest,
    current_user: AuthenticatedUser = Depends(get_current_user),
) -> dict:
    """
    Generate a short-lived signed upload URL scoped strictly to `{user_id}/{uuid}.{ext}`
    inside the private `vision-board` Supabase Storage bucket.
    """
    storage_path = build_safe_image_path(current_user.id, payload.content_type)
    return create_signed_upload_url(settings.storage_bucket_vision, storage_path)


@router.get("/items/{item_id}/image-url", response_model=VisionImageUrlResponse)
def get_vision_item_image_url(
    item_id: UUID,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    """Return a short-lived signed read URL after verifying RLS item ownership."""
    item = db.execute(
        select(VisionItem).where(
            VisionItem.id == item_id,
            VisionItem.user_id == current_user.id,
        )
    ).scalar_one_or_none()
    if item is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Vision item not found."
        )
    if not item.storage_path:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="This vision item has no uploaded image.",
        )
    safe_path = assert_user_owns_path(current_user.id, item.storage_path)
    return create_signed_download_url(settings.storage_bucket_vision, safe_path)


@router.delete("/items/{item_id}/image", response_model=VisionItemRead)
def delete_vision_item_image(
    item_id: UUID,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> VisionItem:
    """Delete an item's uploaded image from private Storage and clear `storage_path`."""
    item = db.execute(
        select(VisionItem).where(
            VisionItem.id == item_id,
            VisionItem.user_id == current_user.id,
        )
    ).scalar_one_or_none()
    if item is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Vision item not found."
        )
    if item.storage_path:
        safe_path = assert_user_owns_path(current_user.id, item.storage_path)
        delete_storage_object(settings.storage_bucket_vision, safe_path)
        item.storage_path = None
        db.flush()
        db.refresh(item)
    return item
