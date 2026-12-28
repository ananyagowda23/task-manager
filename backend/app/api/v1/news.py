"""Live real-world AI & technology news aggregator (public cached RSS/JSON feeds).

Zero fabricated stories — fetches only real public feeds with safe HTML stripping,
strict http(s) URL filtering, and a 20-minute in-memory TTL cache.
"""

from __future__ import annotations

import asyncio
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
import hashlib
import html
import re
import time
from typing import Literal
import xml.etree.ElementTree as ET

from fastapi import APIRouter, Query
import httpx

router = APIRouter(prefix="/news", tags=["news"])

CategoryType = Literal["Models", "Tools", "Research", "Industry", "Developer Skills"]

CACHE_TTL_SECONDS = 20 * 60
_cache: dict[str, object] = {"fetched_at": 0.0, "payload": None}

_TAG_RE = re.compile(r"<[^>]+>")
_WS_RE = re.compile(r"\s+")

FEEDS: list[tuple[str, str, str]] = [
    ("OpenAI News", "rss", "https://openai.com/news/rss.xml"),
    ("TechCrunch AI", "rss", "https://techcrunch.com/category/artificial-intelligence/feed/"),
    ("The Verge AI", "atom", "https://www.theverge.com/rss/ai-artificial-intelligence/index.xml"),
    ("Hacker News", "hn", "https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=12"),
]


def _clean_text(raw: str | None, max_len: int = 180) -> str:
    if not raw:
        return ""
    stripped = _TAG_RE.sub(" ", html.unescape(raw))
    compact = _WS_RE.sub(" ", stripped).strip()
    if len(compact) <= max_len:
        return compact
    return compact[: max_len - 1].rsplit(" ", 1)[0].rstrip(".,;:") + "…"


def _safe_url(raw: str | None) -> str | None:
    if not raw:
        return None
    u = raw.strip()
    if u.lower().startswith(("http://", "https://")):
        return u
    return None


def _parse_iso(raw: str | None) -> str:
    if not raw:
        return datetime.now(timezone.utc).isoformat()
    text = raw.strip()
    try:
        dt = parsedate_to_datetime(text)
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt.astimezone(timezone.utc).isoformat()
    except Exception:
        pass
    try:
        dt = datetime.fromisoformat(text.replace("Z", "+00:00"))
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt.astimezone(timezone.utc).isoformat()
    except Exception:
        return datetime.now(timezone.utc).isoformat()


def _classify(headline: str, summary: str, source: str) -> CategoryType:
    blob = f"{headline} {summary}".lower()
    if any(k in blob for k in ("paper", "benchmark", "arxiv", "research", "study", "safety", "alignment")):
        return "Research"
    if any(k in blob for k in ("model", "gpt", "claude", "gemini", "llama", "mistral", "llm", "reasoning", "weights", "open-weight")):
        return "Models"
    if any(k in blob for k in ("code", "coding", "developer", "programming", "python", "rust", "javascript", "typescript", "sql", "linux", "kernel", "compiler", "git", "algorithm")):
        return "Developer Skills"
    if any(k in blob for k in ("sdk", "api", "cli", "tool", "framework", "agent", "mcp", "app", "browser", "plugin", "release", "launch", "open source", "open-source")):
        return "Tools"
    if source in ("OpenAI News", "TechCrunch AI", "The Verge AI"):
        return "Industry"
    return "Industry"


def _make_item(
    *,
    source: str,
    headline: str,
    summary: str,
    url: str,
    published_at: str,
) -> dict[str, object]:
    item_id = "live-" + hashlib.sha1(url.encode("utf-8")).hexdigest()[:12]
    clean_headline = _clean_text(headline, 160)
    clean_summary = _clean_text(summary, 180)
    return {
        "id": item_id,
        "headline": clean_headline,
        "summary": clean_summary,
        "source": source,
        "url": url,
        "published_at": published_at,
        "category": _classify(clean_headline, clean_summary, source),
    }


def _parse_rss(xml_bytes: bytes, source: str, limit: int = 8) -> list[dict[str, object]]:
    items: list[dict[str, object]] = []
    root = ET.fromstring(xml_bytes)
    for node in root.findall(".//item")[:limit]:
        title = node.findtext("title")
        link = _safe_url(node.findtext("link"))
        desc = node.findtext("description") or ""
        pub = _parse_iso(node.findtext("pubDate"))
        if title and link:
            items.append(
                _make_item(
                    source=source,
                    headline=title,
                    summary=desc,
                    url=link,
                    published_at=pub,
                )
            )
    return items


