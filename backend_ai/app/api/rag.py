# File: backend_ai/app/api/rag.py

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
import logging

# --- Import Model Data ---
from app.models.ai import AIGenerateRequest, AIGenerateResponse

# --- Import Dependency Injection ---
from app.core.deps import get_ai_service 

# --- Import Service ---
from app.services.ai_service import AIService

router = APIRouter()

# ==========================================
# 1. MODEL DATA KHUSUS GRADING
# ==========================================
class EssayRequest(BaseModel):
    question: str
    student_answer: str
    key_answer: str

# ==========================================
# 2. ENDPOINT CHATBOT (RAG)
# ==========================================
@router.post(
    "/ask_rag", 
    response_model=AIGenerateResponse,
    summary="Tanya Jawab dengan AI (RAG Lokal)"
)
async def ask_rag_endpoint(
    request: AIGenerateRequest,
    
    # Auth dimatikan sementara untuk testing TSR
    # current_user: UserPublic = Depends(get_current_user),

    service: AIService = Depends(get_ai_service)
):
    """
    Endpoint untuk Chatbot RAG.
    """
    try:
        user_id_dummy = "tester-123"
        logging.info(f"🚀 Request RAG dari {user_id_dummy}: {request.prompt[:20]}...")

        response = await service.generate_answer(request, user_id=user_id_dummy)
        return response
        
    except Exception as e:
        logging.error(f"Error RAG: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"AI Service Error: {str(e)}"
        )

# ==========================================
# 3. ENDPOINT GRADING (BARU)
# ==========================================
@router.post(
    "/grade_essay",
    summary="Menilai Esai Otomatis (4 Dimensi Rubrik)"
)
async def grade_essay_endpoint(
    request: EssayRequest,
    service: AIService = Depends(get_ai_service)
):
    """
    Endpoint untuk menilai jawaban esai.
    Menerima: Soal, Jawaban Siswa, Kunci Jawaban.
    Mengembalikan: Skor & Feedback (JSON).
    """
    try:
        logging.info(f"📝 Request Grading: {request.question[:30]}...")
        
        # Panggil fungsi grade_essay di service
        result = await service.grade_essay(
            question=request.question,
            student_answer=request.student_answer,
            key_answer=request.key_answer
        )
        
        return result

    except Exception as e:
        logging.error(f"Error Grading: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Grading Error: {str(e)}"
        )