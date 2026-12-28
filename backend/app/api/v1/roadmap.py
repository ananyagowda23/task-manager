"""Learning roadmap API: shared + custom tracks, topics, prerequisites, & user progress."""

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.api.deps import get_db
from app.core.security import AuthenticatedUser, get_current_user
from app.core.timezone import now_utc
from app.models.study import (
    LearningTrack,
    RoadmapTopic,
    RoadmapTopicPrerequisite,
    UserRoadmapProgress,
)
from app.schemas.study import (
    TopicCreate,
    TopicProgressRead,
    TopicProgressUpsert,
    TopicRead,
    TrackCreate,
    TrackRead,
)

router = APIRouter(prefix="/roadmap", tags=["roadmap"])


@router.get("/tracks", response_model=list[TrackRead])
def list_tracks(
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[LearningTrack]:
    return list(
        db.execute(
            select(LearningTrack)
            .where(
                or_(
                    LearningTrack.user_id.is_(None),
                    LearningTrack.user_id == current_user.id,
                )
            )
            .order_by(LearningTrack.display_order, LearningTrack.title)
        ).scalars()
    )


@router.post("/tracks", response_model=TrackRead, status_code=status.HTTP_201_CREATED)
def create_custom_track(
    payload: TrackCreate,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> LearningTrack:
    track = LearningTrack(
        user_id=current_user.id,
        is_custom=True,
        **payload.model_dump(),
    )
    db.add(track)
    db.flush()
    db.refresh(track)
    return track


@router.delete("/tracks/{track_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_custom_track(
    track_id: UUID,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    track = db.execute(
        select(LearningTrack).where(
            LearningTrack.id == track_id,
            LearningTrack.user_id == current_user.id,
            LearningTrack.is_custom.is_(True),
        )
    ).scalar_one_or_none()
    if track is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Custom track not found (shared tracks cannot be deleted).",
        )
    db.delete(track)
    db.flush()


@router.get("/topics", response_model=list[TopicRead])
def list_topics(
    track_id: UUID | None = Query(default=None),
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[RoadmapTopic]:
    stmt = (
        select(RoadmapTopic)
        .where(
            or_(
                RoadmapTopic.user_id.is_(None),
                RoadmapTopic.user_id == current_user.id,
            )
        )
        .order_by(RoadmapTopic.display_order, RoadmapTopic.title)
    )
    if track_id is not None:
        stmt = stmt.where(RoadmapTopic.track_id == track_id)
    return list(db.execute(stmt).scalars())


@router.post("/topics", response_model=TopicRead, status_code=status.HTTP_201_CREATED)
def create_custom_topic(
    payload: TopicCreate,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> RoadmapTopic:
    prereq_ids = payload.prerequisite_topic_ids
    data = payload.model_dump(exclude={"prerequisite_topic_ids"})
    topic = RoadmapTopic(user_id=current_user.id, is_custom=True, **data)
    db.add(topic)
    db.flush()

    for pid in set(prereq_ids):
        if pid != topic.id:
            db.add(
                RoadmapTopicPrerequisite(topic_id=topic.id, prerequisite_topic_id=pid)
            )
    db.flush()
    db.refresh(topic)
    return topic


@router.delete("/topics/{topic_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_custom_topic(
    topic_id: UUID,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    topic = db.execute(
        select(RoadmapTopic).where(
            RoadmapTopic.id == topic_id,
            RoadmapTopic.user_id == current_user.id,
            RoadmapTopic.is_custom.is_(True),
        )
    ).scalar_one_or_none()
    if topic is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Custom topic not found (shared topics cannot be deleted).",
        )
    db.delete(topic)
    db.flush()


@router.get("/progress", response_model=list[TopicProgressRead])
def list_my_progress(
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[UserRoadmapProgress]:
    return list(
        db.execute(
            select(UserRoadmapProgress).where(
                UserRoadmapProgress.user_id == current_user.id
            )
        ).scalars()
    )


@router.put("/progress/{topic_id}", response_model=TopicProgressRead)
def upsert_topic_progress(
    topic_id: UUID,
    payload: TopicProgressUpsert,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> UserRoadmapProgress:
    # RLS also blocks referencing another user's private topic.
    topic = db.execute(
        select(RoadmapTopic).where(
            RoadmapTopic.id == topic_id,
            or_(
                RoadmapTopic.user_id.is_(None),
                RoadmapTopic.user_id == current_user.id,
            ),
        )
    ).scalar_one_or_none()
    if topic is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Topic not found."
        )

    rec = db.execute(
        select(UserRoadmapProgress).where(
            UserRoadmapProgress.user_id == current_user.id,
            UserRoadmapProgress.topic_id == topic_id,
        )
    ).scalar_one_or_none()

    now = now_utc()
    if rec is None:
        rec = UserRoadmapProgress(
            user_id=current_user.id,
            topic_id=topic_id,
            status=payload.status,
            completed_subtopics=payload.completed_subtopics,
            custom_subtopics=payload.custom_subtopics,
            notes=payload.notes,
            user_links=payload.user_links,
            started_at=now if payload.status != "not-started" else None,
            completed_at=now if payload.status == "completed" else None,
        )
        db.add(rec)
    else:
        rec.status = payload.status
        rec.completed_subtopics = payload.completed_subtopics
        rec.custom_subtopics = payload.custom_subtopics
        rec.notes = payload.notes
        rec.user_links = payload.user_links
        if payload.status != "not-started" and rec.started_at is None:
            rec.started_at = now
        if payload.status == "completed":
            rec.completed_at = rec.completed_at or now
        else:
            rec.completed_at = None

    db.flush()
    db.refresh(rec)
    return rec