def _parse_atom(xml_bytes: bytes, source: str, limit: int = 8) -> list[dict[str, object]]:
    items: list[dict[str, object]] = []
    root = ET.fromstring(xml_bytes)
    ns = {"a": "http://www.w3.org/2005/Atom"}
    entries = root.findall("a:entry", ns) or root.findall("entry")
    for entry in entries[:limit]:
        title = entry.findtext("a:title", default="", namespaces=ns) or entry.findtext("title", default="")
        link_url: str | None = None
        for link_el in entry.findall("a:link", ns) or entry.findall("link"):
            href = link_el.attrib.get("href")
            rel = link_el.attrib.get("rel", "alternate")
            if href and rel == "alternate":
                link_url = _safe_url(href)
                break
        if not link_url:
            link_url = _safe_url(entry.findtext("a:id", namespaces=ns))
        summary = (
            entry.findtext("a:summary", default="", namespaces=ns)
            or entry.findtext("a:content", default="", namespaces=ns)
            or entry.findtext("summary", default="")
        )
        pub = _parse_iso(
            entry.findtext("a:updated", namespaces=ns)
            or entry.findtext("a:published", namespaces=ns)
            or entry.findtext("updated")
        )
        if title and link_url:
            items.append(
                _make_item(
                    source=source,
                    headline=title,
                    summary=summary,
                    url=link_url,
                    published_at=pub,
                )
            )
    return items


def _parse_hn(data: dict[str, object], source: str, limit: int = 10) -> list[dict[str, object]]:
    items: list[dict[str, object]] = []
    hits = data.get("hits")
    if not isinstance(hits, list):
        return items
    for hit in hits[:limit]:
        if not isinstance(hit, dict):
            continue
        title = hit.get("title")
        object_id = hit.get("objectID")
        raw_url = hit.get("url") or (
            f"https://news.ycombinator.com/item?id={object_id}" if object_id else None
        )
        url = _safe_url(str(raw_url) if raw_url else None)
        points = hit.get("points")
        comments = hit.get("num_comments")
        summary = ""
        if isinstance(points, int) and isinstance(comments, int):
            summary = f"Trending on Hacker News · {points} points, {comments} comments."
        pub = _parse_iso(str(hit.get("created_at") or ""))
        if isinstance(title, str) and url:
            items.append(
                _make_item(
                    source=source,
                    headline=title,
                    summary=summary,
                    url=url,
                    published_at=pub,
                )
            )
    return items


async def _fetch_feed(
    client: httpx.AsyncClient,
    name: str,
    kind: str,
    url: str,
) -> list[dict[str, object]]:
    resp = await client.get(url)
    resp.raise_for_status()
    if kind == "rss":
        return _parse_rss(resp.content, name)
    if kind == "atom":
        return _parse_atom(resp.content, name)
    return _parse_hn(resp.json(), name)


@router.get("/tech")
async def get_live_tech_news(
    limit: int = Query(default=18, ge=1, le=40),
    refresh: bool = Query(default=False),
) -> dict[str, object]:
    """Return live AI & technology stories from verified public RSS/JSON feeds."""
    now = time.monotonic()
    cached_payload = _cache.get("payload")
    fetched_at = float(_cache.get("fetched_at") or 0.0)
    if not refresh and cached_payload is not None and (now - fetched_at) < CACHE_TTL_SECONDS:
        payload = dict(cached_payload)  # type: ignore[arg-type]
        payload["items"] = list(payload["items"])[:limit]  # type: ignore[index]
        return payload

    headers = {
        "User-Agent": "AnanyasRoom/1.0 (+https://task-manager-phi-two-45.vercel.app)",
        "Accept": "application/json, application/rss+xml, application/atom+xml, application/xml, text/xml",
    }
    async with httpx.AsyncClient(timeout=7.0, follow_redirects=True, headers=headers) as client:
        results = await asyncio.gather(
            *(_fetch_feed(client, name, kind, url) for name, kind, url in FEEDS),
            return_exceptions=True,
        )

    merged: list[dict[str, object]] = []
    seen_urls: set[str] = set()
    sources_ok: list[str] = []
    buckets: list[list[dict[str, object]]] = []

    for (name, _kind, _url), res in zip(FEEDS, results):
        if isinstance(res, Exception) or not res:
            continue
        sources_ok.append(name)
        deduped: list[dict[str, object]] = []
        for item in res:
            item_url = str(item["url"])
            if item_url in seen_urls:
                continue
            seen_urls.add(item_url)
            deduped.append(item)
        deduped.sort(key=lambda x: str(x["published_at"]), reverse=True)
        if deduped:
            buckets.append(deduped)

    # Round-robin across sources so AI news (OpenAI/TechCrunch/Verge) & general tech (HN) stay balanced
    max_len = max((len(b) for b in buckets), default=0)
    for idx in range(max_len):
        for b in buckets:
            if idx < len(b):
                merged.append(b[idx])

    full_payload: dict[str, object] = {
        "items": merged,
        "sources": sources_ok,
        "updated_at": datetime.now(timezone.utc).isoformat(),
    }

    if merged:
        _cache["fetched_at"] = now
        _cache["payload"] = full_payload

    return {
        "items": merged[:limit],
        "sources": sources_ok,
        "updated_at": full_payload["updated_at"],
    }
