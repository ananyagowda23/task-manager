"""Initial 21-table schema with constraints, grants, updated_at triggers, and RLS.

Revision ID: 9220c2a7b248
Revises:
Create Date: 2026-12-27 10:52:50.489921
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = "9220c2a7b248"
down_revision: Union[str, Sequence[str], None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

ALL_TABLES: tuple[str, ...] = (
    "profiles",
    "habits",
    "habit_completions",
    "reminders",
    "reminder_completions",
    "hydration_goals",
    "water_entries",
    "learning_tracks",
    "roadmap_topics",
    "roadmap_topic_prerequisites",
    "user_roadmap_progress",
    "study_sessions",
    "internship_applications",
    "interview_rounds",
    "prep_checklist_items",
    "weekly_career_goals",
    "vision_categories",
    "vision_items",
    "mochi_item_catalogue",
    "user_inventory",
    "mochi_stats",
)

MUTABLE_TABLES: tuple[str, ...] = (
    "profiles",
    "habits",
    "reminders",
    "hydration_goals",
    "user_roadmap_progress",
    "study_sessions",
    "internship_applications",
    "interview_rounds",
    "prep_checklist_items",
    "weekly_career_goals",
    "vision_items",
    "mochi_stats",
)

DIRECT_USER_OWNED_TABLES: tuple[str, ...] = (
    "habits",
    "habit_completions",
    "reminders",
    "reminder_completions",
    "hydration_goals",
    "water_entries",
    "internship_applications",
    "prep_checklist_items",
    "weekly_career_goals",
    "vision_categories",
    "vision_items",
    "user_inventory",
    "mochi_stats",
)


def upgrade() -> None:
    # Ensure pgcrypto is available for gen_random_uuid() on older PG versions.
    op.execute('CREATE EXTENSION IF NOT EXISTS "pgcrypto"')

    # ── 1. Identity ──────────────────────────────────────────
    op.create_table(
        "profiles",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("display_name", sa.Text(), nullable=False),
        sa.Column("avatar_storage_path", sa.Text(), nullable=True),
        sa.Column(
            "timezone",
            sa.Text(),
            server_default="Asia/Kolkata",
            nullable=False,
        ),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint("id", name="pk_profiles"),
        sa.CheckConstraint(
            "length(trim(display_name)) > 0",
            name="ck_profiles_display_name_not_empty",
        ),
    )

    # Link profiles.id -> auth.users(id) when running inside Supabase PostgreSQL.
    op.execute(
        """
        DO $$
        BEGIN
            IF EXISTS (
                SELECT 1
                FROM information_schema.tables
                WHERE table_schema = 'auth' AND table_name = 'users'
            ) THEN
                ALTER TABLE public.profiles
                    ADD CONSTRAINT fk_profiles_id_auth_users
                    FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;
            END IF;
        END $$;
        """
    )

    # ── 2. Habits & Daily Completions ────────────────────────
    op.create_table(
        "habits",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            server_default=sa.text("gen_random_uuid()"),
            nullable=False,
        ),
        sa.Column("user_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("title", sa.Text(), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("icon", sa.Text(), server_default="heart", nullable=False),
        sa.Column("category", sa.Text(), server_default="Other", nullable=False),
        sa.Column(
            "repeat_days",
            postgresql.ARRAY(sa.SmallInteger()),
            server_default=sa.text("ARRAY[0,1,2,3,4,5,6]::smallint[]"),
            nullable=False,
        ),
        sa.Column(
            "is_active",
            sa.Boolean(),
            server_default=sa.text("true"),
            nullable=False,
        ),
        sa.Column(
            "display_order",
            sa.Integer(),
            server_default=sa.text("0"),
            nullable=False,
        ),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column("deleted_at", sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint("id", name="pk_habits"),
        sa.ForeignKeyConstraint(
            ["user_id"],
            ["profiles.id"],
            name="fk_habits_user_id_profiles",
            ondelete="CASCADE",
        ),
        sa.UniqueConstraint("id", "user_id", name="uq_habits_id_user_id"),
        sa.CheckConstraint(
            "length(trim(title)) > 0", name="ck_habits_title_not_empty"
        ),
        sa.CheckConstraint(
            "display_order >= 0", name="ck_habits_display_order_non_negative"
        ),
        sa.CheckConstraint(
            "cardinality(repeat_days) > 0 AND repeat_days <@ ARRAY[0,1,2,3,4,5,6]::smallint[]",
            name="ck_habits_repeat_days_valid",
        ),
    )
    op.create_index(
        "ix_habits_user_active_order",
        "habits",
        ["user_id", "is_active", "display_order"],
        postgresql_where=sa.text("deleted_at IS NULL"),
    )

    op.create_table(
        "habit_completions",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            server_default=sa.text("gen_random_uuid()"),
            nullable=False,
        ),
        sa.Column("habit_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("user_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("habit_title_snapshot", sa.Text(), nullable=False),
        sa.Column("habit_category_snapshot", sa.Text(), nullable=False),
        sa.Column("log_date", sa.Date(), nullable=False),
        sa.Column(
            "completed_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint("id", name="pk_habit_completions"),
        sa.ForeignKeyConstraint(
            ["user_id"],
            ["profiles.id"],
            name="fk_habit_completions_user_id_profiles",
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["habit_id", "user_id"],
            ["habits.id", "habits.user_id"],
            name="fk_habit_completions_habit_owner",
            ondelete="RESTRICT",
        ),
        sa.UniqueConstraint(
            "habit_id", "log_date", name="uq_habit_completions_habit_date"
        ),
    )
    op.create_index(
        "ix_habit_completions_user_date",
        "habit_completions",
        ["user_id", sa.text("log_date DESC")],
    )
    op.create_index(
        "ix_habit_completions_habit_date",
        "habit_completions",
        ["habit_id", sa.text("log_date DESC")],
    )

    # ── 3. Tonight Reminders ─────────────────────────────────
    op.create_table(
        "reminders",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            server_default=sa.text("gen_random_uuid()"),
            nullable=False,
        ),
        sa.Column("user_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("title", sa.Text(), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("scheduled_time", sa.Time(), nullable=False),
        sa.Column("color", sa.Text(), server_default="#F5D867", nullable=False),
        sa.Column(
            "enabled", sa.Boolean(), server_default=sa.text("true"), nullable=False
        ),
        sa.Column(
            "repeat_days",
            postgresql.ARRAY(sa.SmallInteger()),
            server_default=sa.text("ARRAY[0,1,2,3,4,5,6]::smallint[]"),
            nullable=False,
        ),
        sa.Column("recurrence_rule", sa.Text(), nullable=True),
        sa.Column(
            "display_order",
            sa.Integer(),
            server_default=sa.text("0"),
            nullable=False,
        ),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column("deleted_at", sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint("id", name="pk_reminders"),
        sa.ForeignKeyConstraint(
            ["user_id"],
            ["profiles.id"],
            name="fk_reminders_user_id_profiles",
            ondelete="CASCADE",
        ),
        sa.UniqueConstraint("id", "user_id", name="uq_reminders_id_user_id"),
        sa.CheckConstraint(
            "length(trim(title)) > 0", name="ck_reminders_title_not_empty"
        ),
        sa.CheckConstraint(
            "display_order >= 0", name="ck_reminders_display_order_non_negative"
        ),
        sa.CheckConstraint(
            "cardinality(repeat_days) > 0 AND repeat_days <@ ARRAY[0,1,2,3,4,5,6]::smallint[]",
            name="ck_reminders_repeat_days_valid",
        ),
    )
    op.create_index(
        "ix_reminders_user_enabled_time",
        "reminders",
        ["user_id", "enabled", "scheduled_time"],
        postgresql_where=sa.text("deleted_at IS NULL"),
    )

    op.create_table(
        "reminder_completions",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            server_default=sa.text("gen_random_uuid()"),
            nullable=False,
        ),
        sa.Column("reminder_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("user_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("reminder_title_snapshot", sa.Text(), nullable=False),
        sa.Column("log_date", sa.Date(), nullable=False),
        sa.Column(
            "completed_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint("id", name="pk_reminder_completions"),
        sa.ForeignKeyConstraint(
            ["user_id"],
            ["profiles.id"],
            name="fk_reminder_completions_user_id_profiles",
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["reminder_id", "user_id"],
            ["reminders.id", "reminders.user_id"],
            name="fk_reminder_completions_reminder_owner",
            ondelete="RESTRICT",
        ),
        sa.UniqueConstraint(
            "reminder_id", "log_date", name="uq_reminder_completions_reminder_date"
        ),
    )
    op.create_index(
        "ix_reminder_completions_user_date",
        "reminder_completions",
        ["user_id", sa.text("log_date DESC")],
    )
    op.create_index(
        "ix_reminder_completions_rem_date",
        "reminder_completions",
        ["reminder_id", sa.text("log_date DESC")],
    )

    # ── 4. Water Tracking ────────────────────────────────────
    op.create_table(
        "hydration_goals",
        sa.Column("user_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column(
            "daily_goal_ml",
            sa.Integer(),
            server_default=sa.text("2500"),
            nullable=False,
        ),
        sa.Column(
            "glass_size_ml",
            sa.Integer(),
            server_default=sa.text("250"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint("user_id", name="pk_hydration_goals"),
        sa.ForeignKeyConstraint(
            ["user_id"],
            ["profiles.id"],
            name="fk_hydration_goals_user_id_profiles",
            ondelete="CASCADE",
        ),
        sa.CheckConstraint(
            "daily_goal_ml BETWEEN 500 AND 10000",
            name="ck_hydration_goals_daily_goal_range",
        ),
        sa.CheckConstraint(
            "glass_size_ml BETWEEN 50 AND 2000",
            name="ck_hydration_goals_glass_size_range",
        ),
    )

    op.create_table(
        "water_entries",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            server_default=sa.text("gen_random_uuid()"),
            nullable=False,
        ),
        sa.Column("user_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("amount_ml", sa.Integer(), nullable=False),
        sa.Column("log_date", sa.Date(), nullable=False),
        sa.Column("client_entry_key", sa.Text(), nullable=True),
        sa.Column(
            "entry_time",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column("undone_at", sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint("id", name="pk_water_entries"),
        sa.ForeignKeyConstraint(
            ["user_id"],
            ["profiles.id"],
            name="fk_water_entries_user_id_profiles",
            ondelete="CASCADE",
        ),
        sa.CheckConstraint(
            "amount_ml > 0 AND amount_ml <= 2000",
            name="ck_water_entries_amount_ml_positive",
        ),
    )
    op.create_index(
        "uq_water_entries_user_client_key",
        "water_entries",
        ["user_id", "client_entry_key"],
        unique=True,
        postgresql_where=sa.text("client_entry_key IS NOT NULL"),
    )
    op.create_index(
        "ix_water_entries_user_log_date_active",
        "water_entries",
        ["user_id", sa.text("log_date DESC")],
        postgresql_where=sa.text("undone_at IS NULL"),
    )

    # ── 5. Study & Learning Roadmap ──────────────────────────
    op.create_table(
        "learning_tracks",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            server_default=sa.text("gen_random_uuid()"),
            nullable=False,
        ),
        sa.Column("user_id", postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column("slug", sa.Text(), nullable=False),
        sa.Column("number_label", sa.Text(), nullable=False),
        sa.Column("title", sa.Text(), nullable=False),
        sa.Column("short_title", sa.Text(), nullable=False),
        sa.Column("theme_id", sa.Text(), server_default="sky", nullable=False),
        sa.Column(
            "display_order",
            sa.Integer(),
            server_default=sa.text("0"),
            nullable=False,
        ),
        sa.Column(
            "is_custom",
            sa.Boolean(),
            server_default=sa.text("false"),
            nullable=False,
        ),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint("id", name="pk_learning_tracks"),
        sa.ForeignKeyConstraint(
            ["user_id"],
            ["profiles.id"],
            name="fk_learning_tracks_user_id_profiles",
            ondelete="CASCADE",
        ),
        sa.CheckConstraint(
            "length(trim(title)) > 0", name="ck_learning_tracks_title_not_empty"
        ),
        sa.CheckConstraint(
            "display_order >= 0",
            name="ck_learning_tracks_display_order_non_negative",
        ),
        sa.CheckConstraint(
            "(is_custom = false AND user_id IS NULL) OR (is_custom = true AND user_id IS NOT NULL)",
            name="ck_learning_tracks_custom_requires_owner",
        ),
    )
    op.create_index(
        "uq_learning_tracks_shared_slug",
        "learning_tracks",
        ["slug"],
        unique=True,
        postgresql_where=sa.text("user_id IS NULL"),
    )
    op.create_index(
        "uq_learning_tracks_user_slug",
        "learning_tracks",
        ["user_id", "slug"],
        unique=True,
        postgresql_where=sa.text("user_id IS NOT NULL"),
    )
    op.create_index(
        "ix_learning_tracks_user_order",
        "learning_tracks",
        ["user_id", "display_order"],
    )

    op.create_table(
        "roadmap_topics",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            server_default=sa.text("gen_random_uuid()"),
            nullable=False,
        ),
        sa.Column("track_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("user_id", postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column("slug", sa.Text(), nullable=False),
        sa.Column("title", sa.Text(), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("tier", sa.Text(), server_default="core", nullable=False),
        sa.Column("level", sa.Text(), server_default="beginner", nullable=False),
        sa.Column(
            "estimated_hours",
            sa.Numeric(5, 1),
            server_default=sa.text("1.0"),
            nullable=False,
        ),
        sa.Column(
            "default_subtopics",
            postgresql.JSONB(astext_type=sa.Text()),
            server_default=sa.text("'[]'::jsonb"),
            nullable=False,
        ),
        sa.Column(
            "display_order",
            sa.Integer(),
            server_default=sa.text("0"),
            nullable=False,
        ),
        sa.Column(
            "is_custom",
            sa.Boolean(),
            server_default=sa.text("false"),
            nullable=False,
        ),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint("id", name="pk_roadmap_topics"),
        sa.ForeignKeyConstraint(
            ["track_id"],
            ["learning_tracks.id"],
            name="fk_roadmap_topics_track_id_learning_tracks",
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["user_id"],
            ["profiles.id"],
            name="fk_roadmap_topics_user_id_profiles",
            ondelete="CASCADE",
        ),
        sa.UniqueConstraint(
            "track_id", "slug", name="uq_roadmap_topics_track_slug"
        ),
        sa.CheckConstraint(
            "length(trim(title)) > 0", name="ck_roadmap_topics_title_not_empty"
        ),
        sa.CheckConstraint(
            "tier IN ('core','job-ready','advanced')",
            name="ck_roadmap_topics_tier_valid",
        ),
        sa.CheckConstraint(
            "level IN ('beginner','intermediate','advanced')",
            name="ck_roadmap_topics_level_valid",
        ),
        sa.CheckConstraint(
            "estimated_hours >= 0",
            name="ck_roadmap_topics_estimated_hours_non_negative",
        ),
        sa.CheckConstraint(
            "display_order >= 0",
            name="ck_roadmap_topics_display_order_non_negative",
        ),
        sa.CheckConstraint(
            "(is_custom = false AND user_id IS NULL) OR (is_custom = true AND user_id IS NOT NULL)",
            name="ck_roadmap_topics_custom_requires_owner",
        ),
    )
    op.create_index(
        "ix_roadmap_topics_track_order",
        "roadmap_topics",
        ["track_id", "display_order"],
    )

    op.create_table(
        "roadmap_topic_prerequisites",
        sa.Column("topic_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column(
            "prerequisite_topic_id", postgresql.UUID(as_uuid=True), nullable=False
        ),
        sa.PrimaryKeyConstraint(
            "topic_id",
            "prerequisite_topic_id",
            name="pk_roadmap_topic_prerequisites",
        ),
        sa.ForeignKeyConstraint(
            ["topic_id"],
            ["roadmap_topics.id"],
            name="fk_roadmap_topic_prerequisites_topic_id_roadmap_topics",
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["prerequisite_topic_id"],
            ["roadmap_topics.id"],
            name="fk_roadmap_topic_prerequisites_prereq_id_roadmap_topics",
            ondelete="CASCADE",
        ),
        sa.CheckConstraint(
            "topic_id <> prerequisite_topic_id",
            name="ck_roadmap_topic_prerequisites_no_self_prerequisite",
        ),
    )

    op.create_table(
        "user_roadmap_progress",
        sa.Column("user_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("topic_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column(
            "status", sa.Text(), server_default="not-started", nullable=False
        ),
        sa.Column(
            "completed_subtopics",
            postgresql.JSONB(astext_type=sa.Text()),
            server_default=sa.text("'[]'::jsonb"),
            nullable=False,
        ),
        sa.Column(
            "custom_subtopics",
            postgresql.JSONB(astext_type=sa.Text()),
            nullable=True,
        ),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column(
            "user_links",
            postgresql.JSONB(astext_type=sa.Text()),
            server_default=sa.text("'[]'::jsonb"),
            nullable=False,
        ),
        sa.Column("started_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("completed_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint(
            "user_id", "topic_id", name="pk_user_roadmap_progress"
        ),
        sa.ForeignKeyConstraint(
            ["user_id"],
            ["profiles.id"],
            name="fk_user_roadmap_progress_user_id_profiles",
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["topic_id"],
            ["roadmap_topics.id"],
            name="fk_user_roadmap_progress_topic_id_roadmap_topics",
            ondelete="CASCADE",
        ),
        sa.CheckConstraint(
            "status IN ('not-started','learning','practising','completed')",
            name="ck_user_roadmap_progress_status_valid",
        ),
        sa.CheckConstraint(
            "status <> 'completed' OR completed_at IS NOT NULL",
            name="ck_user_roadmap_progress_completed_requires_timestamp",
        ),
    )
    op.create_index(
        "ix_user_roadmap_progress_user_status",
        "user_roadmap_progress",
        ["user_id", "status"],
    )

    op.create_table(
        "study_sessions",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            server_default=sa.text("gen_random_uuid()"),
            nullable=False,
        ),
        sa.Column("user_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("linked_topic_id", postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column("mode", sa.Text(), server_default="quick", nullable=False),
        sa.Column(
            "target_seconds",
            sa.Integer(),
            server_default=sa.text("1500"),
            nullable=False,
        ),
        sa.Column("status", sa.Text(), server_default="active", nullable=False),
        sa.Column("started_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("paused_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("ended_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column(
            "paused_duration_seconds",
            sa.Integer(),
            server_default=sa.text("0"),
            nullable=False,
        ),
        sa.Column(
            "duration_seconds",
            sa.Integer(),
            server_default=sa.text("0"),
            nullable=False,
        ),
        sa.Column("log_date", sa.Date(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint("id", name="pk_study_sessions"),
        sa.ForeignKeyConstraint(
            ["user_id"],
            ["profiles.id"],
            name="fk_study_sessions_user_id_profiles",
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["linked_topic_id"],
            ["roadmap_topics.id"],
            name="fk_study_sessions_linked_topic_id_roadmap_topics",
            ondelete="SET NULL",
        ),
        sa.CheckConstraint(
            "mode IN ('deep','quick','reading','revision')",
            name="ck_study_sessions_mode_valid",
        ),
        sa.CheckConstraint(
            "status IN ('active','paused','completed','cancelled')",
            name="ck_study_sessions_status_valid",
        ),
        sa.CheckConstraint(
            "target_seconds BETWEEN 60 AND 10800",
            name="ck_study_sessions_target_seconds_range",
        ),
        sa.CheckConstraint(
            "paused_duration_seconds >= 0",
            name="ck_study_sessions_paused_duration_non_negative",
        ),
        sa.CheckConstraint(
            "duration_seconds >= 0",
            name="ck_study_sessions_duration_non_negative",
        ),
        sa.CheckConstraint(
            "(status = 'active' AND paused_at IS NULL AND ended_at IS NULL) OR "
            "(status = 'paused' AND paused_at IS NOT NULL AND ended_at IS NULL) OR "
            "(status IN ('completed','cancelled') AND ended_at IS NOT NULL AND paused_at IS NULL)",
            name="ck_study_sessions_state_timestamps_consistent",
        ),
        sa.CheckConstraint(
            "ended_at IS NULL OR ended_at >= started_at",
            name="ck_study_sessions_ended_after_start",
        ),
        sa.CheckConstraint(
            "paused_at IS NULL OR paused_at >= started_at",
            name="ck_study_sessions_paused_after_start",
        ),
        sa.CheckConstraint(
            "ended_at IS NULL OR duration_seconds <= EXTRACT(EPOCH FROM (ended_at - started_at))::int + 1",
            name="ck_study_sessions_duration_within_wall_clock",
        ),
    )
    op.create_index(
        "uq_study_sessions_one_live_per_user",
        "study_sessions",
        ["user_id"],
        unique=True,
        postgresql_where=sa.text("status IN ('active','paused')"),
    )
    op.create_index(
        "ix_study_sessions_user_log_date_completed",
        "study_sessions",
        ["user_id", sa.text("log_date DESC")],
        postgresql_where=sa.text("status = 'completed'"),
    )

    # ── 6. Internships ───────────────────────────────────────
    op.create_table(
        "internship_applications",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            server_default=sa.text("gen_random_uuid()"),
            nullable=False,
        ),
        sa.Column("user_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("company_name", sa.Text(), nullable=False),
        sa.Column("role", sa.Text(), nullable=False),
        sa.Column(
            "status", sa.Text(), server_default="interested", nullable=False
        ),
        sa.Column("application_date", sa.Date(), nullable=True),
        sa.Column("deadline", sa.Date(), nullable=True),
        sa.Column("location", sa.Text(), nullable=True),
        sa.Column(
            "work_mode", sa.Text(), server_default="Remote", nullable=False
        ),
        sa.Column("duration", sa.Text(), nullable=True),
        sa.Column("stipend", sa.Text(), nullable=True),
        sa.Column("application_url", sa.Text(), nullable=True),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column(
            "required_skills",
            postgresql.JSONB(astext_type=sa.Text()),
            server_default=sa.text("'[]'::jsonb"),
            nullable=False,
        ),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column("follow_up_date", sa.Date(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint("id", name="pk_internship_applications"),
        sa.ForeignKeyConstraint(
            ["user_id"],
            ["profiles.id"],
            name="fk_internship_applications_user_id_profiles",
            ondelete="CASCADE",
        ),
        sa.CheckConstraint(
            "length(trim(company_name)) > 0",
            name="ck_internship_applications_company_not_empty",
        ),
        sa.CheckConstraint(
            "length(trim(role)) > 0",
            name="ck_internship_applications_role_not_empty",
        ),
        sa.CheckConstraint(
            "status IN ('interested','preparing','applied','oa','interview','offer','rejected','withdrawn')",
            name="ck_internship_applications_status_valid",
        ),
        sa.CheckConstraint(
            "work_mode IN ('Remote','Hybrid','On-site')",
            name="ck_internship_applications_work_mode_valid",
        ),
        sa.CheckConstraint(
            "application_url IS NULL OR application_url ~* '^https?://'",
            name="ck_internship_applications_application_url_http",
        ),
    )
    op.create_index(
        "ix_internship_apps_user_status",
        "internship_applications",
        ["user_id", "status"],
    )
    op.create_index(
        "ix_internship_apps_user_deadline",
        "internship_applications",
        ["user_id", "deadline"],
    )
    op.create_index(
        "ix_internship_apps_user_follow_up",
        "internship_applications",
        ["user_id", "follow_up_date"],
    )

    op.create_table(
        "interview_rounds",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            server_default=sa.text("gen_random_uuid()"),
            nullable=False,
        ),
        sa.Column(
            "application_id", postgresql.UUID(as_uuid=True), nullable=False
        ),
        sa.Column("round_number", sa.Integer(), nullable=False),
        sa.Column("title", sa.Text(), nullable=True),
        sa.Column("scheduled_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("result", sa.Text(), nullable=True),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint("id", name="pk_interview_rounds"),
        sa.ForeignKeyConstraint(
            ["application_id"],
            ["internship_applications.id"],
            name="fk_interview_rounds_application_id_internship_applications",
            ondelete="CASCADE",
        ),
        sa.UniqueConstraint(
            "application_id", "round_number", name="uq_interview_rounds_app_round"
        ),
        sa.CheckConstraint(
            "round_number > 0", name="ck_interview_rounds_round_number_positive"
        ),
        sa.CheckConstraint(
            "result IS NULL OR result IN ('pending','passed','failed','rescheduled')",
            name="ck_interview_rounds_result_valid",
        ),
    )
    op.create_index(
        "ix_interview_rounds_app_scheduled",
        "interview_rounds",
        ["application_id", "scheduled_at"],
    )

    op.create_table(
        "prep_checklist_items",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            server_default=sa.text("gen_random_uuid()"),
            nullable=False,
        ),
        sa.Column("user_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("category", sa.Text(), nullable=False),
        sa.Column("label", sa.Text(), nullable=False),
        sa.Column("subtitle", sa.Text(), nullable=True),
        sa.Column(
            "done", sa.Boolean(), server_default=sa.text("false"), nullable=False
        ),
        sa.Column(
            "is_custom",
            sa.Boolean(),
            server_default=sa.text("false"),
            nullable=False,
        ),
        sa.Column(
            "display_order",
            sa.Integer(),
            server_default=sa.text("0"),
            nullable=False,
        ),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint("id", name="pk_prep_checklist_items"),
        sa.ForeignKeyConstraint(
            ["user_id"],
            ["profiles.id"],
            name="fk_prep_checklist_items_user_id_profiles",
            ondelete="CASCADE",
        ),
        sa.CheckConstraint(
            "category IN ('resume','coding','technical','professional','apply_network','interview_offer')",
            name="ck_prep_checklist_items_category_valid",
        ),
        sa.CheckConstraint(
            "length(trim(label)) > 0",
            name="ck_prep_checklist_items_label_not_empty",
        ),
        sa.CheckConstraint(
            "display_order >= 0",
            name="ck_prep_checklist_items_display_order_non_negative",
        ),
    )
    op.create_index(
        "ix_prep_checklist_user_cat_order",
        "prep_checklist_items",
        ["user_id", "category", "display_order"],
    )

    op.create_table(
        "weekly_career_goals",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            server_default=sa.text("gen_random_uuid()"),
            nullable=False,
        ),
        sa.Column("user_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("title", sa.Text(), nullable=False),
        sa.Column(
            "current_value",
            sa.Integer(),
            server_default=sa.text("0"),
            nullable=False,
        ),
        sa.Column(
            "target_value",
            sa.Integer(),
            server_default=sa.text("1"),
            nullable=False,
        ),
        sa.Column("unit", sa.Text(), server_default="items", nullable=False),
        sa.Column("week_start_date", sa.Date(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint("id", name="pk_weekly_career_goals"),
        sa.ForeignKeyConstraint(
            ["user_id"],
            ["profiles.id"],
            name="fk_weekly_career_goals_user_id_profiles",
            ondelete="CASCADE",
        ),
        sa.CheckConstraint(
            "length(trim(title)) > 0",
            name="ck_weekly_career_goals_title_not_empty",
        ),
        sa.CheckConstraint(
            "current_value >= 0",
            name="ck_weekly_career_goals_current_non_negative",
        ),
        sa.CheckConstraint(
            "target_value > 0", name="ck_weekly_career_goals_target_positive"
        ),
    )
    op.create_index(
        "ix_weekly_career_goals_user_week",
        "weekly_career_goals",
        ["user_id", "week_start_date"],
    )

    # ── 7. Vision Board ──────────────────────────────────────
    op.create_table(
        "vision_categories",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            server_default=sa.text("gen_random_uuid()"),
            nullable=False,
        ),
        sa.Column("user_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("slug", sa.Text(), nullable=False),
        sa.Column("label", sa.Text(), nullable=False),
        sa.Column("color", sa.Text(), nullable=False),
        sa.Column(
            "is_custom",
            sa.Boolean(),
            server_default=sa.text("false"),
            nullable=False,
        ),
        sa.Column(
            "display_order",
            sa.Integer(),
            server_default=sa.text("0"),
            nullable=False,
        ),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint("id", name="pk_vision_categories"),
        sa.ForeignKeyConstraint(
            ["user_id"],
            ["profiles.id"],
            name="fk_vision_categories_user_id_profiles",
            ondelete="CASCADE",
        ),
        sa.UniqueConstraint(
            "id", "user_id", name="uq_vision_categories_id_user_id"
        ),
        sa.UniqueConstraint(
            "user_id", "slug", name="uq_vision_categories_user_slug"
        ),
        sa.CheckConstraint(
            "length(trim(label)) > 0", name="ck_vision_categories_label_not_empty"
        ),
        sa.CheckConstraint(
            "display_order >= 0",
            name="ck_vision_categories_display_order_non_negative",
        ),
    )

    op.create_table(
        "vision_items",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            server_default=sa.text("gen_random_uuid()"),
            nullable=False,
        ),
        sa.Column("user_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("category_id", postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column("title", sa.Text(), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("storage_path", sa.Text(), nullable=True),
        sa.Column("target_date", sa.Date(), nullable=True),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column(
            "favorite",
            sa.Boolean(),
            server_default=sa.text("false"),
            nullable=False,
        ),
        sa.Column(
            "layout", sa.Text(), server_default="standard", nullable=False
        ),
        sa.Column("tint", sa.Text(), server_default="cream", nullable=False),
        sa.Column("sticker", sa.Text(), server_default="none", nullable=False),
        sa.Column(
            "track_progress",
            sa.Boolean(),
            server_default=sa.text("false"),
            nullable=False,
        ),
        sa.Column(
            "progress_pct",
            sa.SmallInteger(),
            server_default=sa.text("0"),
            nullable=False,
        ),
        sa.Column(
            "x_pos", sa.Integer(), server_default=sa.text("0"), nullable=False
        ),
        sa.Column(
            "y_pos", sa.Integer(), server_default=sa.text("0"), nullable=False
        ),
        sa.Column(
            "width", sa.Integer(), server_default=sa.text("260"), nullable=False
        ),
        sa.Column(
            "height", sa.Integer(), server_default=sa.text("260"), nullable=False
        ),
        sa.Column(
            "z_index", sa.Integer(), server_default=sa.text("0"), nullable=False
        ),
        sa.Column(
            "rotation",
            sa.Numeric(4, 2),
            server_default=sa.text("0"),
            nullable=False,
        ),
        sa.Column(
            "order_index",
            sa.Integer(),
            server_default=sa.text("0"),
            nullable=False,
        ),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint("id", name="pk_vision_items"),
        sa.ForeignKeyConstraint(
            ["user_id"],
            ["profiles.id"],
            name="fk_vision_items_user_id_profiles",
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["category_id", "user_id"],
            ["vision_categories.id", "vision_categories.user_id"],
            name="fk_vision_items_category_owner",
            ondelete="SET NULL",
        ),
        sa.CheckConstraint(
            "length(trim(title)) > 0", name="ck_vision_items_title_not_empty"
        ),
        sa.CheckConstraint(
            "layout IN ('standard','tall','wide','quote')",
            name="ck_vision_items_layout_valid",
        ),
        sa.CheckConstraint(
            "tint IN ('cream','pink','sage','butter','sky','lavender')",
            name="ck_vision_items_tint_valid",
        ),
        sa.CheckConstraint(
            "sticker IN ('none','star','flower','heart','sparkle','moon')",
            name="ck_vision_items_sticker_valid",
        ),
        sa.CheckConstraint(
            "progress_pct BETWEEN 0 AND 100",
            name="ck_vision_items_progress_pct_range",
        ),
        sa.CheckConstraint(
            "width > 0 AND height > 0", name="ck_vision_items_dimensions_positive"
        ),
        sa.CheckConstraint(
            "rotation BETWEEN -45 AND 45", name="ck_vision_items_rotation_range"
        ),
        sa.CheckConstraint(
            "order_index >= 0", name="ck_vision_items_order_index_non_negative"
        ),
    )
    op.create_index(
        "ix_vision_items_user_order", "vision_items", ["user_id", "order_index"]
    )
    op.create_index(
        "ix_vision_items_user_favorites",
        "vision_items",
        ["user_id", "order_index"],
        postgresql_where=sa.text("favorite = true"),
    )

    # ── 8. Mochi Virtual Pet ─────────────────────────────────
    op.create_table(
        "mochi_item_catalogue",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            server_default=sa.text("gen_random_uuid()"),
            nullable=False,
        ),
        sa.Column("slug", sa.Text(), nullable=False),
        sa.Column("name", sa.Text(), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("category", sa.Text(), nullable=False),
        sa.Column(
            "coin_cost",
            sa.Integer(),
            server_default=sa.text("0"),
            nullable=False,
        ),
        sa.Column("icon_path", sa.Text(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint("id", name="pk_mochi_item_catalogue"),
        sa.UniqueConstraint("slug", name="uq_mochi_item_catalogue_slug"),
        sa.CheckConstraint(
            "length(trim(name)) > 0", name="ck_mochi_item_catalogue_name_not_empty"
        ),
        sa.CheckConstraint(
            "category IN ('accessory','outfit','decor')",
            name="ck_mochi_item_catalogue_category_valid",
        ),
        sa.CheckConstraint(
            "coin_cost >= 0",
            name="ck_mochi_item_catalogue_coin_cost_non_negative",
        ),
    )

    op.create_table(
        "user_inventory",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            server_default=sa.text("gen_random_uuid()"),
            nullable=False,
        ),
        sa.Column("user_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("item_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column(
            "quantity",
            sa.Integer(),
            server_default=sa.text("1"),
            nullable=False,
        ),
        sa.Column(
            "is_equipped",
            sa.Boolean(),
            server_default=sa.text("false"),
            nullable=False,
        ),
        sa.Column(
            "acquired_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint("id", name="pk_user_inventory"),
        sa.ForeignKeyConstraint(
            ["user_id"],
            ["profiles.id"],
            name="fk_user_inventory_user_id_profiles",
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["item_id"],
            ["mochi_item_catalogue.id"],
            name="fk_user_inventory_item_id_mochi_item_catalogue",
            ondelete="RESTRICT",
        ),
        sa.UniqueConstraint(
            "user_id", "item_id", name="uq_user_inventory_user_item"
        ),
        sa.CheckConstraint(
            "quantity >= 1", name="ck_user_inventory_quantity_positive"
        ),
    )
    op.create_index(
        "ix_user_inventory_user_equipped",
        "user_inventory",
        ["user_id"],
        postgresql_where=sa.text("is_equipped = true"),
    )

    op.create_table(
        "mochi_stats",
        sa.Column("user_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column(
            "happiness",
            sa.SmallInteger(),
            server_default=sa.text("60"),
            nullable=False,
        ),
        sa.Column(
            "affection",
            sa.Integer(),
            server_default=sa.text("0"),
            nullable=False,
        ),
        sa.Column(
            "pet_count",
            sa.Integer(),
            server_default=sa.text("0"),
            nullable=False,
        ),
        sa.Column(
            "bonus_coins",
            sa.Integer(),
            server_default=sa.text("0"),
            nullable=False,
        ),
        sa.Column(
            "spent_coins",
            sa.Integer(),
            server_default=sa.text("0"),
            nullable=False,
        ),
        sa.Column(
            "room_positions",
            postgresql.JSONB(astext_type=sa.Text()),
            server_default=sa.text("'{}'::jsonb"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint("user_id", name="pk_mochi_stats"),
        sa.ForeignKeyConstraint(
            ["user_id"],
            ["profiles.id"],
            name="fk_mochi_stats_user_id_profiles",
            ondelete="CASCADE",
        ),
        sa.CheckConstraint(
            "happiness BETWEEN 0 AND 100", name="ck_mochi_stats_happiness_range"
        ),
        sa.CheckConstraint(
            "affection >= 0", name="ck_mochi_stats_affection_non_negative"
        ),
        sa.CheckConstraint(
            "pet_count >= 0", name="ck_mochi_stats_pet_count_non_negative"
        ),
        sa.CheckConstraint(
            "bonus_coins >= 0", name="ck_mochi_stats_bonus_coins_non_negative"
        ),
        sa.CheckConstraint(
            "spent_coins >= 0", name="ck_mochi_stats_spent_coins_non_negative"
        ),
    )

    # ── 9. Shared updated_at trigger function ────────────────
    op.execute(
        """
        CREATE OR REPLACE FUNCTION public.set_updated_at()
        RETURNS trigger
        LANGUAGE plpgsql
        AS $$
        BEGIN
            NEW.updated_at = now();
            RETURN NEW;
        END;
        $$;
        """
    )
    for tbl in MUTABLE_TABLES:
        op.execute(
            f"""
            CREATE TRIGGER trg_{tbl}_set_updated_at
            BEFORE UPDATE ON public.{tbl}
            FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
            """
        )

    # ── 10. Explicit least-privilege GRANTs (guarded for Supabase roles) ──
    op.execute(
        """
        DO $$
        BEGIN
            IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
                REVOKE ALL ON TABLE
                    public.profiles, public.habits, public.habit_completions,
                    public.reminders, public.reminder_completions,
                    public.hydration_goals, public.water_entries,
                    public.learning_tracks, public.roadmap_topics,
                    public.roadmap_topic_prerequisites, public.user_roadmap_progress,
                    public.study_sessions, public.internship_applications,
                    public.interview_rounds, public.prep_checklist_items,
                    public.weekly_career_goals, public.vision_categories,
                    public.vision_items, public.mochi_item_catalogue,
                    public.user_inventory, public.mochi_stats
                FROM PUBLIC, anon;
            END IF;

            IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
                -- Pure shared catalogue: SELECT ONLY (never writable by users)
                REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE public.mochi_item_catalogue FROM PUBLIC, authenticated;
                GRANT SELECT ON TABLE public.mochi_item_catalogue TO authenticated;

                -- User & hybrid tables: privileges granted, row access strictly enforced by RLS
                GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
                    public.profiles, public.habits, public.habit_completions,
                    public.reminders, public.reminder_completions,
                    public.hydration_goals, public.water_entries,
                    public.learning_tracks, public.roadmap_topics,
                    public.roadmap_topic_prerequisites, public.user_roadmap_progress,
                    public.study_sessions, public.internship_applications,
                    public.interview_rounds, public.prep_checklist_items,
                    public.weekly_career_goals, public.vision_categories,
                    public.vision_items, public.user_inventory, public.mochi_stats
                TO authenticated;
            END IF;
        END $$;
        """
    )

    # ── 11. Enable RLS + Policies on ALL 21 tables ───────────
    for tbl in ALL_TABLES:
        op.execute(f"ALTER TABLE public.{tbl} ENABLE ROW LEVEL SECURITY;")

    # profiles (keyed by id, not user_id)
    op.execute(
        """
        CREATE POLICY profiles_select_own ON public.profiles
            FOR SELECT TO authenticated USING (auth.uid() = id);
        CREATE POLICY profiles_insert_own ON public.profiles
            FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);
        CREATE POLICY profiles_update_own ON public.profiles
            FOR UPDATE TO authenticated
            USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
        """
    )

    # Standard direct user-owned tables
    for tbl in DIRECT_USER_OWNED_TABLES:
        op.execute(
            f"""
            CREATE POLICY {tbl}_own_all ON public.{tbl}
                FOR ALL TO authenticated
                USING (auth.uid() = user_id)
                WITH CHECK (auth.uid() = user_id);
            """
        )

    # mochi_item_catalogue: read-only reference table (writes denied by both GRANT and RLS)
    op.execute(
        """
        CREATE POLICY mochi_item_catalogue_read_all ON public.mochi_item_catalogue
            FOR SELECT TO authenticated USING (true);
        """
    )

    # interview_rounds: no user_id column — enforce ownership via parent application
    op.execute(
        """
        CREATE POLICY interview_rounds_parent_owner_all ON public.interview_rounds
            FOR ALL TO authenticated
            USING (
                EXISTS (
                    SELECT 1 FROM public.internship_applications a
                    WHERE a.id = application_id AND a.user_id = auth.uid()
                )
            )
            WITH CHECK (
                EXISTS (
                    SELECT 1 FROM public.internship_applications a
                    WHERE a.id = application_id AND a.user_id = auth.uid()
                )
            );
        """
    )

    # learning_tracks (hybrid: NULL = shared read-only, non-NULL = user custom)
    op.execute(
        """
        CREATE POLICY learning_tracks_read_visible ON public.learning_tracks
            FOR SELECT TO authenticated
            USING (user_id IS NULL OR auth.uid() = user_id);
        CREATE POLICY learning_tracks_insert_custom ON public.learning_tracks
            FOR INSERT TO authenticated
            WITH CHECK (user_id = auth.uid() AND is_custom = true);
        CREATE POLICY learning_tracks_update_custom ON public.learning_tracks
            FOR UPDATE TO authenticated
            USING (user_id = auth.uid() AND is_custom = true)
            WITH CHECK (user_id = auth.uid() AND is_custom = true);
        CREATE POLICY learning_tracks_delete_custom ON public.learning_tracks
            FOR DELETE TO authenticated
            USING (user_id = auth.uid() AND is_custom = true);
        """
    )

    # roadmap_topics (hybrid: must belong to a visible track when inserted)
    op.execute(
        """
        CREATE POLICY roadmap_topics_read_visible ON public.roadmap_topics
            FOR SELECT TO authenticated
            USING (user_id IS NULL OR auth.uid() = user_id);
        CREATE POLICY roadmap_topics_insert_custom ON public.roadmap_topics
            FOR INSERT TO authenticated
            WITH CHECK (
                user_id = auth.uid()
                AND is_custom = true
                AND EXISTS (
                    SELECT 1 FROM public.learning_tracks tr
                    WHERE tr.id = track_id
                      AND (tr.user_id IS NULL OR tr.user_id = auth.uid())
                )
            );
        CREATE POLICY roadmap_topics_update_custom ON public.roadmap_topics
            FOR UPDATE TO authenticated
            USING (user_id = auth.uid() AND is_custom = true)
            WITH CHECK (user_id = auth.uid() AND is_custom = true);
        CREATE POLICY roadmap_topics_delete_custom ON public.roadmap_topics
            FOR DELETE TO authenticated
            USING (user_id = auth.uid() AND is_custom = true);
        """
    )

    # roadmap_topic_prerequisites (no user_id — guarded via parent topic ownership)
    op.execute(
        """
        CREATE POLICY roadmap_topic_prereqs_read_visible ON public.roadmap_topic_prerequisites
            FOR SELECT TO authenticated
            USING (
                EXISTS (
                    SELECT 1 FROM public.roadmap_topics t
                    WHERE t.id = topic_id AND (t.user_id IS NULL OR t.user_id = auth.uid())
                )
                AND EXISTS (
                    SELECT 1 FROM public.roadmap_topics p
                    WHERE p.id = prerequisite_topic_id AND (p.user_id IS NULL OR p.user_id = auth.uid())
                )
            );
        CREATE POLICY roadmap_topic_prereqs_insert_custom ON public.roadmap_topic_prerequisites
            FOR INSERT TO authenticated
            WITH CHECK (
                EXISTS (
                    SELECT 1 FROM public.roadmap_topics t
                    WHERE t.id = topic_id AND t.user_id = auth.uid() AND t.is_custom = true
                )
                AND EXISTS (
                    SELECT 1 FROM public.roadmap_topics p
                    WHERE p.id = prerequisite_topic_id AND (p.user_id IS NULL OR p.user_id = auth.uid())
                )
            );
        CREATE POLICY roadmap_topic_prereqs_delete_custom ON public.roadmap_topic_prerequisites
            FOR DELETE TO authenticated
            USING (
                EXISTS (
                    SELECT 1 FROM public.roadmap_topics t
                    WHERE t.id = topic_id AND t.user_id = auth.uid() AND t.is_custom = true
                )
            );
        """
    )

    # user_roadmap_progress (cannot reference another user's private roadmap topic!)
    op.execute(
        """
        CREATE POLICY user_roadmap_progress_select_own ON public.user_roadmap_progress
            FOR SELECT TO authenticated USING (auth.uid() = user_id);
        CREATE POLICY user_roadmap_progress_insert_own ON public.user_roadmap_progress
            FOR INSERT TO authenticated
            WITH CHECK (
                auth.uid() = user_id
                AND EXISTS (
                    SELECT 1 FROM public.roadmap_topics t
                    WHERE t.id = topic_id AND (t.user_id IS NULL OR t.user_id = auth.uid())
                )
            );
        CREATE POLICY user_roadmap_progress_update_own ON public.user_roadmap_progress
            FOR UPDATE TO authenticated
            USING (auth.uid() = user_id)
            WITH CHECK (
                auth.uid() = user_id
                AND EXISTS (
                    SELECT 1 FROM public.roadmap_topics t
                    WHERE t.id = topic_id AND (t.user_id IS NULL OR t.user_id = auth.uid())
                )
            );
        CREATE POLICY user_roadmap_progress_delete_own ON public.user_roadmap_progress
            FOR DELETE TO authenticated USING (auth.uid() = user_id);
        """
    )

    # study_sessions (linked_topic_id must be NULL or visible to user)
    op.execute(
        """
        CREATE POLICY study_sessions_select_own ON public.study_sessions
            FOR SELECT TO authenticated USING (auth.uid() = user_id);
        CREATE POLICY study_sessions_insert_own ON public.study_sessions
            FOR INSERT TO authenticated
            WITH CHECK (
                auth.uid() = user_id
                AND (
                    linked_topic_id IS NULL
                    OR EXISTS (
                        SELECT 1 FROM public.roadmap_topics t
                        WHERE t.id = linked_topic_id
                          AND (t.user_id IS NULL OR t.user_id = auth.uid())
                    )
                )
            );
        CREATE POLICY study_sessions_update_own ON public.study_sessions
            FOR UPDATE TO authenticated
            USING (auth.uid() = user_id)
            WITH CHECK (
                auth.uid() = user_id
                AND (
                    linked_topic_id IS NULL
                    OR EXISTS (
                        SELECT 1 FROM public.roadmap_topics t
                        WHERE t.id = linked_topic_id
                          AND (t.user_id IS NULL OR t.user_id = auth.uid())
                    )
                )
            );
        CREATE POLICY study_sessions_delete_own ON public.study_sessions
            FOR DELETE TO authenticated USING (auth.uid() = user_id);
        """
    )


def downgrade() -> None:
    # Drop tables in reverse dependency order (policies and triggers cascade automatically).
    for tbl in (
        "mochi_stats",
        "user_inventory",
        "mochi_item_catalogue",
        "vision_items",
        "vision_categories",
        "weekly_career_goals",
        "prep_checklist_items",
        "interview_rounds",
        "internship_applications",
        "study_sessions",
        "user_roadmap_progress",
        "roadmap_topic_prerequisites",
        "roadmap_topics",
        "learning_tracks",
        "water_entries",
        "hydration_goals",
        "reminder_completions",
        "reminders",
        "habit_completions",
        "habits",
        "profiles",
    ):
        op.drop_table(tbl)

    op.execute("DROP FUNCTION IF EXISTS public.set_updated_at();")
