# File: backend_ai/app/services/assessment_service.py
# (File BARU - Logika Bisnis untuk Assessment)
#
# SINKRONISASI:
# - Dibuat agar 100% kompatibel dengan File 15 (assessment.py) ANDA.
# - Menerima 'PretestSubmission' (model Anda).
# - Mengembalikan 'PretestResult' (model Anda) dengan data MOCK AI.

import logging
from fastapi import HTTPException, status
from google.cloud.firestore_v1.client import Client
# --- Impor 'firestore' untuk SERVER_TIMESTAMP ---
from firebase_admin import firestore

# --- Impor dari file-file pondasi kita ---
# (File 15 - Skema Data ANDA)
from app.models.assessment import PretestSubmission, PretestResult
# (File 6 - Skema Data User)
from app.models.user import UserPublic

# Mengatur logger
logger = logging.getLogger(__name__)

class AssessmentService:
    """
    Service (Logika Bisnis) untuk menangani semua operasi Assessment.
    """
    
    def __init__(self, db: Client):
        """
        Inisialisasi service dengan koneksi Firestore
        (Disuntik oleh 'Depends' di endpoint)
        """
        if not db:
            logger.error("❌ AssessmentService diinisialisasi tanpa koneksi Firestore!")
            raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, "Koneksi Firebase gagal.")
        
        self.db: Client = db
        # Buat referensi ke koleksi baru di Firestore
        self.submissions_collection = self.db.collection('submissions')

    def submit_pretest(
        self, 
        data: PretestSubmission, # <-- Menggunakan Model Anda (File 15)
        user: UserPublic
    ) -> PretestResult: # <-- Mengembalikan Model Anda (File 15)
        """
        Menerima jawaban pre-test dan menyimpannya ke Firestore.
        Saat ini mengembalikan SKOR MOCK (Palsu).
        """
        user_id = user.user_id # Diambil dari token
        
        logger.info(f"Menerima submission {data.test_id} (Course: {data.course_id}) dari user {user_id}...")

        try:
            # Ubah List[AnswerSubmission] (Pydantic) menjadi List[Dict] (JSON)
            # agar aman disimpan di Firestore
            answers_dict_list = [ans.model_dump() for ans in data.answers]

            # Siapkan data untuk disimpan di Firestore
            submission_data = {
                "user_id": user_id,
                "course_id": data.course_id,
                "test_id": data.test_id,
                "answers": answers_dict_list,
                "submitted_at": firestore.SERVER_TIMESTAMP,
                "status": "pending_grading", 
            }

            # Tambahkan dokumen baru ke koleksi 'submissions'
            update_time, doc_ref = self.submissions_collection.add(submission_data)
            submission_id = doc_ref.id
            logger.info(f"✅ Berhasil menyimpan submission {submission_id} untuk user {user_id}.")

            # ==========================================================
            # --- MOCK AI GRADING (Palsu - Sesuai Rencana Kita) ---
            # ==========================================================
            # Nanti, kita akan memanggil 'ai_service.py' di sini untuk
            # menilai jawaban esai dan mendapatkan skor nyata.
            
            # Untuk HARI INI, kita kembalikan data palsu
            # agar sesuai dengan skema 'PretestResult' Anda.
            
            mock_score = 75.0
            mock_level = "Intermediate" # (Contoh: Proficient, Beginner, Intermediate)
            mock_feedback = "Anda menunjukkan pemahaman yang baik tentang konsep-konsep inti. Area yang perlu ditingkatkan adalah keamanan jaringan lanjutan."
            # (Sesuai 'skor_dimensi' di skema Anda)
            mock_skor_dimensi = {
                "keamanan_jaringan": 80,
                "kriptografi": 70,
                "manajemen_risiko": 75
            }
            
            # Perbarui dokumen di Firestore dengan hasil mock
            self.submissions_collection.document(submission_id).update({
                "score": mock_score,
                "level": mock_level,
                "feedback_ai": mock_feedback,
                "skor_dimensi": mock_skor_dimensi,
                "status": "graded"
            })
            logger.info(f"✅ Penilaian (Mock) selesai untuk submission {submission_id}.")
            
            # Kembalikan respons sukses (sesuai skema File 15 Anda)
            return PretestResult(
                submission_id=submission_id,
                score=mock_score,
                level=mock_level,
                feedback=mock_feedback,
                skor_dimensi=mock_skor_dimensi
            )

        except Exception as e:
            logger.error(f"❌ Error saat menyimpan assessment untuk user {user_id}: {e}", exc_info=True)
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Terjadi kesalahan internal saat menyimpan hasil assessment."
            )