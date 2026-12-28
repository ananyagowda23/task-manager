"""Atomic study timer state machine (SELECT ... FOR UPDATE, UTC now())."""

from datetime import datetime
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.timezone import now_utc, to_ist_date
from app.models.study import StudySession

OVERDUE_SECONDS_CAP = 12 * 3600


def compute_elapsed_seconds(sess: StudySession, ref_utc: datetime | None = None) -> int:
    """Active study seconds excluding all paused time."""
    if sess.status in ("completed", "cancelled"):
        return sess.duration_seconds
    if sess.status == "paused" and sess.paused_at is not None:
        wall = int((sess.paused_at - sess.started_at).total_seconds())
        return max(0, wall - sess.paused_duration_seconds)
    now = ref_utc or now_utc()
    wall = int((now - sess.started_at).total_seconds())
    return max(0, wall - sess.paused_duration_seconds)


def serialize_session(sess: StudySession, ref_utc: datetime | None = None) -> dict:
    elapsed = compute_elapsed_seconds(sess, ref_utc)
    is_overdue = sess.status in ("active", "paused") and (
        elapsed >= sess.target_seconds or elapsed >= OVERDUE_SECONDS_CAP
    )
    return {
        "id": sess.id,
        "user_id": sess.user_id,
        "linked_topic_id": sess.linked_topic_id,
        "mode": sess.mode,
        "target_seconds": sess.target_seconds,
        "status": sess.status,
        "started_at": sess.started_at,
        "paused_at": sess.paused_at,
        "ended_at": sess.ended_at,
        "paused_duration_seconds": sess.paused_duration_seconds,
        "duration_seconds": sess.duration_seconds,
        "elapsed_seconds": elapsed,
        "is_overdue": is_overdue,
        "log_date": sess.log_date,
        "created_at": sess.created_at,
        "updated_at": sess.updated_at,
    }


def _lock_user_session(db: Session, user_id: UUID, session_id: UUID) -> StudySession:
    sess = db.execute(
        select(StudySession)
        .where(StudySession.id == session_id, StudySession.user_id == user_id)
        .with_for_update()
    ).scalar_one_or_none()
    if sess is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Study session not found.",
        )
    return sess


def start_session(
    db: Session,
    user_id: UUID,
    mode: str,
    target_seconds: int,
    linked_topic_id: UUID | None,
) -> StudySession:
    existing = db.execute(
        select(StudySession).where(
            StudySession.user_id == user_id,
            StudySession.status.in_(("active", "paused")),
        )
    ).scalar_one_or_none()
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A study session is already active or paused. Complete or cancel it first.",
        )

    now = now_utc()
    sess = StudySession(
        user_id=user_id,
        linked_topic_id=linked_topic_id,
        mode=mode,
        target_seconds=target_seconds,
        status="active",
        started_at=now,
        paused_at=None,
        ended_at=None,
        paused_duration_seconds=0,
        duration_seconds=0,
        log_date=to_ist_date(now),
    )
    db.add(sess)
    db.flush()
    db.refresh(sess)
    return sess


def pause_session(db: Session, user_id: UUID, session_id: UUID) -> StudySession:
    sess = _lock_user_session(db, user_id, session_id)
    if sess.status == "paused":
        return sess  # Idempotent
    if sess.status != "active":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Cannot pause session in status '{sess.status}'.",
        )
    sess.status = "paused"
    sess.paused_at = now_utc()
    db.flush()
    db.refresh(sess)
    return sess


def resume_session(db: Session, user_id: UUID, session_id: UUID) -> StudySession:
    sess = _lock_user_session(db, user_id, session_id)
    if sess.status == "active":
        return sess  # Idempotent
    if sess.status != "paused" or sess.paused_at is None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Cannot resume session in status '{sess.status}'.",
        )
    now = now_utc()
    delta = max(0, int((now - sess.paused_at).total_seconds()))
    sess.paused_duration_seconds += delta
    sess.paused_at = None
    sess.status = "active"
    db.flush()
    db.refresh(sess)
    return sess


def complete_session(
    db: Session,
    user_id: UUID,
    session_id: UUID,
    cap_to_target: bool = False,
) -> StudySession:
    sess = _lock_user_session(db, user_id, session_id)
    if sess.status == "completed":
        return sess  # Idempotent — never double-count
    if sess.status == "cancelled":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Cannot complete a cancelled session.",
        )

    now = now_utc()
    if sess.status == "paused" and sess.paused_at is not None:
        sess.paused_duration_seconds += max(0, int((now - sess.paused_at).total_seconds()))
        sess.paused_at = None

    sess.ended_at = now
    wall_seconds = max(0, int((now - sess.started_at).total_seconds()))
    active_seconds = max(0, wall_seconds - sess.paused_duration_seconds)
    if cap_to_target:
        active_seconds = min(active_seconds, sess.target_seconds)
    # Respect DB CHECK constraint duration_seconds <= wall_seconds
    sess.duration_seconds = min(active_seconds, wall_seconds)
    sess.status = "completed"
    db.flush()
    db.refresh(sess)
    return sess


def cancel_session(db: Session, user_id: UUID, session_id: UUID) -> StudySession:
    sess = _lock_user_session(db, user_id, session_id)
    if sess.status == "cancelled":
        return sess
    if sess.status == "completed":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Cannot cancel an already completed session.",
        )
    now = now_utc()
    sess.ended_at = now
    sess.paused_at = None
    sess.duration_seconds = 0
    sess.status = "cancelled"
    db.flush()
    db.refresh(sess)
    return sess
