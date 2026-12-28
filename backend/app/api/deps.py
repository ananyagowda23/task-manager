"""Shared FastAPI dependencies enforcing verified JWT + transaction-local RLS."""

from collections.abc import Generator

from fastapi import Depends
from sqlalchemy.orm import Session

from app.core.database import rls_session
from app.core.security import AuthenticatedUser, get_current_user


def get_db(
    current_user: AuthenticatedUser = Depends(get_current_user),
) -> Generator[Session, None, None]:
    """
    Yield an RLS-scoped SQLAlchemy session bound to the authenticated user.

    Normal user CRUD endpoints MUST depend on `get_db` so PostgreSQL enforces
    `auth.uid()` inside the transaction and service_role is never used.
    """
    with rls_session(current_user.claims) as session:
        yield session
