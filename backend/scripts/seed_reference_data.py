"""
Idempotent CLI seed script for shared read-only reference data:
  - 10 Mochi catalogue items (`mochi_item_catalogue`)
  - 7 shared learning tracks (`learning_tracks`, user_id IS NULL)
  - 80 shared roadmap topics (`roadmap_topics`, user_id IS NULL)
  - Prerequisite edges (`roadmap_topic_prerequisites`)

Safe to run multiple times — existing rows are updated in place without creating
duplicates. Run directly with the backend venv (never exposed as an API route):

    cd ananyas-room/backend
    .\\.venv\\Scripts\\python.exe scripts\\seed_reference_data.py
"""

from decimal import Decimal
import json
from pathlib import Path
import sys

# Ensure `backend/` is importable when invoked as a script.
BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))

from sqlalchemy import select  # noqa: E402
from sqlalchemy.dialects.postgresql import insert as pg_insert  # noqa: E402
from sqlalchemy.orm import Session  # noqa: E402

from app.core.database import get_engine  # noqa: E402
from app.models.mochi import MochiItemCatalogue  # noqa: E402
from app.models.study import (  # noqa: E402
    LearningTrack,
    RoadmapTopic,
    RoadmapTopicPrerequisite,
)

# Exact items mirrored from frontend/src/data/homeData.ts
MOCHI_CATALOGUE_SEED: list[dict[str, object]] = [
    # Accessories
    {"slug": "bow", "name": "Pink Bow", "description": "A sweet ear ribbon", "category": "accessory", "coin_cost": 15},
    {"slug": "glasses", "name": "Tiny Glasses", "description": "Study buddy mode", "category": "accessory", "coin_cost": 25},
    {"slug": "scarf", "name": "Butter Scarf", "description": "Extra cozy warmth", "category": "accessory", "coin_cost": 30},
    {"slug": "crown", "name": "Golden Crown", "description": "For milestone days", "category": "accessory", "coin_cost": 50},
    # Outfits
    {"slug": "sweater", "name": "Blush Sweater", "description": "Soft knit comfort", "category": "outfit", "coin_cost": 20},
    {"slug": "hoodie", "name": "Sky Hoodie", "description": "Cozy study vibes", "category": "outfit", "coin_cost": 35},
    {"slug": "cape", "name": "Sage Cape", "description": "Little explorer", "category": "outfit", "coin_cost": 45},
    # Room decor
    {"slug": "rug", "name": "Woven Mat", "description": "Soft spot under Mochi", "category": "decor", "coin_cost": 15},
    {"slug": "plant", "name": "Sprout Pot", "description": "Tiny leafy friend", "category": "decor", "coin_cost": 25},
    {"slug": "stars", "name": "Paper Stars", "description": "Gentle room sparkle", "category": "decor", "coin_cost": 35},
]


def seed_mochi_catalogue(session: Session) -> int:
    for item in MOCHI_CATALOGUE_SEED:
        stmt = (
            pg_insert(MochiItemCatalogue)
            .values(**item)
            .on_conflict_do_update(
                index_elements=[MochiItemCatalogue.slug],
                set_={
                    "name": item["name"],
                    "description": item["description"],
                    "category": item["category"],
                    "coin_cost": item["coin_cost"],
                },
            )
        )
        session.execute(stmt)
    return len(MOCHI_CATALOGUE_SEED)


def seed_roadmap(session: Session) -> tuple[int, int, int]:
    seed_path = Path(__file__).resolve().parent / "roadmap_seed_data.json"
    tracks_data: list[dict] = json.loads(seed_path.read_text(encoding="utf-8"))

    # Map topic slug -> UUID for prerequisite edges.
    topic_id_by_slug: dict[str, object] = {}
    prereq_pairs: list[tuple[str, str]] = []
    topic_count = 0

    for order_idx, tdata in enumerate(tracks_data, start=1):
        existing_track = session.execute(
            select(LearningTrack).where(
                LearningTrack.user_id.is_(None),
                LearningTrack.slug == tdata["slug"],
            )
        ).scalar_one_or_none()

        if existing_track is None:
            track = LearningTrack(
                user_id=None,
                slug=tdata["slug"],
                number_label=tdata["number_label"],
                title=tdata["title"],
                short_title=tdata["short_title"],
                theme_id=tdata["theme_id"],
                display_order=order_idx,
                is_custom=False,
            )
            session.add(track)
            session.flush()
        else:
            track = existing_track
            track.number_label = tdata["number_label"]
            track.title = tdata["title"]
            track.short_title = tdata["short_title"]
            track.theme_id = tdata["theme_id"]
            track.display_order = order_idx

        for tp in tdata["topics"]:
            existing_topic = session.execute(
                select(RoadmapTopic).where(
                    RoadmapTopic.track_id == track.id,
                    RoadmapTopic.slug == tp["slug"],
                )
            ).scalar_one_or_none()

            if existing_topic is None:
                topic = RoadmapTopic(
                    track_id=track.id,
                    user_id=None,
                    slug=tp["slug"],
                    title=tp["title"],
                    description=tp.get("description"),
                    tier=tp["tier"],
                    level=tp["level"],
                    estimated_hours=Decimal(str(tp.get("estimated_hours", 1))),
                    default_subtopics=tp.get("default_subtopics", []),
                    display_order=int(tp.get("display_order", 0)),
                    is_custom=False,
                )
                session.add(topic)
                session.flush()
            else:
                topic = existing_topic
                topic.title = tp["title"]
                topic.description = tp.get("description")
                topic.tier = tp["tier"]
                topic.level = tp["level"]
                topic.estimated_hours = Decimal(str(tp.get("estimated_hours", 1)))
                topic.default_subtopics = tp.get("default_subtopics", [])
                topic.display_order = int(tp.get("display_order", 0))

            topic_id_by_slug[tp["slug"]] = topic.id
            topic_count += 1

            for prereq_slug in tp.get("prerequisites", []):
                if prereq_slug != tp["slug"]:
                    prereq_pairs.append((tp["slug"], prereq_slug))

    edge_count = 0
    for topic_slug, prereq_slug in prereq_pairs:
        topic_id = topic_id_by_slug.get(topic_slug)
        prereq_id = topic_id_by_slug.get(prereq_slug)
        if not topic_id or not prereq_id:
            continue
        stmt = (
            pg_insert(RoadmapTopicPrerequisite)
            .values(topic_id=topic_id, prerequisite_topic_id=prereq_id)
            .on_conflict_do_nothing(
                index_elements=[
                    RoadmapTopicPrerequisite.topic_id,
                    RoadmapTopicPrerequisite.prerequisite_topic_id,
                ]
            )
        )
        result = session.execute(stmt)
        if result.rowcount and result.rowcount > 0:
            edge_count += result.rowcount

    return len(tracks_data), topic_count, edge_count


def main() -> None:
    engine = get_engine()
    with Session(engine) as session:
        with session.begin():
            mochi_count = seed_mochi_catalogue(session)
            track_count, topic_count, new_edges = seed_roadmap(session)

    print(
        f"Seed complete: {mochi_count} Mochi items, "
        f"{track_count} tracks, {topic_count} topics, "
        f"{new_edges} new prerequisite edges."
    )


if __name__ == "__main__":
    main()
