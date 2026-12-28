"""Aggregated v1 API router for Ananya's Room."""

from fastapi import APIRouter

from app.api.v1.habits import router as habits_router
from app.api.v1.internship import router as internship_router
from app.api.v1.mochi import router as mochi_router
from app.api.v1.news import router as news_router
from app.api.v1.profile import router as profile_router
from app.api.v1.reminders import router as reminders_router
from app.api.v1.roadmap import router as roadmap_router
from app.api.v1.study import router as study_router
from app.api.v1.vision import router as vision_router
from app.api.v1.water import router as water_router

api_v1_router = APIRouter(prefix="/v1")
api_v1_router.include_router(profile_router)
api_v1_router.include_router(habits_router)
api_v1_router.include_router(reminders_router)
api_v1_router.include_router(water_router)
api_v1_router.include_router(study_router)
api_v1_router.include_router(roadmap_router)
api_v1_router.include_router(internship_router)
api_v1_router.include_router(vision_router)
api_v1_router.include_router(mochi_router)
api_v1_router.include_router(news_router)
