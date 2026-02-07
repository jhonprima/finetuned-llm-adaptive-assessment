from fastapi import APIRouter, Depends, HTTPException, status
from google.cloud.firestore_v1.client import Client
from typing import List, Any, Tuple
import logging

# --- Import Model ---
from app.models.quiz import QuizGenerationRequest, QuizGenerationResponse
from app.models.user import UserPublic

# --- Import Dependency ---
from app.core.deps import get_current_user, get_ai_service, get_firebase_deps
from app.services.ai_service import AIService

router = APIRouter()

# ==============================================================
# 1. GENERATE QUIZ (CREATE)
# ==============================================================
@router.post(
    "/generate_quiz", 
    response_model=QuizGenerationResponse,
    summary="Menghasilkan kuis baru menggunakan AI (Hanya Dosen)",
    status_code=status.HTTP_201_CREATED,
    tags=["AI / RAG"]
)
async def generate_quiz_endpoint(
    request: QuizGenerationRequest,
    current_user: UserPublic = Depends(get_current_user),
    service: AIService = Depends(get_ai_service)
):
    """
    Memicu AI untuk membuat serangkaian soal secara iteratif.
    Proses ini mungkin memakan waktu 10-30 detik tergantung jumlah soal.
    """
    try:
        total_soal = request.num_multiple_choice + request.num_essay
        
        # ✅ PERBAIKAN: Kurung tutup di akhir diganti dari '}' menjadi ')'
        logging.info(f"📝 Request Quiz | Course ID: {request.course_id} | Level: {request.level} | Total Soal: {total_soal}")
        
        # Panggil Service (yang melakukan looping)
        response = await service.generate_quiz(request=request, user=current_user)
        
        return response

    except ValueError as ve:
        # Menangkap error spesifik jika AI gagal parsing JSON berulang kali
        logging.warning(f"⚠️ AI Generation Failed: {ve}")
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="AI gagal menyusun struktur soal yang valid. Mohon coba kurangi jumlah soal atau ganti topik."
        )
        
    except HTTPException as he:
        raise he
        
    except Exception as e:
        logging.error(f"❌ Internal Server Error (Quiz): {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, 
            detail=f"Terjadi kesalahan internal: {str(e)}"
        )

# ==============================================================
# 2. LIST QUIZZES BY COURSE (READ) -> FITUR BARU
# ==============================================================
@router.get(
    "/list/{course_id}",
    summary="Mengambil daftar kuis yang tersedia untuk suatu kursus",
    tags=["AI / RAG"]
)
async def get_quizzes_by_course(
    course_id: str,
    db_deps: Tuple[Client, Any, Any] = Depends(get_firebase_deps)
):
    """
    Digunakan agar Dosen/Mahasiswa bisa melihat ada kuis apa saja di modul ini.
    Menjawab kebutuhan: 'Generate lebih dari satu pre-test'.
    """
    db, _, _ = db_deps
    if not db:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, "Database tidak terhubung.")

    try:
        # Query ke Firestore: Cari kuis dengan course_id tertentu
        # Diurutkan dari yang paling baru dibuat
        # CATATAN: Firestore mungkin minta index composite (course_id + created_at)
        # Jika error, klik link index di log terminal
        quizzes_ref = db.collection('quizzes')\
            .where('course_id', '==', course_id)\
            .order_by('created_at', direction='DESCENDING')\
            .stream()
        
        results = []
        for doc in quizzes_ref:
            data = doc.to_dict()
            # Kita hanya kirim ringkasan, tidak perlu semua soal detail
            results.append({
                "test_id": data.get("test_id"),
                # ✅ PERBAIKAN LOGIKA: Kita tidak simpan 'topic', tapi 'lesson_id'
                "topic": data.get("lesson_id", f"Modul {course_id}"), 
                "level": data.get("level", "General"),
                "type": data.get("test_type", "Quiz"),
                "total_questions": len(data.get("questions", [])),
                "created_at": data.get("created_at")
            })
            
        return results

    except Exception as e:
        logging.error(f"❌ Gagal mengambil list kuis: {e}")
        # Jangan raise 500 agar UI tidak crash total, cukup return list kosong
        return []   