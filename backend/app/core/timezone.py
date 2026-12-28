"""Timezone utilities: store timestamps in UTC, compute daily dates in Asia/Kolkata."""

from datetime import date, datetime, timezone
from zoneinfo import ZoneInfo

IST = ZoneInfo("Asia/Kolkata")


def now_utc() -> datetime:
    return datetime.now(timezone.utc)


def today_ist() -> date:
    return datetime.now(IST).date()


def to_ist_date(dt: datetime) -> date:
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(IST).date()


def js_weekday(d: date) -> int:
    """Return weekday matching frontend JS convention: 0 = Sun, 1 = Mon ... 6 = Sat."""
    return (d.weekday() + 1) % 7
