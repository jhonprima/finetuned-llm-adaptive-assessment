# File: backend_ai/app/api/users.py
# (ULTIMATE VERSION - Membaca Data dari 'submissions' DAN 'student_answers')

from fastapi import APIRouter, Depends, status, HTTPException
from typing import Dict, Tuple, Any, List
from google.cloud.firestore_v1.client import Client
from google.cloud.firestore_v1.base_query import FieldFilter
from google.cloud.storage.bucket import Bucket
from firebase_admin import auth as firebase_auth_admin
from pydantic import BaseModel
import logging

# --- Impor Pondasi ---
from app.core.deps import get_current_user, get_firebase_deps 
from app.models.user import UserPublic, UserChangePassword, UserUpdateProfile
from app.services.user_service import UserService

logger = logging.getLogger(__name__)
router = APIRouter()

# --- DEPENDENCIES ---
def get_user_service(firebase_deps=Depends(get_firebase_deps)) -> UserService:
    db_client, auth_client, _ = firebase_deps 
    return UserService(db=db_client, firebase_auth=auth_client)

def get_db(firebase_deps=Depends(get_firebase_deps)) -> Client:
    return firebase_deps[0]

# --- MODELS ---
class UserStatusUpdate(BaseModel):
    is_active: bool

class StudentProgressResponse(BaseModel):
    user: UserPublic
    total_quizzes: int
    average_score: float
    completed_modules: int
    recent_activity: List[dict] = []
    all_submissions: List[dict] = [] 

# --- ENDPOINTS ---
@router.get("/", response_model=List[UserPublic])
async def get_all_students_endpoint(
    current_user: UserPublic = Depends(get_current_user),
    service: UserService = Depends(get_user_service)
):
    return service.get_all_students(user=current_user)

@router.get("/{user_id}/progress", response_model=StudentProgressResponse)
async def get_student_progress(
    user_id: str,
    db: Client = Depends(get_db),
    current_user: UserPublic = Depends(get_current_user)
):
    # 1. Cek Izin
    is_instructor = (current_user.role == 'instructor')
    is_own_data = (current_user.user_id == user_id)
    if not is_instructor and not is_own_data:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Anda tidak memiliki izin.")

    # 2. Ambil User
    user_doc = db.collection('users').document(user_id).get()
    if not user_doc.exists:
        raise HTTPException(404, "Mahasiswa tidak ditemukan")
    user_data = UserPublic(**user_doc.to_dict())

    # 3. AMBIL DATA (CARIA DI 3 LOKASI BERBEDA)
    submissions = [] 
    seen_ids = set() # Untuk mencegah duplikasi jika data ada di 2 tempat

    # --- LOKASI 1: Collection 'submissions' (Format Baru - user_id) ---
    try:
        ref1 = db.collection('submissions').where(filter=FieldFilter('user_id', '==', user_id)).stream()
        for sub in ref1:
            data = sub.to_dict()
            tid = data.get('test_id') or sub.id
            if tid not in seen_ids: # Hindari duplikat (misal ID unik submission)
                 # Pastikan field penting ada
                if 'test_id' not in data: data['test_id'] = sub.id
                submissions.append(data)
                # Gunakan submission_id jika ada sebagai unique key, atau test_id + waktu
                unique_key = data.get('submission_id') or sub.id
                seen_ids.add(unique_key)
    except Exception as e:
        logger.warning(f"Lokasi 1 (submissions) error: {e}")

    # --- LOKASI 2: Collection 'student_answers' (Format Lama - student_id) ---
    # INI YANG KEMUNGKINAN BESAR BERISI DATA ANDA SEKARANG
    try:
        ref2 = db.collection('student_answers').where(filter=FieldFilter('student_id', '==', user_id)).stream()
        for sub in ref2:
            data = sub.to_dict()
            unique_key = data.get('submission_id') or sub.id
            
            if unique_key not in seen_ids:
                # Normalisasi data agar sesuai format UI
                normalized_data = {
                    "test_id": data.get('test_id'),
                    "score": data.get('score', 0),
                    "test_type": data.get('test_type', 'quiz'),
                    "topic": data.get('topic', 'Unknown'),
                    "level": data.get('level', 'medium'),
                    "submitted_at": data.get('submitted_at'),
                    "course_id": data.get('course_id'),
                    "answers": data.get('answers', {})
                }
                submissions.append(normalized_data)
                seen_ids.add(unique_key)
    except Exception as e:
        logger.warning(f"Lokasi 2 (student_answers) error: {e}")

    # --- LOKASI 3: Sub-Collection 'users/{uid}/submissions' (Backup) ---
    try:
        ref3 = db.collection('users').document(user_id).collection('submissions').stream()
        for sub in ref3:
            data = sub.to_dict()
            unique_key = sub.id
            if unique_key not in seen_ids:
                if 'test_id' not in data: data['test_id'] = sub.id
                submissions.append(data)
                seen_ids.add(unique_key)
    except Exception as e:
        logger.warning(f"Lokasi 3 (sub-collection) error: {e}")

    # Sort berdasarkan waktu terbaru
    try:
        submissions.sort(key=lambda x: str(x.get('submitted_at', '')), reverse=True)
    except:
        pass

    logger.info(f"✅ User {user_id}: Ditemukan {len(submissions)} total submissions dari berbagai lokasi.")

    # 4. Statistik
    completed_lesson_ids = set()
    total_score = 0
    for s in submissions:
        if s.get('score', 0) > 0:
            completed_lesson_ids.add(s.get('lesson_id') or s.get('test_id'))
        total_score += s.get('score', 0)

    count = len(submissions)
    avg = round(total_score / count, 1) if count > 0 else 0

    return StudentProgressResponse(
        user=user_data,
        total_quizzes=count,
        average_score=avg,
        completed_modules=len(completed_lesson_ids),
        recent_activity=submissions[:5],   
        all_submissions=submissions        
    )

# --- Endpoint Lain (Status & Delete) ---
@router.patch("/{user_id}/status")
async def update_user_status(user_id: str, status: UserStatusUpdate, db=Depends(get_db)):
    db.collection('users').document(user_id).update({"is_active": status.is_active})
    return {"message": "Updated"}

@router.delete("/{user_id}")
async def delete_user(user_id: str, db=Depends(get_db)):
    db.collection('users').document(user_id).delete()
    return {"message": "Deleted"}

@router.get("/me", response_model=UserPublic)
async def me(u=Depends(get_current_user)): return u