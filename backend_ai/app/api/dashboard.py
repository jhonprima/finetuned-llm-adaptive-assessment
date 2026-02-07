# File: backend_ai/app/api/dashboard.py
# Endpoint untuk Dashboard Statistics (Dosen/Admin)

from fastapi import APIRouter, Depends, HTTPException, status
from google.cloud.firestore_v1.client import Client
from typing import Tuple
from google.cloud.storage.bucket import Bucket
from firebase_admin import auth as firebase_auth_admin

from app.core.deps import get_current_user, get_firebase_deps
from app.models.user import UserPublic
from app.services.dashboard_service import DashboardService
from app.schemas.dashboard import DashboardStatsResponse

router = APIRouter()


# Dependency Injector untuk DashboardService
def get_dashboard_service(
    firebase_deps: Tuple[Client, firebase_auth_admin, Bucket] = Depends(get_firebase_deps)
) -> DashboardService:
    """Dependency injector untuk DashboardService"""
    db_client, _, _ = firebase_deps
    
    if not db_client:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Koneksi Firebase gagal."
        )
    
    return DashboardService(db=db_client)


@router.get(
    "/stats",
    response_model=DashboardStatsResponse,
    summary="Mengambil statistik dashboard (Hanya Dosen/Admin)"
)
async def get_dashboard_stats(
    current_user: UserPublic = Depends(get_current_user),
    service: DashboardService = Depends(get_dashboard_service)
) -> DashboardStatsResponse:
    """
    Endpoint untuk mengambil statistik dashboard:
    - Total kursus
    - Total mahasiswa
    - Recent logins (5 terakhir)
    - Daily login counts (7 hari terakhir)
    
    **Hanya dapat diakses oleh Dosen/Admin.**
    """
    
    # Validasi: Hanya Dosen yang bisa akses
    if current_user.role != "instructor":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied. Only instructors can view dashboard stats."
        )
    
    # Panggil service untuk mendapatkan data
    return service.get_dashboard_stats()