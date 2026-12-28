from fastapi import APIRouter, HTTPException, status
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app.core.database import get_public_health_session

router = APIRouter(tags=["health"])


@router.get("/health")
def health_check() -> dict[str, str]:
    """Liveness probe — confirms FastAPI process is running."""
    return {"status": "healthy"}


@router.get("/health/db")
def database_health_check() -> dict[str, str]:
    """Readiness probe — verifies PostgreSQL connectivity with `SELECT 1`."""
    gen = get_public_health_session()
    session = next(gen)
    try:
        session.execute(text("SELECT 1"))
        return {"status": "healthy", "database": "connected"}
    except (RuntimeError, SQLAlchemyError) as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database connection unavailable.",
        ) from exc
    finally:
        try:
            next(gen)
        except StopIteration:
            pass
