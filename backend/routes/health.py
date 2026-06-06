"""
Health check routes.
"""

from fastapi import APIRouter
from config import settings

router = APIRouter(tags=["Health"])


@router.get("/health")
async def health_check():
    """Basic health check."""
    return {
        "status": "healthy",
        "app": settings.APP_NAME,
        "version": settings.APP_VERSION,
    }


@router.get("/ready")
async def readiness_check():
    """Readiness check - verifies DB connectivity."""
    try:
        from database import AsyncSessionLocal
        async with AsyncSessionLocal() as session:
            await session.execute("SELECT 1" if False else __import__("sqlalchemy").text("SELECT 1"))
        return {"status": "ready"}
    except Exception as e:
        return {"status": "not_ready", "error": str(e)}
