"""
Route aggregation - mounts all route modules under the API prefix.
"""

from fastapi import APIRouter
from routes.auth import router as auth_router
from routes.employees import router as employees_router
from routes.departments import router as departments_router, desig_router
from routes.attendance import router as attendance_router
from routes.leaves import router as leaves_router
from routes.helpdesk import router as helpdesk_router
from routes.dashboard import router as dashboard_router
from routes.health import router as health_router

api_router = APIRouter(prefix="/api/v1")

api_router.include_router(auth_router)
api_router.include_router(employees_router)
api_router.include_router(departments_router)
api_router.include_router(desig_router)
api_router.include_router(attendance_router)
api_router.include_router(leaves_router)
api_router.include_router(helpdesk_router)
api_router.include_router(dashboard_router)
api_router.include_router(health_router)
