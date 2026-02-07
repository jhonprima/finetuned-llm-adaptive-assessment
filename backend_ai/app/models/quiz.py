from pydantic import BaseModel, Field
from typing import List, Dict, Optional, Any

# ==========================================
# 1. SKEMA UNTUK GENERATE KUIS (AI)
# ==========================================
class QuizGenerationRequest(BaseModel):
    course_id: str = Field(..., example="cybersecurity_101")
    lesson_id: str = Field(..., example="lesson_introduction")
    
    test_type: str = Field("Quiz", example="Pre-Test")
    
    # Validasi level: easy, medium, hard
    level: str = Field("medium", pattern="^(easy|medium|hard)$", example="medium")
    
    # Field Opsional untuk konteks tambahan
    topic: Optional[str] = None 
    context: Optional[str] = None 

    # Komposisi Soal
    num_questions: int = Field(5, ge=1, le=20)
    num_multiple_choice: int = Field(3, ge=0)
    num_essay: int = Field(2, ge=0)
    
    question_type: str = Field("mixed", pattern="^(multiple_choice|essay|mixed)$")


class QuizQuestion(BaseModel):
    question_text: str
    type: str 
    options: Optional[Any] = None
    correct_answer: List[str]
    explanation: str
    difficulty: str

class QuizGenerationResponse(BaseModel):
    test_id: str
    course_id: str
    level: str
    questions: List[QuizQuestion]


# ==========================================
# 2. SKEMA UPDATE (UNTUK DOSEN EDIT SOAL)
# ==========================================
class QuizQuestionUpdate(BaseModel):
    question_text: str
    type: str # 'multiple_choice' atau 'essay'
    options: Optional[Dict[str, str]] = None # Format: {"A": "Jawaban A", "B": "..."}
    correct_answer: List[str]
    explanation: Optional[str] = None

class UpdateQuizRequest(BaseModel):
    questions: List[QuizQuestionUpdate] # Daftar soal baru yang sudah direvisi dosen


# ==========================================
# 3. SKEMA SUBMIT (UNTUK MAHASISWA)
# ==========================================
class SubmitQuizRequest(BaseModel):
    # [PENTING] Dua field ini ditambahkan agar hasil kuis bisa disimpan ke DB
    # dan dihubungkan dengan akun mahasiswa.
    user_id: str          
    student_name: str     

    # Key: Teks Soal, Value: Jawaban User
    answers: Dict[str, str]