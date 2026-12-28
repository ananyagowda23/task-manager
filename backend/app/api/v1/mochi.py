"""Mochi virtual pet API: shared catalogue, stats, petting, & inventory."""

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_db
from app.core.security import AuthenticatedUser, get_current_user
from app.models.mochi import MochiItemCatalogue, MochiStats, UserInventory
from app.schemas.mochi import (
    BuyItemRequest,
    EquipToggleRequest,
    InventoryItemRead,
    MochiCatalogueItemRead,
    MochiStatsRead,
    MochiStatsUpdate,
)

router = APIRouter(prefix="/mochi", tags=["mochi"])


def _get_or_create_stats(db: Session, user_id: UUID, lock: bool = False) -> MochiStats:
    stmt = select(MochiStats).where(MochiStats.user_id == user_id)
    if lock:
        stmt = stmt.with_for_update()
    stats = db.execute(stmt).scalar_one_or_none()
    if stats is None:
        stats = MochiStats(user_id=user_id)
        db.add(stats)
        db.flush()
        db.refresh(stats)
    return stats


@router.get("/catalogue", response_model=list[MochiCatalogueItemRead])
def list_catalogue(
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[MochiItemCatalogue]:
    _ = current_user  # Requires authenticated Supabase JWT
    return list(
        db.execute(
            select(MochiItemCatalogue).order_by(
                MochiItemCatalogue.category, MochiItemCatalogue.coin_cost
            )
        ).scalars()
    )


@router.get("/stats", response_model=MochiStatsRead)
def get_stats(
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MochiStats:
    return _get_or_create_stats(db, current_user.id)


@router.patch("/stats", response_model=MochiStatsRead)
def update_stats(
    payload: MochiStatsUpdate,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MochiStats:
    stats = _get_or_create_stats(db, current_user.id, lock=True)
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(stats, field, value)
    db.flush()
    db.refresh(stats)
    return stats


@router.post("/pet", response_model=MochiStatsRead)
def pet_mochi(
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MochiStats:
    stats = _get_or_create_stats(db, current_user.id, lock=True)
    stats.pet_count += 1
    stats.affection += 1
    stats.happiness = min(100, stats.happiness + 3)
    db.flush()
    db.refresh(stats)
    return stats


@router.get("/inventory", response_model=list[InventoryItemRead])
def list_inventory(
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[UserInventory]:
    return list(
        db.execute(
            select(UserInventory)
            .where(UserInventory.user_id == current_user.id)
            .order_by(UserInventory.acquired_at.desc())
        ).scalars()
    )


@router.post("/inventory/buy", response_model=InventoryItemRead, status_code=status.HTTP_201_CREATED)
def buy_item(
    payload: BuyItemRequest,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> UserInventory:
    item = db.execute(
        select(MochiItemCatalogue).where(MochiItemCatalogue.id == payload.item_id)
    ).scalar_one_or_none()
    if item is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Catalogue item not found."
        )

    existing = db.execute(
        select(UserInventory).where(
            UserInventory.user_id == current_user.id,
            UserInventory.item_id == item.id,
        )
    ).scalar_one_or_none()
    if existing is not None:
        return existing  # Already owned (idempotent)

    stats = _get_or_create_stats(db, current_user.id, lock=True)
    available_coins = stats.bonus_coins - stats.spent_coins
    if available_coins < item.coin_cost:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Not enough coins ({available_coins} available, {item.coin_cost} required).",
        )

    stats.spent_coins += item.coin_cost
    inv = UserInventory(
        user_id=current_user.id,
        item_id=item.id,
        quantity=1,
        is_equipped=False,
    )
    db.add(inv)
    db.flush()
    db.refresh(inv)
    return inv


@router.patch("/inventory/{item_id}/equip", response_model=InventoryItemRead)
def toggle_equip(
    item_id: UUID,
    payload: EquipToggleRequest,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> UserInventory:
    inv = db.execute(
        select(UserInventory).where(
            UserInventory.user_id == current_user.id,
            UserInventory.item_id == item_id,
        )
    ).scalar_one_or_none()
    if inv is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Item not owned by user.",
        )

    cat_item = db.execute(
        select(MochiItemCatalogue).where(MochiItemCatalogue.id == item_id)
    ).scalar_one()

    # For accessory/outfit, equip at most one per category at a time.
    if payload.is_equipped and cat_item.category in ("accessory", "outfit"):
        same_cat_ids = list(
            db.execute(
                select(MochiItemCatalogue.id).where(
                    MochiItemCatalogue.category == cat_item.category
                )
            ).scalars()
        )
        others = list(
            db.execute(
                select(UserInventory).where(
                    UserInventory.user_id == current_user.id,
                    UserInventory.item_id.in_(same_cat_ids),
                    UserInventory.item_id != item_id,
                )
            ).scalars()
        )
        for other in others:
            other.is_equipped = False

    inv.is_equipped = payload.is_equipped
    db.flush()
    db.refresh(inv)
    return inv
