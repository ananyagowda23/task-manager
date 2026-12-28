"""Tonight scheduled reminders & daily completions API."""

from datetime import date, timedelta
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_db
from app.core.security import AuthenticatedUser, get_current_user
from app.core.timezone import now_utc, today_ist
from app.models.routines import Reminder, ReminderCompletion
from app.schemas.reminders import (
    ReminderCompletionRead,
    ReminderCreate,
    ReminderRead,
    ReminderToggleRequest,
    ReminderUpdate,
)

router = APIRouter(prefix="/reminders", tags=["reminders"])


@router.get("", response_model=list[ReminderRead])
def list_reminders(
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[Reminder]:
    return list(
        db.execute(
            select(Reminder)
            .where(Reminder.user_id == current_user.id, Reminder.deleted_at.is_(None))
            .order_by(Reminder.scheduled_time, Reminder.display_order)
        ).scalars()
    )


@router.post("", response_model=ReminderRead, status_code=status.HTTP_201_CREATED)
def create_reminder(
    payload: ReminderCreate,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Reminder:
    reminder = Reminder(user_id=current_user.id, **payload.model_dump())
    db.add(reminder)
    db.flush()
    db.refresh(reminder)
    return reminder


@router.get("/completions", response_model=list[ReminderCompletionRead])
def list_reminder_completions(
    start_date: date | None = None,
    end_date: date | None = None,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[ReminderCompletion]:
    today = today_ist()
    d_end = end_date or today
    d_start = start_date or (d_end - timedelta(days=30))
    return list(
        db.execute(
            select(ReminderCompletion)
            .where(
                ReminderCompletion.user_id == current_user.id,
                ReminderCompletion.log_date >= d_start,
                ReminderCompletion.log_date <= d_end,
            )
            .order_by(ReminderCompletion.log_date.desc())
        ).scalars()
    )


@router.patch("/{reminder_id}", response_model=ReminderRead)
def update_reminder(
    reminder_id: UUID,
    payload: ReminderUpdate,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Reminder:
    reminder = db.execute(
        select(Reminder).where(
            Reminder.id == reminder_id,
            Reminder.user_id == current_user.id,
            Reminder.deleted_at.is_(None),
        )
    ).scalar_one_or_none()
    if reminder is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Reminder not found."
        )
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(reminder, field, value)
    db.flush()
    db.refresh(reminder)
    return reminder


@router.delete("/{reminder_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_reminder(
    reminder_id: UUID,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    reminder = db.execute(
        select(Reminder).where(
            Reminder.id == reminder_id,
            Reminder.user_id == current_user.id,
            Reminder.deleted_at.is_(None),
        )
    ).scalar_one_or_none()
    if reminder is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Reminder not found."
        )
    reminder.deleted_at = now_utc()
    reminder.enabled = False
    db.flush()


@router.post("/{reminder_id}/toggle")
def toggle_reminder_completion(
    reminder_id: UUID,
    payload: ReminderToggleRequest = ReminderToggleRequest(),
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    target_date = payload.log_date or today_ist()
    reminder = db.execute(
        select(Reminder).where(
            Reminder.id == reminder_id,
            Reminder.user_id == current_user.id,
        )
    ).scalar_one_or_none()
    if reminder is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Reminder not found."
        )

    existing = db.execute(
        select(ReminderCompletion).where(
            ReminderCompletion.reminder_id == reminder_id,
            ReminderCompletion.user_id == current_user.id,
            ReminderCompletion.log_date == target_date,
        )
    ).scalar_one_or_none()

    if existing is not None:
        db.delete(existing)
        db.flush()
        return {"completed": False, "log_date": target_date.isoformat()}

    comp = ReminderCompletion(
        reminder_id=reminder.id,
        user_id=current_user.id,
        reminder_title_snapshot=reminder.title,
        log_date=target_date,
    )
    db.add(comp)
    db.flush()
    return {
        "completed": True,
        "log_date": target_date.isoformat(),
        "completion_id": str(comp.id),
    }
