"""Single consolidated Pydantic v2 application settings module."""

from functools import lru_cache
from typing import Literal
from urllib.parse import urlparse

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


def normalize_database_url(raw_url: str) -> str:
    """
    Normalize a PostgreSQL DSN to always use SQLAlchemy's psycopg 3 driver.

    Supabase often provides `postgres://...` or `postgresql://...`; rewriting
    the scheme to `postgresql+psycopg://` ensures SQLAlchemy selects psycopg 3
    consistently instead of looking for psycopg2.
    """
    url = raw_url.strip()
    if not url:
        return ""
    if url.startswith("postgres://"):
        return "postgresql+psycopg://" + url[len("postgres://") :]
    if url.startswith("postgresql://"):
        return "postgresql+psycopg://" + url[len("postgresql://") :]
    return url


class Settings(BaseSettings):
    # Application
    app_name: str = Field(default="Ananya's Room API", alias="APP_NAME")
    environment: Literal["development", "staging", "production", "test"] = Field(
        default="development", alias="ENVIRONMENT"
    )
    cors_origins: str = Field(default="http://localhost:5173", alias="CORS_ORIGINS")
    frontend_url: str = Field(default="http://localhost:5173", alias="FRONTEND_URL")
    default_timezone: str = Field(default="Asia/Kolkata", alias="DEFAULT_TIMEZONE")

    # PostgreSQL DSN (MUST use database password, NOT Supabase anon key)
    database_url: str = Field(default="", alias="DATABASE_URL")

    # Supabase Auth & Project
    supabase_url: str = Field(default="", alias="SUPABASE_URL")
    supabase_anon_key: str = Field(default="", alias="SUPABASE_ANON_KEY")
    supabase_jwt_mode: Literal["auto", "jwks", "hs256"] = Field(
        default="auto", alias="SUPABASE_JWT_MODE"
    )
    supabase_jwt_audience: str = Field(
        default="authenticated", alias="SUPABASE_JWT_AUDIENCE"
    )
    supabase_jwt_secret: str = Field(default="", alias="SUPABASE_JWT_SECRET")

    # Backend-ONLY secret (never exposed to frontend, never used for normal CRUD)
    supabase_service_role_key: str = Field(
        default="", alias="SUPABASE_SERVICE_ROLE_KEY"
    )

    # Private Supabase Storage bucket names
    storage_bucket_vision: str = Field(
        default="vision-board", alias="SUPABASE_STORAGE_BUCKET_VISION"
    )
    storage_bucket_avatars: str = Field(
        default="avatars", alias="SUPABASE_STORAGE_BUCKET_AVATARS"
    )

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
        populate_by_name=True,
    )

    @field_validator("database_url", mode="before")
    @classmethod
    def validate_and_normalize_db_url(cls, value: object) -> str:
        if value is None:
            return ""
        text_val = str(value).strip()
        if not text_val:
            return ""
        allowed = ("postgres://", "postgresql://", "postgresql+psycopg://")
        if not text_val.startswith(allowed):
            raise ValueError(
                "DATABASE_URL must start with 'postgres://', 'postgresql://', "
                "or 'postgresql+psycopg://'. Do not use SUPABASE_ANON_KEY as DATABASE_URL."
            )
        return normalize_database_url(text_val)

    @field_validator("supabase_url", mode="before")
    @classmethod
    def strip_trailing_slash(cls, value: object) -> str:
        if value is None:
            return ""
        return str(value).strip().rstrip("/")

    @property
    def cors_origins_list(self) -> list[str]:
        return [
            origin.strip()
            for origin in self.cors_origins.split(",")
            if origin.strip()
        ]

    @property
    def is_transaction_pooler(self) -> bool:
        """Detect Supabase Supavisor Transaction Pooler (port 6543)."""
        if not self.database_url:
            return False
        parsed = urlparse(self.database_url)
        return parsed.port == 6543

    @property
    def supabase_issuer(self) -> str:
        return f"{self.supabase_url}/auth/v1" if self.supabase_url else ""

    @property
    def supabase_jwks_url(self) -> str:
        return (
            f"{self.supabase_url}/auth/v1/.well-known/jwks.json"
            if self.supabase_url
            else ""
        )


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
