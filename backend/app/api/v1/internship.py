"""Internships API: applications, interview rounds, prep checklists, & weekly goals."""

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_db
from app.core.security import AuthenticatedUser, get_current_user
from app.models.internship import (
    InternshipApplication,
    InterviewRound,
    PrepChecklistItem,
    WeeklyCareerGoal,
)
from app.schemas.internship import (
    ApplicationCreate,
    ApplicationRead,
    ApplicationUpdate,
    InternshipSummaryRead,
    InterviewRoundCreate,
    InterviewRoundRead,
    InterviewRoundUpdate,
    PrepItemCreate,
    PrepItemRead,
    PrepItemUpdate,
    WeeklyGoalCreate,
    WeeklyGoalRead,
    WeeklyGoalUpdate,
)

router = APIRouter(prefix="/internship", tags=["internship"])


@router.get("/summary", response_model=InternshipSummaryRead)
def get_internship_summary(
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    apps = list(
        db.execute(
            select(InternshipApplication).where(
                InternshipApplication.user_id == current_user.id
            )
        ).scalars()
    )
    return {
        "total": len(apps),
        "in_progress": sum(1 for a in apps if a.status in ("preparing", "applied", "oa", "interview")),
        "interviews": sum(1 for a in apps if a.status == "interview"),
        "offers": sum(1 for a in apps if a.status == "offer"),
        "follow_ups": sum(1 for a in apps if a.follow_up_date is not None and a.status not in ("rejected", "withdrawn", "offer")),
    }


@router.get("/applications", response_model=list[ApplicationRead])
def list_applications(
    status_filter: str | None = Query(default=None, alias="status"),
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[InternshipApplication]:
    stmt = (
        select(InternshipApplication)
        .where(InternshipApplication.user_id == current_user.id)
        .order_by(InternshipApplication.updated_at.desc())
    )
    if status_filter:
        stmt = stmt.where(InternshipApplication.status == status_filter)
    return list(db.execute(stmt).scalars())


@router.post("/applications", response_model=ApplicationRead, status_code=status.HTTP_201_CREATED)
def create_application(
    payload: ApplicationCreate,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> InternshipApplication:
    app_row = InternshipApplication(user_id=current_user.id, **payload.model_dump())
    db.add(app_row)
    db.flush()
    db.refresh(app_row)
    return app_row


@router.patch("/applications/{application_id}", response_model=ApplicationRead)
def update_application(
    application_id: UUID,
    payload: ApplicationUpdate,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> InternshipApplication:
    app_row = db.execute(
        select(InternshipApplication).where(
            InternshipApplication.id == application_id,
            InternshipApplication.user_id == current_user.id,
        )
    ).scalar_one_or_none()
    if app_row is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Application not found."
        )
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(app_row, field, value)
    db.flush()
    db.refresh(app_row)
    return app_row


@router.delete("/applications/{application_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_application(
    application_id: UUID,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    app_row = db.execute(
        select(InternshipApplication).where(
            InternshipApplication.id == application_id,
            InternshipApplication.user_id == current_user.id,
        )
    ).scalar_one_or_none()
    if app_row is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Application not found."
        )
    db.delete(app_row)
    db.flush()


@router.get("/applications/{application_id}/rounds", response_model=list[InterviewRoundRead])
def list_interview_rounds(
    application_id: UUID,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[InterviewRound]:
    parent = db.execute(
        select(InternshipApplication.id).where(
            InternshipApplication.id == application_id,
            InternshipApplication.user_id == current_user.id,
        )
    ).scalar_one_or_none()
    if parent is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Application not found."
        )
    return list(
        db.execute(
            select(InterviewRound)
            .where(InterviewRound.application_id == application_id)
            .order_by(InterviewRound.round_number)
        ).scalars()
    )


@router.post(
    "/applications/{application_id}/rounds",
    response_model=InterviewRoundRead,
    status_code=status.HTTP_201_CREATED,
)
def create_interview_round(
    application_id: UUID,
    payload: InterviewRoundCreate,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> InterviewRound:
    parent = db.execute(
        select(InternshipApplication.id).where(
            InternshipApplication.id == application_id,
            InternshipApplication.user_id == current_user.id,
        )
    ).scalar_one_or_none()
    if parent is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Application not found."
        )
    rnd = InterviewRound(application_id=application_id, **payload.model_dump())
    db.add(rnd)
    db.flush()
    db.refresh(rnd)
    return rnd


@router.patch("/rounds/{round_id}", response_model=InterviewRoundRead)
def update_interview_round(
    round_id: UUID,
    payload: InterviewRoundUpdate,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> InterviewRound:
    rnd = db.execute(
        select(InterviewRound)
        .join(
            InternshipApplication,
            InternshipApplication.id == InterviewRound.application_id,
        )
        .where(
            InterviewRound.id == round_id,
            InternshipApplication.user_id == current_user.id,
        )
    ).scalar_one_or_none()
    if rnd is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Interview round not found."
        )
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(rnd, field, value)
    db.flush()
    db.refresh(rnd)
    return rnd


@router.delete("/rounds/{round_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_interview_round(
    round_id: UUID,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    rnd = db.execute(
        select(InterviewRound)
        .join(
            InternshipApplication,
            InternshipApplication.id == InterviewRound.application_id,
        )
        .where(
            InterviewRound.id == round_id,
            InternshipApplication.user_id == current_user.id,
        )
    ).scalar_one_or_none()
    if rnd is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Interview round not found."
        )
    db.delete(rnd)
    db.flush()


@router.get("/prep", response_model=list[PrepItemRead])
def list_prep_items(
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[PrepChecklistItem]:
    return list(
        db.execute(
            select(PrepChecklistItem)
            .where(PrepChecklistItem.user_id == current_user.id)
            .order_by(PrepChecklistItem.category, PrepChecklistItem.display_order)
        ).scalars()
    )


@router.post("/prep", response_model=PrepItemRead, status_code=status.HTTP_201_CREATED)
def create_prep_item(
    payload: PrepItemCreate,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> PrepChecklistItem:
    item = PrepChecklistItem(user_id=current_user.id, **payload.model_dump())
    db.add(item)
    db.flush()
    db.refresh(item)
    return item


@router.patch("/prep/{item_id}", response_model=PrepItemRead)
def update_prep_item(
    item_id: UUID,
    payload: PrepItemUpdate,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> PrepChecklistItem:
    item = db.execute(
        select(PrepChecklistItem).where(
            PrepChecklistItem.id == item_id,
            PrepChecklistItem.user_id == current_user.id,
        )
    ).scalar_one_or_none()
    if item is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Checklist item not found."
        )
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(item, field, value)
    db.flush()
    db.refresh(item)
    return item


@router.delete("/prep/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_prep_item(
    item_id: UUID,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    item = db.execute(
        select(PrepChecklistItem).where(
            PrepChecklistItem.id == item_id,
            PrepChecklistItem.user_id == current_user.id,
        )
    ).scalar_one_or_none()
    if item is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Checklist item not found."
        )
    db.delete(item)
    db.flush()


@router.get("/goals", response_model=list[WeeklyGoalRead])
def list_weekly_goals(
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[WeeklyCareerGoal]:
    return list(
        db.execute(
            select(WeeklyCareerGoal)
            .where(WeeklyCareerGoal.user_id == current_user.id)
            .order_by(WeeklyCareerGoal.created_at.desc())
        ).scalars()
    )


@router.post("/goals", response_model=WeeklyGoalRead, status_code=status.HTTP_201_CREATED)
def create_weekly_goal(
    payload: WeeklyGoalCreate,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> WeeklyCareerGoal:
    goal = WeeklyCareerGoal(user_id=current_user.id, **payload.model_dump())
    db.add(goal)
    db.flush()
    db.refresh(goal)
    return goal


@router.patch("/goals/{goal_id}", response_model=WeeklyGoalRead)
def update_weekly_goal(
    goal_id: UUID,
    payload: WeeklyGoalUpdate,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> WeeklyCareerGoal:
    goal = db.execute(
        select(WeeklyCareerGoal).where(
            WeeklyCareerGoal.id == goal_id,
            WeeklyCareerGoal.user_id == current_user.id,
        )
    ).scalar_one_or_none()
    if goal is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Weekly goal not found."
        )
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(goal, field, value)
    db.flush()
    db.refresh(goal)
    return goal


@router.delete("/goals/{goal_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_weekly_goal(
    goal_id: UUID,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    goal = db.execute(
        select(WeeklyCareerGoal).where(
            WeeklyCareerGoal.id == goal_id,
            WeeklyCareerGoal.user_id == current_user.id,
        )
    ).scalar_one_or_none()
    if goal is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Weekly goal not found."
        )
    db.delete(goal)
    db.flush()
