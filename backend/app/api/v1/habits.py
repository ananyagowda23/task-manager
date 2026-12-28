"""Habits, date-specific completions (IST), reordering, & streak endpoints."""

from datetime import date, timedelta
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_db
from app.core.security import AuthenticatedUser, get_current_user
from app.core.timezone import now_utc, today_ist
from app.models.routines import Habit, HabitCompletion
from app.schemas.habits import (
    HabitCompletionRead,
    HabitCreate,
    HabitRead,
    HabitReorderRequest,
    HabitToggleRequest,
    HabitUpdate,
    HabitWeeklyPointRead,
    StreakSummaryRead,
)
from app.services.streak_service import compute_streak_summary, compute_weekly_series

router = APIRouter(prefix="/habits", tags=["habits"])


@router.get("", response_model=list[HabitRead])
def list_habits(
    include_inactive: bool = Query(default=True),
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[Habit]:
    stmt = (
        select(Habit)
        .where(Habit.user_id == current_user.id, Habit.deleted_at.is_(None))
        .order_by(Habit.display_order, Habit.created_at)
    )
    if not include_inactive:
        stmt = stmt.where(Habit.is_active.is_(True))
    return list(db.execute(stmt).scalars())


@router.post("", response_model=HabitRead, status_code=status.HTTP_201_CREATED)
def create_habit(
    payload: HabitCreate,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Habit:
    habit = Habit(user_id=current_user.id, **payload.model_dump())
    db.add(habit)
    db.flush()
    db.refresh(habit)
    return habit


@router.patch("/reorder", response_model=list[HabitRead])
def reorder_habits(
    payload: HabitReorderRequest,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[Habit]:
    habits = list(
        db.execute(
            select(Habit).where(
                Habit.user_id == current_user.id, Habit.deleted_at.is_(None)
            )
        ).scalars()
    )
    by_id = {h.id: h for h in habits}
    for idx, hid in enumerate(payload.ordered_ids):
        if hid in by_id:
            by_id[hid].display_order = idx
    db.flush()
    return sorted(habits, key=lambda h: (h.display_order, h.created_at))


@router.get("/streak", response_model=StreakSummaryRead)
def get_streak(
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    return compute_streak_summary(db, current_user.id)


@router.get("/weekly", response_model=list[HabitWeeklyPointRead])
def get_weekly_habits(
    days: int = Query(default=7, ge=1, le=90),
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[dict]:
    return compute_weekly_series(db, current_user.id, days=days)


@router.get("/completions", response_model=list[HabitCompletionRead])
def list_completions(
    start_date: date | None = None,
    end_date: date | None = None,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[HabitCompletion]:
    today = today_ist()
    d_end = end_date or today
    d_start = start_date or (d_end - timedelta(days=30))
    return list(
        db.execute(
            select(HabitCompletion)
            .where(
                HabitCompletion.user_id == current_user.id,
                HabitCompletion.log_date >= d_start,
                HabitCompletion.log_date <= d_end,
            )
            .order_by(HabitCompletion.log_date.desc(), HabitCompletion.completed_at.desc())
        ).scalars()
    )


@router.patch("/{habit_id}", response_model=HabitRead)
def update_habit(
    habit_id: UUID,
    payload: HabitUpdate,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Habit:
    habit = db.execute(
        select(Habit).where(
            Habit.id == habit_id,
            Habit.user_id == current_user.id,
            Habit.deleted_at.is_(None),
        )
    ).scalar_one_or_none()
    if habit is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Habit not found."
        )
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(habit, field, value)
    db.flush()
    db.refresh(habit)
    return habit


@router.delete("/{habit_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_habit(
    habit_id: UUID,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    """Soft-delete preserves all historical completion records."""
    habit = db.execute(
        select(Habit).where(
            Habit.id == habit_id,
            Habit.user_id == current_user.id,
            Habit.deleted_at.is_(None),
        )
    ).scalar_one_or_none()
    if habit is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Habit not found."
        )
    habit.deleted_at = now_utc()
    habit.is_active = False
    db.flush()


@router.post("/{habit_id}/toggle")
def toggle_habit_completion(
    habit_id: UUID,
    payload: HabitToggleRequest = HabitToggleRequest(),
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    target_date = payload.log_date or today_ist()
    habit = db.execute(
        select(Habit).where(
            Habit.id == habit_id,
            Habit.user_id == current_user.id,
        )
    ).scalar_one_or_none()
    if habit is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Habit not found."
        )

    existing = db.execute(
        select(HabitCompletion).where(
            HabitCompletion.habit_id == habit_id,
            HabitCompletion.user_id == current_user.id,
            HabitCompletion.log_date == target_date,
        )
    ).scalar_one_or_none()

    if existing is not None:
        db.delete(existing)
        db.flush()
        return {
            "completed": False,
            "log_date": target_date.isoformat(),
            "streak": compute_streak_summary(db, current_user.id),
        }

    comp = HabitCompletion(
        habit_id=habit.id,
        user_id=current_user.id,
        habit_title_snapshot=habit.title,
        habit_category_snapshot=habit.category,
        log_date=target_date,
    )
    db.add(comp)
    db.flush()
    return {
        "completed": True,
        "log_date": target_date.isoformat(),
        "completion_id": str(comp.id),
        "streak": compute_streak_summary(db, current_user.id),
    }
