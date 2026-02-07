import os
import firebase_admin
from firebase_admin import credentials, firestore
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles 
from pydantic import BaseModel
from typing import Dict, List, Optional, Any

# Impor Model
# Pastikan file app/models/quiz.py Anda sudah berisi UpdateQuizRequest & SubmitQuizRequest
from app.models.quiz import UpdateQuizRequest, SubmitQuizRequest

from app.core.config import settings
from app.api.api import api_router
from app.api import users 

# =================================================================
# 1. INISIALISASI FIREBASE
# =================================================================
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
KEY_FILE = os.path.join(BASE_DIR, "serviceAccountKey.json")

print(f"🔍 Mencari kunci Firebase di: {KEY_FILE}")

if not firebase_admin._apps:
    if os.path.exists(KEY_FILE):
        try:
            cred = credentials.Certificate(KEY_FILE)
            firebase_admin.initialize_app(cred)
            print("✅ SUKSES: Firebase terkoneksi dengan serviceAccountKey.json")
        except Exception as e:
            print(f"❌ ERROR: File JSON ditemukan tapi rusak/salah: {e}")
    else:
        print("❌ KRITIS: File 'serviceAccountKey.json' TIDAK DITEMUKAN!")

# Inisialisasi Database Client
try:
    db = firestore.client()
except Exception as e:
    db = None
    print(f"⚠️ Peringatan: Database belum siap (Error: {e})")

# =================================================================
# SETUP APP FASTAPI
# =================================================================
app = FastAPI(
    title=settings.PROJECT_NAME,
    description="Backend untuk RAG dan Qwen Fine-Tuning (TA).",
    version="0.1.0"
)

# Konfigurasi CORS
origins = ["http://localhost:3000", "http://127.0.0.1:3000"]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount Folder Uploads
if not os.path.exists("uploads"):
    os.makedirs("uploads")
app.mount("/static", StaticFiles(directory="uploads"), name="static")


# =================================================================
# 2. ENDPOINTS KUIS
# =================================================================

# --- A. AMBIL SEMUA DAFTAR KUIS (GET LIST) ---
@app.get(f"{settings.API_V1_STR}/quizzes", tags=["Quizzes"])
async def get_all_quizzes():
    if db is None:
        raise HTTPException(status_code=500, detail="Database Error")
    try:
        docs = db.collection('quizzes').stream()
        all_quizzes = []
        for doc in docs:
            data = doc.to_dict()
            data['id'] = doc.id 
            if 'questions' not in data: data['questions'] = []
            all_quizzes.append(data)
        return all_quizzes
    except Exception as e:
        print(f"Error GET All: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# --- B. AMBIL DETAIL 1 KUIS (GET DETAIL + NORMALISASI) ---
@app.get(f"{settings.API_V1_STR}/quizzes/{{quiz_id}}", tags=["Quizzes"])
async def get_quiz_detail(quiz_id: str):
    if db is None:
        raise HTTPException(status_code=500, detail="Database Error")
    try:
        doc = db.collection('quizzes').document(quiz_id).get()
        if not doc.exists:
            raise HTTPException(status_code=404, detail="Kuis tidak ditemukan.")
        
        data = doc.to_dict()
        data['id'] = doc.id
        
        # --- NORMALISASI DATA (Agar Frontend tidak error) ---
        raw_questions = data.get('questions', [])
        clean_questions = []

        for q in raw_questions:
            # Cari teks soal dari berbagai kemungkinan field
            q_text = q.get('question_text') or q.get('question') or q.get('soal') or "Soal Tanpa Teks"
            
            clean_q = {
                "question_text": q_text,
                "type": q.get('type', 'essay'),
                "options": q.get('options') or {},
                "correct_answer": q.get('correct_answer', []),
                "explanation": q.get('explanation', '')
            }
            clean_questions.append(clean_q)
            
        data['questions'] = clean_questions
        # ----------------------------------------------------

        return data
    except Exception as e:
        print(f"Error GET Detail: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# --- C. UPDATE KUIS (PUT) ---
@app.put(f"{settings.API_V1_STR}/quizzes/{{quiz_id}}", tags=["Quizzes"])
async def update_quiz_content(quiz_id: str, payload: UpdateQuizRequest):
    if db is None:
        raise HTTPException(status_code=500, detail="Database Error")
    try:
        updated_questions = [q.dict() for q in payload.questions]
        
        db.collection('quizzes').document(quiz_id).update({
            "questions": updated_questions,
            "updated_at": firestore.SERVER_TIMESTAMP 
        })
        return {"status": "success", "message": "Soal diperbarui."}
    except Exception as e:
        print(f"Error PUT Update: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# --- D. SUBMIT KUIS & PENILAIAN (POST) ---
@app.post(f"{settings.API_V1_STR}/quizzes/{{quiz_id}}/submit", tags=["Quizzes"])
async def submit_quiz(quiz_id: str, payload: SubmitQuizRequest):
    if db is None:
        raise HTTPException(status_code=500, detail="Database Error")
    try:
        # Ambil Kunci Jawaban
        doc = db.collection('quizzes').document(quiz_id).get()
        if not doc.exists:
            raise HTTPException(status_code=404, detail="Kuis tidak ditemukan.")
        
        quiz_data = doc.to_dict()
        questions = quiz_data.get('questions', [])
        user_answers = payload.answers
        
        total_score = 0
        max_score = len(questions) * 10 
        detailed_results = []

        for q in questions:
            # Gunakan Teks Soal sebagai ID pencocokan
            q_text = q.get('question_text') or q.get('question') or ""
            user_val = user_answers.get(q_text, "")
            
            correct_keys = q.get('correct_answer', [])
            correct_val = correct_keys[0] if correct_keys else ""
            
            is_correct = False
            
            if q.get('type') == 'multiple_choice':
                if user_val and correct_val and user_val.lower() == correct_val.lower():
                    is_correct = True
            elif q.get('type') == 'essay':
                if len(user_val) > 5: 
                    is_correct = True

            points = 10 if is_correct else 0
            total_score += points
            
            detailed_results.append({
                "question_text": q_text,
                "user_answer": user_val,
                "is_correct": is_correct,
                "points_earned": points,
                "feedback": q.get('explanation', '')
            })

        final_grade = 0
        if max_score > 0:
            final_grade = int((total_score / max_score) * 100)

        return {
            "score": final_grade,
            "message": "Selesai",
            "detailed_results": detailed_results
        }
    except Exception as e:
        print(f"Error Grading: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# =================================================================
# ROUTERS LAIN
# =================================================================
app.include_router(api_router, prefix=settings.API_V1_STR)
app.include_router(users.router, prefix=f"{settings.API_V1_STR}/users", tags=["Users"])

@app.get("/", tags=["Root"])
def read_root():
    return {"message": f"Selamat Datang di API {settings.PROJECT_NAME}"}