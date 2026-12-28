"""Water tracking API: hydration goals, idempotent entries, undo, & daily sums."""

from datetime import date, timedelta
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.api.deps import get_db
from app.core.security import AuthenticatedUser, get_current_user
from app.core.timezone import now_utc, today_ist
from app.models.water import HydrationGoal, WaterEntry
from app.schemas.water import (
    HydrationGoalRead,
    HydrationGoalUpdate,
    WaterDailySummaryRead,
    WaterEntryCreate,
    WaterEntryRead,
    WaterHistoryDayRead,
)

router = APIRouter(prefix="/water", tags=["water"])


def _get_or_create_goal(db: Session, user_id: UUID) -> HydrationGoal:
    goal = db.execute(
        select(HydrationGoal).where(HydrationGoal.user_id == user_id)
    ).scalar_one_or_none()
    if goal is None:
        goal = HydrationGoal(user_id=user_id, daily_goal_ml=2500, glass_size_ml=250)
        db.add(goal)
        db.flush()
        db.refresh(goal)
    return goal


@router.get("/goal", response_model=HydrationGoalRead)
def get_hydration_goal(
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> HydrationGoal:
    return _get_or_create_goal(db, current_user.id)


@router.put("/goal", response_model=HydrationGoalRead)
def update_hydration_goal(
    payload: HydrationGoalUpdate,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> HydrationGoal:
    goal = _get_or_create_goal(db, current_user.id)
    goal.daily_goal_ml = payload.daily_goal_ml
    goal.glass_size_ml = payload.glass_size_ml
    db.flush()
    db.refresh(goal)
    return goal


@router.get("/today", response_model=WaterDailySummaryRead)
def get_daily_water(
    log_date: date | None = None,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    target = log_date or today_ist()
    goal = _get_or_create_goal(db, current_user.id)
    entries = list(
        db.execute(
            select(WaterEntry)
            .where(
                WaterEntry.user_id == current_user.id,
                WaterEntry.log_date == target,
                WaterEntry.undone_at.is_(None),
            )
            .order_by(WaterEntry.entry_time.desc())
        ).scalars()
    )
    total_ml = sum(e.amount_ml for e in entries)
    progress_pct = min(100, round((total_ml / goal.daily_goal_ml) * 100)) if goal.daily_goal_ml else 0
    return {
        "log_date": target,
        "total_ml": total_ml,
        "daily_goal_ml": goal.daily_goal_ml,
        "glass_size_ml": goal.glass_size_ml,
        "glasses_filled": round(total_ml / goal.glass_size_ml, 2) if goal.glass_size_ml else 0.0,
        "progress_pct": progress_pct,
        "entries": entries,
    }


@router.post("/entries", response_model=WaterEntryRead, status_code=status.HTTP_201_CREATED)
def add_water_entry(
    payload: WaterEntryCreate,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> WaterEntry:
    # Idempotency guard against double-taps / network retries
    if payload.client_entry_key:
        existing = db.execute(
            select(WaterEntry).where(
                WaterEntry.user_id == current_user.id,
                WaterEntry.client_entry_key == payload.client_entry_key,
            )
        ).scalar_one_or_none()
        if existing is not None:
            return existing

    entry = WaterEntry(
        user_id=current_user.id,
        amount_ml=payload.amount_ml,
        log_date=payload.log_date or today_ist(),
        client_entry_key=payload.client_entry_key,
    )
    db.add(entry)
    db.flush()
    db.refresh(entry)
    return entry


@router.post("/entries/{entry_id}/undo", response_model=WaterEntryRead)
def undo_water_entry(
    entry_id: UUID,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> WaterEntry:
    entry = db.execute(
        select(WaterEntry).where(
            WaterEntry.id == entry_id,
            WaterEntry.user_id == current_user.id,
        )
    ).scalar_one_or_none()
    if entry is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Water entry not found."
        )
    if entry.undone_at is None:
        entry.undone_at = now_utc()
        db.flush()
        db.refresh(entry)
    return entry


@router.get("/history", response_model=list[WaterHistoryDayRead])
def get_water_history(
    days: int = Query(default=14, ge=1, le=90),
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[dict]:
    end = today_ist()
    start = end - timedelta(days=days - 1)
    rows = db.execute(
        select(
            WaterEntry.log_date,
            func.sum(WaterEntry.amount_ml).label("total_ml"),
            func.count(WaterEntry.id).label("entry_count"),
        )
        .where(
            WaterEntry.user_id == current_user.id,
            WaterEntry.undone_at.is_(None),
            WaterEntry.log_date >= start,
            WaterEntry.log_date <= end,
        )
        .group_by(WaterEntry.log_date)
        .order_by(WaterEntry.log_date.desc())
    ).all()
    return [
        {"log_date": r.log_date, "total_ml": int(r.total_ml), "entry_count": int(r.entry_count)}
        for r in rows
    ]
