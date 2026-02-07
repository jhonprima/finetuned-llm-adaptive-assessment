# File: backend_ai/app/api/assessment.py
# (FINAL FIXED VERSION: Synchronized with Dashboard/Users.py)

from fastapi import APIRouter, Depends, HTTPException, status
from google.cloud.firestore_v1 import Client
from google.cloud.storage.bucket import Bucket
from google.cloud import firestore
from google.cloud.firestore_v1.base_query import FieldFilter
from typing import Tuple, Any, Dict, List
import logging
import uuid
from datetime import datetime, timezone

from app.core.deps import get_firebase_deps, get_ai_service, get_current_user 
from app.services.ai_service import AIService 
from app.models.user import UserPublic

assessment_router = APIRouter()

# --- HELPERS ---
def get_db(deps: Tuple[Client, Any, Bucket] = Depends(get_firebase_deps)) -> Client:
    db, _, _ = deps
    if not db: raise HTTPException(503, "Database unavailable.")
    return db

def get_consistent_id(question_text: str, existing_id: str = None, index: int = 0) -> str:
    if existing_id: return str(existing_id)
    text_seed = question_text.strip() if question_text else "no-text"
    unique_seed = f"{text_seed}_{index}"
    return str(uuid.uuid5(uuid.NAMESPACE_DNS, unique_seed))

def detect_test_type(test_id: str) -> str:
    return "pre_test" if "pre" in test_id.lower() else "quiz"

# =================================================================
# 1. SUBMIT JAWABAN (FIXED: Save to 'submissions' for Dashboard)
# =================================================================
@assessment_router.post("/submit")
async def submit_assessment(
    payload: Dict[str, Any],
    db: Client = Depends(get_db),
    ai_service: AIService = Depends(get_ai_service),
    current_user: UserPublic = Depends(get_current_user)
):
    try:
        user_id = current_user.user_id
        test_id = payload.get("test_id")
        answers = payload.get("answers", {}) 

        if not test_id: raise HTTPException(400, "test_id required.")

        test_type = detect_test_type(test_id)
        
        # Ambil Data Soal
        doc_ref = db.collection("quizzes").document(test_id)
        doc = doc_ref.get()
        if not doc.exists: 
            # Fallback cek ke collection tests
            doc_ref = db.collection("tests").document(test_id)
            doc = doc_ref.get()
            if not doc.exists:
                raise HTTPException(404, "Test not found.")

        test_data = doc.to_dict()
        questions = test_data.get("questions", [])
        total_score, max_score = 0, 0
        details = []

        # --- LOGIKA GRADING ---
        for i, q in enumerate(questions):
            q_text = q.get("question_text") or q.get("question")
            q_id = get_consistent_id(q_text, q.get("id"), index=i)
            
            q_type = q.get("type", "multiple_choice").lower()
            points = q.get("points", 10) 
            correct = q.get("correct_answer") 
            max_score += points
            
            # Cari jawaban user (bisa by ID atau by Text)
            user_ans = answers.get(q_id)
            if not user_ans and q_text: user_ans = answers.get(q_text)
            # Fallback: jika frontend kirim key "q0", "q1"
            if not user_ans: user_ans = answers.get(f"q{i}") or answers.get(str(i))

            points_earned = 0
            is_correct = False
            feedback = ""

            if not user_ans:
                feedback = "Tidak dijawab."
            elif "choice" in q_type or "multiple" in q_type:
                user_ans_norm = str(user_ans).strip().upper()
                # Handle kunci jawaban list atau string
                if isinstance(correct, list) and len(correct) > 0:
                    correct_norm = str(correct[0]).strip().upper()
                else:
                    correct_norm = str(correct).strip().upper()

                if user_ans_norm == correct_norm:
                    is_correct = True
                    points_earned = points
                    feedback = "Tepat."
                else:
                    feedback = f"Salah. Kunci: {correct_norm}"
            elif "essay" in q_type:
                key_ans = str(correct[0]) if isinstance(correct, list) and correct else str(correct)
                try:
                    grad = await ai_service.grade_essay(q_text, str(user_ans), key_ans)
                    ai_score = grad.get("score", 0) 
                    points_earned = (ai_score / 100) * points
                    is_correct = ai_score >= 70
                    feedback = grad.get("feedback", "Dinilai AI.")
                except Exception as e:
                    logging.error(f"Grading Fail: {e}")
                    points_earned = 0
                    feedback = "Error grading."
            
            total_score += points_earned
            details.append({
                "question_id": q_id,
                "question_text": q_text,
                "type": q_type,
                "user_answer": user_ans,
                "is_correct": is_correct,
                "points_earned": round(points_earned, 2),
                "feedback": feedback
            })

        final_score = int((total_score / max_score) * 100) if max_score > 0 else 0
        submission_id = str(uuid.uuid4())
        
        # ====================================================================
        # [PENTING] SIMPAN KE COLLECTION 'submissions' AGAR DASHBOARD BISA BACA
        # ====================================================================
        submission_data = {
            "submission_id": submission_id,
            "id": submission_id, # Redundansi ID untuk keamanan query
            "user_id": user_id,  # [FIX] Gunakan 'user_id' bukan 'student_id'
            "test_id": test_id,
            "lesson_id": test_data.get("lesson_id", test_id), # Agar progress modul terbaca
            "test_type": test_type,
            "course_id": test_data.get("course_id", "unknown_course"),
            "topic": test_data.get("topic", "Unknown Topic"),
            "submitted_at": datetime.now(timezone.utc).isoformat(),
            "score": final_score,
            "total_points": round(total_score, 2),
            "max_points": max_score,
            "detailed_results": details,
            "status": "graded",
            "level": test_data.get("level", "medium"),
            "answers": answers # Simpan jawaban mentah juga
        }

        # Simpan ke Root Collection 'submissions' (Wajib untuk Dashboard Dosen)
        db.collection("submissions").document(submission_id).set(submission_data)
        
        # Opsi: Simpan juga ke sub-collection user (Backup)
        # db.collection("users").document(user_id).collection("submissions").document(submission_id).set(submission_data)

        return {
            "submission_id": submission_id,
            "score": final_score,
            "message": "Berhasil dikirim.",
            "detailed_results": details
        }
    except HTTPException: raise
    except Exception as e:
        logging.error(f"Submit Error: {e}")
        raise HTTPException(500, str(e))

