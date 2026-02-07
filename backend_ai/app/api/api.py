# File: backend_ai/app/api/api.py
# FINAL Version - Router Registry for Cyber E-Learning API v1

from fastapi import APIRouter

# --- Import semua sub-router ---
from app.api import auth
from app.api import rag
from app.api import users
from app.api import assessment
from app.api import courses
from app.api import quiz
from app.api import dashboard
from app.api import monitor # <-- [BARU] Import Router Monitoring

# Router utama
api_router = APIRouter()

# =====================================================
# Router Registrations
# =====================================================

api_router.include_router(auth.router, prefix="/auth", tags=["Authentication"])
api_router.include_router(rag.router, prefix="/ai", tags=["AI / RAG"])
api_router.include_router(users.router, prefix="/users", tags=["Users"])
api_router.include_router(assessment.assessment_router, prefix="/assessment", tags=["Assessment"])
api_router.include_router(courses.course_router, prefix="/courses", tags=["Courses"])
api_router.include_router(quiz.router, prefix="/ai", tags=["AI / RAG"])

# --- [TAMBAHAN BARU] ROUTER MONITORING AI ---
# Mengintegrasikan router monitor di bawah prefix /ai/monitor
api_router.include_router(monitor.monitor_router, prefix="/ai", tags=["AI / Monitor"]) 

# Dashboard Statistics (Instructor Only)
api_router.include_router(dashboard.router, prefix="/dashboard", tags=["Dashboard"]) 

# =====================================================
# Root Endpoint
# =====================================================
@api_router.get("/", tags=["API Root"])
def read_api_root():
    """
    Root endpoint to verify API v1 is running.
    """
    return {"message": "Selamat Datang di Cyber E-Learning API v1 🚀"}