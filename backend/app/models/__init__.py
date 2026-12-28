"""Central SQLAlchemy model registry (imported by Alembic env.py)."""

from app.core.database import Base
from app.models.internship import (
    InternshipApplication,
    InterviewRound,
    PrepChecklistItem,
    WeeklyCareerGoal,
)
from app.models.mochi import MochiItemCatalogue, MochiStats, UserInventory
from app.models.profile import Profile
from app.models.routines import Habit, HabitCompletion, Reminder, ReminderCompletion
from app.models.study import (
    LearningTrack,
    RoadmapTopic,
    RoadmapTopicPrerequisite,
    StudySession,
    UserRoadmapProgress,
)
from app.models.vision import VisionCategory, VisionItem
from app.models.water import HydrationGoal, WaterEntry

__all__ = [
    "Base",
    # 1. Identity
    "Profile",
    # 2. Routines & Reminders
    "Habit",
    "HabitCompletion",
    "Reminder",
    "ReminderCompletion",
    # 3. Water
    "HydrationGoal",
    "WaterEntry",
    # 4. Study & Learning Roadmap
    "LearningTrack",
    "RoadmapTopic",
    "RoadmapTopicPrerequisite",
    "UserRoadmapProgress",
    "StudySession",
    # 5. Internships
    "InternshipApplication",
    "InterviewRound",
    "PrepChecklistItem",
    "WeeklyCareerGoal",
    # 6. Vision Board
    "VisionCategory",
    "VisionItem",
    # 7. Mochi
    "MochiItemCatalogue",
    "UserInventory",
    "MochiStats",
]
