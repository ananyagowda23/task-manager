"""Study timer session endpoints (pause/resume accurate duration + weekly stats)."""

from datetime import timedelta
from uuid import UUID

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.api.deps import get_db
from app.core.security import AuthenticatedUser, get_current_user
from app.core.timezone import today_ist
from app.models.study import StudySession
from app.schemas.study import (
    StudyDailyStatRead,
    StudySessionCompleteRequest,
    StudySessionRead,
    StudySessionStart,
)
from app.services import study_service

router = APIRouter(prefix="/study", tags=["study"])


@router.get("/sessions/active", response_model=StudySessionRead | None)
def get_active_session(
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict | None:
    sess = db.execute(
        select(StudySession).where(
            StudySession.user_id == current_user.id,
            StudySession.status.in_(("active", "paused")),
        )
    ).scalar_one_or_none()
    if sess is None:
        return None
    return study_service.serialize_session(sess)


@router.post("/sessions/start", response_model=StudySessionRead, status_code=status.HTTP_201_CREATED)
def start_study_session(
    payload: StudySessionStart,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    sess = study_service.start_session(
        db=db,
        user_id=current_user.id,
        mode=payload.mode,
        target_seconds=payload.target_seconds,
        linked_topic_id=payload.linked_topic_id,
    )
    return study_service.serialize_session(sess)


@router.post("/sessions/{session_id}/pause", response_model=StudySessionRead)
def pause_study_session(
    session_id: UUID,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    sess = study_service.pause_session(db, current_user.id, session_id)
    return study_service.serialize_session(sess)


@router.post("/sessions/{session_id}/resume", response_model=StudySessionRead)
def resume_study_session(
    session_id: UUID,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    sess = study_service.resume_session(db, current_user.id, session_id)
    return study_service.serialize_session(sess)


@router.post("/sessions/{session_id}/complete", response_model=StudySessionRead)
def complete_study_session(
    session_id: UUID,
    payload: StudySessionCompleteRequest = StudySessionCompleteRequest(),
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    sess = study_service.complete_session(
        db, current_user.id, session_id, cap_to_target=payload.cap_to_target
    )
    return study_service.serialize_session(sess)


@router.post("/sessions/{session_id}/cancel", response_model=StudySessionRead)
def cancel_study_session(
    session_id: UUID,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    sess = study_service.cancel_session(db, current_user.id, session_id)
    return study_service.serialize_session(sess)


@router.get("/sessions", response_model=list[StudySessionRead])
def list_study_sessions(
    limit: int = Query(default=30, ge=1, le=200),
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[dict]:
    rows = list(
        db.execute(
            select(StudySession)
            .where(StudySession.user_id == current_user.id)
            .order_by(StudySession.started_at.desc())
            .limit(limit)
        ).scalars()
    )
    return [study_service.serialize_session(r) for r in rows]


@router.get("/stats/weekly", response_model=list[StudyDailyStatRead])
def get_weekly_study_stats(
    days: int = Query(default=7, ge=1, le=90),
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[dict]:
    end = today_ist()
    start = end - timedelta(days=days - 1)
    rows = db.execute(
        select(
            StudySession.log_date,
            func.sum(StudySession.duration_seconds).label("total_seconds"),
            func.count(StudySession.id).label("session_count"),
        )
        .where(
            StudySession.user_id == current_user.id,
            StudySession.status == "completed",
            StudySession.log_date >= start,
            StudySession.log_date <= end,
        )
        .group_by(StudySession.log_date)
        .order_by(StudySession.log_date.asc())
    ).all()
    by_day = {r.log_date: (int(r.total_seconds), int(r.session_count)) for r in rows}
    return [
        {
            "log_date": start + timedelta(days=i),
            "total_seconds": by_day.get(start + timedelta(days=i), (0, 0))[0],
            "session_count": by_day.get(start + timedelta(days=i), (0, 0))[1],
        }
        for i in range(days)
    ]
