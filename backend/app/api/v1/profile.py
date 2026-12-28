"""Profile API routes — authenticated via Supabase JWT + RLS."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_db
from app.core.config import settings
from app.core.security import AuthenticatedUser, get_current_user
from app.models.profile import Profile
from app.schemas.profile import ProfileRead, ProfileUpdate

router = APIRouter(prefix="/profile", tags=["profile"])


def _default_display_name(user: AuthenticatedUser) -> str:
    meta = user.claims.get("user_metadata")
    if isinstance(meta, dict):
        for key in ("display_name", "full_name", "name"):
            val = meta.get(key)
            if isinstance(val, str) and val.strip():
                return val.strip()[:80]
    if user.email:
        local = user.email.split("@", 1)[0].strip()
        if local:
            return local[:80]
    return "Ananya"


@router.get("", response_model=ProfileRead)
def get_my_profile(
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Profile:
    """
    Fetch the signed-in user's profile.

    Lazily creates the row on first authenticated visit using only the user's
    own JWT + RLS (`auth.uid() = id`) — never service_role.
    """
    profile = db.execute(
        select(Profile).where(Profile.id == current_user.id)
    ).scalar_one_or_none()

    if profile is None:
        profile = Profile(
            id=current_user.id,
            display_name=_default_display_name(current_user),
            timezone=settings.default_timezone,
        )
        db.add(profile)
        db.flush()
        db.refresh(profile)

    return profile


@router.patch("", response_model=ProfileRead)
def update_my_profile(
    payload: ProfileUpdate,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Profile:
    """Update the signed-in user's profile fields."""
    profile = db.execute(
        select(Profile).where(Profile.id == current_user.id)
    ).scalar_one_or_none()

    if profile is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Profile not found. Call GET /api/v1/profile first to initialize.",
        )

    updates = payload.model_dump(exclude_unset=True)
    if "avatar_storage_path" in updates and updates["avatar_storage_path"]:
        expected_prefix = f"{current_user.id}/"
        if not updates["avatar_storage_path"].startswith(expected_prefix):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="avatar_storage_path must be scoped to your own user folder.",
            )

    for field, value in updates.items():
        setattr(profile, field, value)

    db.flush()
    db.refresh(profile)
    return profile
