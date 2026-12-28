"""
SQLAlchemy 2.x database engine, declarative Base, and RLS-safe session helpers.

Security design:
- Uses DATABASE_URL (real PostgreSQL credentials, NEVER the Supabase anon key).
- Normal user requests run inside a SINGLE explicit transaction with:
    SELECT set_config('request.jwt.claims', :claims_json, true);
    SELECT set_config('request.jwt.claim.sub', :user_id_str, true);
    SELECT set_config('role', 'authenticated', true);
- Because `is_local = true`, PostgreSQL automatically reverts role and JWT
  claims when the transaction commits OR rolls back, so pooled connections
  cannot leak one user's identity into another request.
- Supavisor Transaction Pooler (port 6543) automatically disables server-side
  prepared statements via `prepare_threshold=None`.
"""

from collections.abc import Generator
from contextlib import contextmanager
import json
from typing import Any

from sqlalchemy import Engine, MetaData, create_engine, text
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.core.config import settings

# Deterministic constraint & index names keep Alembic autogenerate predictable.
NAMING_CONVENTION = {
    "ix": "ix_%(column_0_label)s",
    "uq": "uq_%(table_name)s_%(column_0_name)s",
    "ck": "ck_%(table_name)s_%(constraint_name)s",
    "fk": "fk_%(table_name)s_%(column_0_name)s_%(referred_table_name)s",
    "pk": "pk_%(table_name)s",
}

metadata = MetaData(naming_convention=NAMING_CONVENTION)


class Base(DeclarativeBase):
    """Declarative Base for all SQLAlchemy ORM models."""

    metadata = metadata


_engine: Engine | None = None
_session_factory: sessionmaker[Session] | None = None


def get_engine() -> Engine:
    """Lazily create and return the shared SQLAlchemy psycopg 3 engine."""
    global _engine, _session_factory

    if _engine is None:
        if not settings.database_url:
            raise RuntimeError(
                "DATABASE_URL is not configured. Set it in backend/.env using your "
                "Supabase PostgreSQL connection string (with the real DB password, "
                "never SUPABASE_ANON_KEY)."
            )

        connect_args: dict[str, Any] = {}
        if settings.is_transaction_pooler:
            # Supavisor Transaction Pooler (port 6543) does not support persistent
            # server-side prepared statements safely across pooled clients.
            connect_args["prepare_threshold"] = None

        _engine = create_engine(
            settings.database_url,
            pool_size=5,
            max_overflow=5,
            pool_timeout=30,
            pool_pre_ping=True,
            pool_reset_on_return="rollback",
            echo=settings.environment == "development",
            connect_args=connect_args,
        )

        _session_factory = sessionmaker(
            bind=_engine,
            class_=Session,
            expire_on_commit=False,
            autoflush=False,
        )

    return _engine


def get_session_factory() -> sessionmaker[Session]:
    """Return the bound sessionmaker, initializing the engine if needed."""
    if _session_factory is None:
        get_engine()
    assert _session_factory is not None
    return _session_factory


def apply_rls_context(session: Session, jwt_claims: dict[str, Any]) -> None:
    """
    Bind the verified Supabase JWT claims and `authenticated` role strictly to
    the CURRENT database transaction using parameterized `set_config(..., true)`.

    Must be called inside an active transaction (`BEGIN ...`).
    """
    sub = jwt_claims.get("sub")
    if not sub:
        raise ValueError("Verified JWT claims are missing required 'sub' user UUID.")

    claims_json = json.dumps(jwt_claims)
    session.execute(
        text(
            "SELECT "
            "set_config('request.jwt.claims', :claims, true), "
            "set_config('request.jwt.claim.sub', :sub, true), "
            "set_config('role', 'authenticated', true)"
        ),
        {"claims": claims_json, "sub": str(sub)},
    )


@contextmanager
def rls_session(jwt_claims: dict[str, Any]) -> Generator[Session, None, None]:
    """
    Open a single ACID transaction scoped to an authenticated Supabase user.

    Automatically commits on clean exit, rolls back on any error, and resets
    transaction-local RLS role & claims before returning the connection to pool.
    """
    factory = get_session_factory()
    session = factory()
    try:
        with session.begin():
            apply_rls_context(session, jwt_claims)
            yield session
    except Exception:
        # Ensure rollback completes cleanly even if inner code caught/raised oddly.
        if session.in_transaction():
            session.rollback()
        raise
    finally:
        session.close()


def get_public_health_session() -> Generator[Session, None, None]:
    """
    Read-only session strictly for infrastructure readiness probes (e.g. SELECT 1).
    NEVER use this for user CRUD endpoints.
    """
    factory = get_session_factory()
    session = factory()
    try:
        yield session
    finally:
        if session.in_transaction():
            session.rollback()
        session.close()
