# File: backend_ai/app/api/quiz.py

from fastapi import APIRouter, Depends, HTTPException, status
import logging

# --- Import Dependency Injection ---
from app.core.deps import get_current_user, get_ai_service

# --- Import Model Data (Pydantic) ---
# Pastikan file app/models/quiz.py sudah ada (yang ada lesson_id nya)
from app.models.quiz import QuizGenerationRequest, QuizGenerationResponse
from app.models.user import UserPublic

# --- Import Service ---
from app.services.ai_service import AIService

# Inisialisasi Router
router = APIRouter()
logger = logging.getLogger(__name__)

@router.post(
    "/generate_quiz", 
    response_model=QuizGenerationResponse,
    summary="Generate Kuis Otomatis (AI Lokal RTX 3050)",
    description="Endpoint ini akan memicu AI Lokal untuk membuat kuis berdasarkan materi kursus."
)
async def generate_quiz_endpoint(
    request: QuizGenerationRequest,
    current_user: UserPublic = Depends(get_current_user),
    ai_service: AIService = Depends(get_ai_service)
):
    """
    Controller untuk membuat kuis.
    Tugasnya hanya menerima request, validasi user, dan meneruskan ke AIService.
    """
    
    # 1. Validasi Otoritas (Hanya Instruktur)
    # (Sebenarnya di service sudah ada, tapi double check di sini bagus)
    if current_user.role != 'instructor':
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Hanya instruktur yang diizinkan membuat kuis AI."
        )

    try:
        logger.info(f"User {current_user.user_id} meminta generate kuis untuk Lesson: {request.lesson_id}")
        
        # 2. Panggil Logic Utama di AI Service
        # Jangan lupa 'await' karena fungsi di service adalah async
        result = await ai_service.generate_quiz(request=request, user=current_user)
        
        return result

    except HTTPException as he:
        raise he # Lempar error HTTP yang sudah spesifik dari service
    except Exception as e:
        logger.error(f"Unhandled Error di Quiz Endpoint: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Terjadi kesalahan internal server: {str(e)}"
        )