# =================================================================
# 2. GET USER SUBMISSIONS (Read from 'submissions')
# =================================================================
@assessment_router.get("/user/submissions")
def get_all_student_submissions(
    db: Client = Depends(get_db),
    current_user: UserPublic = Depends(get_current_user)
):
    try:
        user_id = current_user.user_id
        # Baca dari 'submissions' sesuai fungsi submit di atas
        submissions = (
            db.collection("submissions")
            .where(filter=FieldFilter("user_id", "==", user_id))
            # .order_by("submitted_at", direction=firestore.Query.DESCENDING) # Indexing might differ
            .stream()
        )
        result_list = []
        for doc in submissions:
            data = doc.to_dict()
            result_list.append(data)
        
        # Sort manual di python jika index firestore belum ready
        result_list.sort(key=lambda x: x.get("submitted_at", ""), reverse=True)
        
        return {"submissions": result_list}
    except Exception as e:
        logging.error(f"History Error: {e}")
        return {"submissions": []}

# =================================================================
# 3. GET ALL QUIZZES (BANK SOAL)
# =================================================================
@assessment_router.get("/list/all")
def get_all_quizzes_list(db: Client = Depends(get_db)):
    try:
        docs = db.collection("quizzes").order_by("created_at", direction=firestore.Query.DESCENDING).stream()
        quizzes = []
        for doc in docs:
            data = doc.to_dict()
            data['id'] = doc.id 
            if 'questions' in data: 
                data['question_count'] = len(data['questions'])
                del data['questions']
            if 'context' in data: del data['context']
            quizzes.append(data)
        return quizzes
    except Exception as e:
        logging.error(f"List Error: {e}")
        return []

