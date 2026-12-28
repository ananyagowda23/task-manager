"""
Supabase Auth JWT validation for FastAPI.

Supports both:
- Asymmetric signing via Supabase JWKS (ES256 / RS256) — preferred default
- Legacy symmetric HS256 using SUPABASE_JWT_SECRET (only when configured)

NEVER trusts client-supplied user IDs; always extracts `sub` from verified claims.
"""

from dataclasses import dataclass
import time
from typing import Any
from uuid import UUID

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
import httpx
import jwt
from jwt import PyJWK

from app.core.config import settings

bearer_scheme = HTTPBearer(auto_error=False)

JWKS_CACHE_TTL_SECONDS = 3600
_jwks_cache: dict[str, Any] = {"fetched_at": 0.0, "keys": []}


@dataclass(frozen=True)
class AuthenticatedUser:
    """Verified identity extracted from a Supabase access token."""

    id: UUID
    role: str
    email: str | None
    claims: dict[str, Any]


def _fetch_jwks(force_refresh: bool = False) -> list[dict[str, Any]]:
    """Fetch and cache Supabase public JWKS signing keys."""
    if not settings.supabase_jwks_url:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Supabase Auth URL is not configured.",
        )

    now = time.monotonic()
    cached_keys = _jwks_cache["keys"]
    if (
        not force_refresh
        and cached_keys
        and (now - _jwks_cache["fetched_at"] < JWKS_CACHE_TTL_SECONDS)
    ):
        return cached_keys

    try:
        with httpx.Client(timeout=5.0) as client:
            resp = client.get(settings.supabase_jwks_url)
            resp.raise_for_status()
            payload = resp.json()
    except httpx.HTTPError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to fetch Supabase JWKS keys.",
        ) from exc

    keys = payload.get("keys", [])
    if not isinstance(keys, list) or not keys:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Supabase JWKS response contains no signing keys.",
        )

    _jwks_cache["fetched_at"] = now
    _jwks_cache["keys"] = keys
    return keys


def _decode_with_jwks(token: str, header: dict[str, Any]) -> dict[str, Any]:
    kid = header.get("kid")
    alg = header.get("alg", "")
    if alg not in ("ES256", "RS256"):
        raise jwt.InvalidAlgorithmError(f"Unsupported asymmetric JWT alg: {alg}")

    keys = _fetch_jwks(force_refresh=False)
    jwk_dict = next((k for k in keys if k.get("kid") == kid), None)
    if jwk_dict is None:
        # Handle key rotation cleanly by refreshing once.
        keys = _fetch_jwks(force_refresh=True)
        jwk_dict = next((k for k in keys if k.get("kid") == kid), None)

    if jwk_dict is None:
        raise jwt.InvalidTokenError("Signing key (kid) not found in Supabase JWKS.")

    signing_key = PyJWK.from_dict(jwk_dict).key
    options = {"require": ["sub", "exp", "aud"]}
    kwargs: dict[str, Any] = {
        "algorithms": [alg],
        "audience": settings.supabase_jwt_audience,
        "options": options,
    }
    if settings.supabase_issuer:
        kwargs["issuer"] = settings.supabase_issuer

    return jwt.decode(token, signing_key, **kwargs)


def _decode_with_hs256(token: str) -> dict[str, Any]:
    if not settings.supabase_jwt_secret:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="SUPABASE_JWT_SECRET is not configured for HS256 validation.",
        )
    options = {"require": ["sub", "exp", "aud"]}
    kwargs: dict[str, Any] = {
        "algorithms": ["HS256"],
        "audience": settings.supabase_jwt_audience,
        "options": options,
    }
    if settings.supabase_issuer:
        kwargs["issuer"] = settings.supabase_issuer

    return jwt.decode(token, settings.supabase_jwt_secret, **kwargs)


def verify_supabase_jwt(token: str) -> AuthenticatedUser:
    """Validate a raw Supabase access JWT and return an AuthenticatedUser."""
    try:
        header = jwt.get_unverified_header(token)
    except jwt.PyJWTError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Malformed authentication token.",
        ) from exc

    alg = header.get("alg", "")
    mode = settings.supabase_jwt_mode

    try:
        if mode == "jwks":
            claims = _decode_with_jwks(token, header)
        elif mode == "hs256":
            claims = _decode_with_hs256(token)
        else:
            # auto: prefer asymmetric JWKS for ES256/RS256; allow HS256 only if secret set
            if alg in ("ES256", "RS256"):
                claims = _decode_with_jwks(token, header)
            elif alg == "HS256" and settings.supabase_jwt_secret:
                claims = _decode_with_hs256(token)
            else:
                raise jwt.InvalidAlgorithmError(
                    f"Unsupported or unconfigured JWT signing algorithm: {alg}"
                )
    except jwt.ExpiredSignatureError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication token has expired.",
        ) from exc
    except jwt.PyJWTError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication token.",
        ) from exc

    try:
        user_id = UUID(str(claims["sub"]))
    except (KeyError, ValueError, TypeError) as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token subject is not a valid UUID.",
        ) from exc

    return AuthenticatedUser(
        id=user_id,
        role=str(claims.get("role", "authenticated")),
        email=claims.get("email"),
        claims=claims,
    )


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> AuthenticatedUser:
    """FastAPI dependency returning the verified Supabase user."""
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing Bearer authentication token.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return verify_supabase_jwt(credentials.credentials)
