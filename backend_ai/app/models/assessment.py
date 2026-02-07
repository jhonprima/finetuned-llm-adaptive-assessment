# File: backend_ai/app/models/assessment.py
# (Definisi "kontrak" data JSON)

from pydantic import BaseModel, Field
from typing import List, Dict, Any, Optional

# --- 1. Struktur Jawaban Tunggal ---
# Ini mendefinisikan bagaimana jawaban per soal dikirim
class AnswerSubmission(BaseModel):
    question_id: str
    answer: Any # Bisa string (esai) atau string "a", "b" (pilgan)

# --- 2. Struktur Pengiriman Pre-Test ---
# Ini adalah apa yang dikirim Frontend saat menekan "Submit"
class PretestSubmission(BaseModel):
    test_id: str
    course_id: str # Kita butuh ini untuk referensi di DB
    answers: List[AnswerSubmission]

# --- 3. Struktur Hasil Pre-Test ---
# Ini adalah apa yang dikirim Backend sebagai respons
class PretestResult(BaseModel):
    submission_id: str
    score: float = Field(..., description="Skor akhir (0-100)")
    level: str = Field(..., description="Level adaptif yang ditentukan (misal: Proficient)")
    feedback: str = Field(..., description="Feedback umum dari Mock AI")
    # Sesuai Skema Rubrik Anda (Tabel 2), kita siapkan tempat untuk skor dimensi
    skor_dimensi: Optional[Dict[str, int]] = None

