# File: backend_ai/app/api/ai.py

import logging
from fastapi import APIRouter, Depends, HTTPException, status
# from app.models.user import UserPublic  <-- Boleh dikomentari juga
from app.core.deps import get_ai_service # HAPUS get_current_user DARI SINI
from app.services.ai_service import AIService
from app.models.ai import AIGenerateRequest, AIGenerateResponse

ai_router = APIRouter()

@ai_router.post("/ask_rag", response_model=AIGenerateResponse)
async def ask_rag_endpoint(
    request: AIGenerateRequest,
    
    # --- PERHATIKAN BAGIAN INI ---
    # Pastikan ada tanda PAGAR (#) di depannya agar mati
    # current_user: UserPublic = Depends(get_current_user), 
    # -----------------------------

    ai_service: AIService = Depends(get_ai_service)
):
    try:
        # Kita pakai ID palsu karena login dimatikan
        user_id = "tester-123" 

        logging.info(f"🚀 API Request dari {user_id}: '{request.prompt[:50]}...'")

        response = await ai_service.generate_answer(request, user_id)
        return response

    except HTTPException as e:
        raise e
    except Exception as e:
        logging.error(f"❌ Error: {e}", exc_info=True)
        raise HTTPException(status.HTTP_500_INTERNAL_SERVER_ERROR, f"Error AI: {str(e)}")