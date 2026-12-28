"""Compatibility re-export — use `app.core.config` directly in new code."""

from app.core.config import Settings, get_settings, settings

__all__ = ["Settings", "get_settings", "settings"]
