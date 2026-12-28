"""
Backend-only Supabase Storage REST helper for private buckets.

Security boundaries:
- Uses `SUPABASE_SERVICE_ROLE_KEY` strictly on the backend (NEVER exposed to
  frontend, NEVER used for ordinary CRUD).
- Callers MUST first authenticate via Supabase JWT (`get_current_user`) and
  verify DB ownership via RLS (`get_db`) before calling any helper here.
- Every path is strictly confined to `{user_id}/{filename}` (no `..` traversal).
"""

from pathlib import PurePosixPath
from uuid import UUID, uuid4

from fastapi import HTTPException, status
import httpx

from app.core.config import settings

ALLOWED_IMAGE_TYPES: dict[str, str] = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "image/gif": ".gif",
}
MAX_IMAGE_BYTES = 5 * 1024 * 1024  # 5 MB
DEFAULT_DOWNLOAD_EXPIRES_IN = 3600  # 1 hour


def _require_storage_config() -> tuple[str, str]:
    if not settings.supabase_url or not settings.supabase_service_role_key:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=(
                "Supabase Storage is not configured yet. Set SUPABASE_URL and "
                "SUPABASE_SERVICE_ROLE_KEY in backend/.env."
            ),
        )
    return settings.supabase_url, settings.supabase_service_role_key


def _auth_headers(service_key: str) -> dict[str, str]:
    return {
        "apikey": service_key,
        "Authorization": f"Bearer {service_key}",
        "Content-Type": "application/json",
    }


def build_safe_image_path(user_id: UUID, content_type: str) -> str:
    """Validate MIME type and generate a collision-free `{user_id}/{uuid}.{ext}` path."""
    ext = ALLOWED_IMAGE_TYPES.get(content_type.lower().strip())
    if ext is None:
        allowed = ", ".join(sorted(ALLOWED_IMAGE_TYPES.keys()))
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported image content_type '{content_type}'. Allowed: {allowed}",
        )
    return f"{user_id}/{uuid4()}{ext}"


def assert_user_owns_path(user_id: UUID, storage_path: str) -> str:
    """Reject traversal tricks and ensure object path lives strictly under `{user_id}/`."""
    cleaned = storage_path.strip().lstrip("/")
    p = PurePosixPath(cleaned)
    if ".." in p.parts or len(p.parts) != 2 or p.parts[0] != str(user_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid storage_path — must be under your own user folder.",
        )
    return cleaned


def create_signed_upload_url(bucket: str, storage_path: str) -> dict[str, object]:
    """Request a short-lived signed upload URL from Supabase Storage."""
    base_url, service_key = _require_storage_config()
    url = f"{base_url}/storage/v1/object/upload/sign/{bucket}/{storage_path}"
    try:
        with httpx.Client(timeout=8.0) as client:
            resp = client.post(url, headers=_auth_headers(service_key), json={})
            resp.raise_for_status()
            data = resp.json()
    except httpx.HTTPError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Unable to generate signed upload URL from Supabase Storage.",
        ) from exc

    signed_rel = str(data.get("url", ""))
    signed_url = signed_rel if signed_rel.startswith("http") else f"{base_url}/storage/v1{signed_rel}"
    return {
        "bucket": bucket,
        "storage_path": storage_path,
        "signed_url": signed_url,
        "token": data.get("token"),
        "max_bytes": MAX_IMAGE_BYTES,
    }


def create_signed_download_url(
    bucket: str,
    storage_path: str,
    expires_in: int = DEFAULT_DOWNLOAD_EXPIRES_IN,
) -> dict[str, object]:
    """Request a short-lived signed read URL for a private Storage object."""
    base_url, service_key = _require_storage_config()
    url = f"{base_url}/storage/v1/object/sign/{bucket}/{storage_path}"
    try:
        with httpx.Client(timeout=8.0) as client:
            resp = client.post(
                url,
                headers=_auth_headers(service_key),
                json={"expiresIn": expires_in},
            )
            resp.raise_for_status()
            data = resp.json()
    except httpx.HTTPError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Unable to generate signed download URL from Supabase Storage.",
        ) from exc

    signed_rel = str(data.get("signedURL") or data.get("signedUrl") or "")
    signed_url = signed_rel if signed_rel.startswith("http") else f"{base_url}/storage/v1{signed_rel}"
    return {
        "bucket": bucket,
        "storage_path": storage_path,
        "signed_url": signed_url,
        "expires_in": expires_in,
    }


def delete_storage_object(bucket: str, storage_path: str) -> None:
    """Delete a private Storage object (best-effort if already removed)."""
    base_url, service_key = _require_storage_config()
    url = f"{base_url}/storage/v1/object/{bucket}/{storage_path}"
    delete_headers = {
        "apikey": service_key,
        "Authorization": f"Bearer {service_key}",
    }
    try:
        with httpx.Client(timeout=8.0) as client:
            resp = client.delete(url, headers=delete_headers)
            if resp.status_code not in (200, 204, 404):
                resp.raise_for_status()
    except httpx.HTTPError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Unable to delete image from Supabase Storage.",
        ) from exc