# =================================================================
# 4. GET PRETEST BY COURSE
# =================================================================
@assessment_router.get("/course/{course_id}/pretest")
def get_pretest_by_course(course_id: str, db: Client = Depends(get_db)):
    try:
        docs = db.collection("quizzes").where(filter=FieldFilter("course_id", "==", course_id)).stream()
        found_doc = None
        latest_time = None

        for doc in docs:
            data = doc.to_dict()
            t_type = str(data.get("test_type", "")).lower().strip()
            if t_type in ["pre_test", "pretest", "pre-test"]:
                created_at = data.get("created_at")
                is_newer = False
                if created_at and latest_time:
                    if created_at > latest_time: is_newer = True
                elif created_at:
                    is_newer = True
                
                if not found_doc or is_newer:
                    found_doc = doc
                    latest_time = created_at

        if not found_doc:
            raise HTTPException(404, "Pre-test belum tersedia.")

        data = found_doc.to_dict()
        data["test_id"] = found_doc.id
        data["test_type"] = "pre_test"
        
        # Bersihkan pertanyaan untuk frontend
        cleaned_questions = []
        for i, q in enumerate(data.get("questions", [])):
            q_text = q.get("question_text", q.get("question"))
            consistent_id = get_consistent_id(q_text, q.get("id"), index=i)
            
            new_options = []
            if isinstance(q.get("options"), dict):
                for key, label in q["options"].items():
                    new_options.append({"value": key, "label": label})
            elif isinstance(q.get("options"), list):
                 new_options = q.get("options")
            
            cleaned_q = {
                "id": consistent_id,
                "type": q.get("type", "multiple_choice"),
                "question": q_text,
                "options": new_options,
                "points": q.get("points", 10)
            }
            cleaned_questions.append(cleaned_q)

        data["questions"] = cleaned_questions
        return data
    except HTTPException: raise
    except Exception as e:
        logging.error(f"Fetch Error: {e}")
        raise HTTPException(500, str(e))

# =================================================================
# 5. GET RESULT BY ID (Reads from 'submissions')
# =================================================================
@assessment_router.get("/results/{test_id}")
def get_student_results(
    test_id: str, 
    db: Client = Depends(get_db),
    current_user: UserPublic = Depends(get_current_user)
):
    try:
        user_id = current_user.user_id
        # Baca dari submissions
        results = (
            db.collection("submissions")
            .where(filter=FieldFilter("user_id", "==", user_id))
            .where(filter=FieldFilter("test_id", "==", test_id))
            # .order_by("submitted_at", direction=firestore.Query.DESCENDING) 
            .stream()
        )
        
        result_list = []
        for doc in results:
            result_list.append(doc.to_dict())

        # Sort manual
        result_list.sort(key=lambda x: x.get("submitted_at", ""), reverse=True)

        if result_list:
            return result_list[0]
            
        raise HTTPException(404, "Belum ada hasil test.")
    except HTTPException: raise
    except Exception as e:
        logging.error(f"Result Error: {e}")
        raise HTTPException(500, str(e))

# =================================================================
# 6. GET TEST DETAIL (Catch-All)
# =================================================================
@assessment_router.get("/{test_id}")
def get_test_detail(test_id: str, db: Client = Depends(get_db)):
    try:
        print(f"🔍 DEBUG: Requesting Test Detail for ID: '{test_id}'")
        clean_id = test_id.strip()

        doc_ref = db.collection("quizzes").document(clean_id)
        doc = doc_ref.get()

        if not doc.exists:
            # Fallback
            doc_ref = db.collection("tests").document(clean_id)
            doc = doc_ref.get()
            if not doc.exists: 
                raise HTTPException(404, f"Test with ID {clean_id} not found.")

        test_data = doc.to_dict()
        test_data["test_id"] = doc.id
        test_data["test_type"] = detect_test_type(doc.id)

        cleaned_questions = []
        for i, q in enumerate(test_data.get("questions", [])):
            q_text = q.get("question_text", q.get("question"))
            consistent_id = get_consistent_id(q_text, q.get("id"), index=i)
            
            new_options = []
            if isinstance(q.get("options"), dict):
                for key, label in q["options"].items():
                    new_options.append({"value": key, "label": label})
            elif isinstance(q.get("options"), list):
                 new_options = q.get("options")

            cleaned_q = {
                "id": consistent_id,
                "type": q.get("type", "multiple_choice"),
                "question": q_text,
                "options": new_options, 
                "points": q.get("points", 10)
            }
            cleaned_questions.append(cleaned_q)

        test_data["questions"] = cleaned_questions
        return test_data
    except HTTPException: raise
    except Exception as e:
        logging.error(f"Detail Error: {e}")
        raise HTTPException(500, str(e))