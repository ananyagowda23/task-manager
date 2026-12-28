"""Streak & daily progress calculations using Asia/Kolkata dates and real history."""

from datetime import date, timedelta
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.timezone import js_weekday, today_ist
from app.models.routines import Habit, HabitCompletion

STREAK_THRESHOLD = 4


def _scheduled_habits_for_date(habits: list[Habit], d: date) -> list[Habit]:
    wd = js_weekday(d)
    result: list[Habit] = []
    for h in habits:
        if h.deleted_at is not None:
            continue
        if not h.is_active:
            continue
        if wd in (h.repeat_days or []):
            result.append(h)
    return result


def compute_streak_summary(db: Session, user_id: UUID, ref_date: date | None = None) -> dict:
    """Calculate current streak & today's completion summary from real DB records."""
    today = ref_date or today_ist()

    habits = list(
        db.execute(
            select(Habit).where(Habit.user_id == user_id, Habit.deleted_at.is_(None))
        ).scalars()
    )
    completions = list(
        db.execute(
            select(HabitCompletion).where(
                HabitCompletion.user_id == user_id,
                HabitCompletion.log_date <= today,
                HabitCompletion.log_date >= today - timedelta(days=365),
            )
        ).scalars()
    )

    counts_by_date: dict[date, int] = {}
    for c in completions:
        counts_by_date[c.log_date] = counts_by_date.get(c.log_date, 0) + 1

    today_scheduled = _scheduled_habits_for_date(habits, today)
    today_total = len(today_scheduled)
    today_completed = counts_by_date.get(today, 0)
    threshold_today = min(STREAK_THRESHOLD, today_total) if today_total > 0 else 0
    today_qualifies = today_total > 0 and today_completed >= threshold_today
    completion_pct = round((today_completed / today_total) * 100) if today_total > 0 else 0

    streak = 0
    if today_qualifies:
        streak += 1
        cursor = today - timedelta(days=1)
    else:
        cursor = today - timedelta(days=1)

    for _ in range(365):
        day_count = counts_by_date.get(cursor, 0)
        scheduled = len(_scheduled_habits_for_date(habits, cursor))
        day_threshold = min(STREAK_THRESHOLD, scheduled) if scheduled > 0 else STREAK_THRESHOLD
        if day_count >= day_threshold and day_count > 0:
            streak += 1
            cursor -= timedelta(days=1)
        else:
            break

    return {
        "date": today,
        "current_streak": streak,
        "today_qualifies": today_qualifies,
        "threshold_for_today": threshold_today,
        "today_completed": today_completed,
        "today_total": today_total,
        "completion_pct": completion_pct,
    }


def compute_weekly_series(db: Session, user_id: UUID, days: int = 7) -> list[dict]:
    """Return last `days` IST dates with real completion counts."""
    today = today_ist()
    start = today - timedelta(days=days - 1)
    completions = list(
        db.execute(
            select(HabitCompletion).where(
                HabitCompletion.user_id == user_id,
                HabitCompletion.log_date >= start,
                HabitCompletion.log_date <= today,
            )
        ).scalars()
    )
    counts: dict[date, int] = {}
    for c in completions:
        counts[c.log_date] = counts.get(c.log_date, 0) + 1

    series: list[dict] = []
    for i in range(days):
        d = start + timedelta(days=i)
        series.append({"log_date": d, "completed_count": counts.get(d, 0)})
    return series
