import shutil
import os
import uuid
import logging
from datetime import datetime
from typing import List, Dict, Any

from fastapi import APIRouter, Depends, HTTPException, Form, UploadFile, File
from google.cloud.firestore_v1.client import Client
from google.cloud.firestore_v1.base_query import FieldFilter
from pinecone import Pinecone

from app.core.config import settings
from app.core.deps import get_current_user, get_firebase_deps
from app.services.ai_service import AIService
from app.models.user import UserPublic

course_router = APIRouter()
logger = logging.getLogger(__name__)

# Setup Folder Lokal
UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

def get_db(deps=Depends(get_firebase_deps)) -> Client:
    return deps[0]

def get_pinecone_client():
    return Pinecone(api_key=settings.PINECONE_API_KEY)

# ==========================================
# 1. GET ALL COURSES
# ==========================================
@course_router.get("/", response_model=List[Dict[str, Any]])
async def get_courses(db: Client = Depends(get_db)):
    try:
        # Stream semua kursus dari Firestore
        courses_ref = db.collection('courses').order_by('created_at', direction=firestore.Query.DESCENDING).stream()
        courses = []
        for doc in courses_ref:
            c = doc.to_dict()
            c['course_id'] = doc.id
            courses.append(c)
        return courses
    except Exception as e:
        # Fallback jika index belum dibuat, ambil tanpa sort
        try:
            courses_ref = db.collection('courses').stream()
            courses = []
            for doc in courses_ref:
                c = doc.to_dict()
                c['course_id'] = doc.id
                courses.append(c)
            return courses
        except Exception as e2:
            logger.error(f"Error get courses: {e2}")
            return []

# ==========================================
# 2. GET COURSE DETAIL (FIXED DISPLAY)
# ==========================================
@course_router.get("/{course_id}", response_model=Dict[str, Any])
async def get_course_detail(course_id: str, db: Client = Depends(get_db)):
    try:
        # A. Ambil Data Induk Kursus
        doc_ref = db.collection('courses').document(course_id)
        doc = doc_ref.get()
        if not doc.exists: raise HTTPException(404, "Kursus tidak ditemukan")
        
        course_data = doc.to_dict()
        course_data['course_id'] = doc.id

        # B. Ambil Modules/Lessons
        lessons = []
        try:
            # Coba ambil dengan urutan order
            lessons_ref = db.collection('courses').document(course_id).collection('lessons')\
                .order_by('order')\
                .stream()
            
            for l in lessons_ref:
                l_data = l.to_dict()
                l_data['lesson_id'] = l.id
                lessons.append(l_data)
        except Exception:
            # Fallback jika error index (ambil sembarang urutan)
            lessons_ref = db.collection('courses').document(course_id).collection('lessons').stream()
            for l in lessons_ref:
                l_data = l.to_dict()
                l_data['lesson_id'] = l.id
                lessons.append(l_data)
            # Sort manual di python
            lessons.sort(key=lambda x: x.get('order', 0))

        # --- FIX UTAMA: KIRIM DENGAN DUA NAMA ---
        # Frontend mungkin minta 'modules' atau 'lessons', kita kasih dua-duanya.
        course_data['modules'] = lessons
        course_data['lessons'] = lessons 
        
        return course_data
    except Exception as e:
        raise HTTPException(500, f"Error: {str(e)}")

# ==========================================
# 3. CREATE COURSE (FIXED UNDEFINED ERROR)
# ==========================================
# ==========================================
# 3. CREATE COURSE (REVISI STRUKTUR DATA)
# ==========================================
@course_router.post("/", status_code=201)
async def create_course(
    title: str = Form(...),
    description: str = Form(...),
    file: UploadFile = File(...),
    background_image_id: str = Form(...),
    icon_id: str = Form(...),
    difficulty: str = Form("beginner"),
    category: str = Form("general"),
    db: Client = Depends(get_db)
):
    try:
        # --- 1. Upload Lokal ---
        file_ext = os.path.splitext(file.filename)[1].lower()
        if file_ext != ".txt":
            raise HTTPException(400, "Wajib upload file .txt untuk AI Processing")

        unique_filename = f"{uuid.uuid4()}{file_ext}"
        file_path = os.path.join(UPLOAD_DIR, unique_filename)
        
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
            
        content_text = ""
        with open(file_path, "r", encoding="utf-8") as f:
            content_text = f.read()

        # --- 2. AI Processing ---
        pc = get_pinecone_client()
        ai_service = AIService(db, pc)
        # Generate konten untuk Easy, Medium, Hard
        ai_results = await ai_service.generate_adaptive_content(content_text)
        
        # --- 3. Simpan Header Kursus ---
        course_data = {
            "title": title,
            "description": description,
            "difficulty": difficulty,
            "category": category,
            "file_url": f"/static/{unique_filename}",
            "local_path": file_path,
            "background_image_id": background_image_id,
            "icon_id": icon_id,
            "created_at": datetime.now().isoformat(),
            "is_published": True,
            "total_modules": 1 # Sekarang jadi 1 Modul Pintar
        }
        
        new_course_ref = db.collection('courses').document()
        new_course_ref.set(course_data)
        new_course_id = new_course_ref.id

        # --- 4. SIMPAN LESSON (STRUKTUR BARU: NESTED) ---
        # Kita bungkus 3 level ke dalam field 'adaptive_content' agar terbaca Frontend
        
        adaptive_content_map = {}
        levels = ["easy", "medium", "hard"]
        
        # Mapping hasil AI ke struktur map
        for lvl in levels:
            if lvl in ai_results:
                adaptive_content_map[lvl] = ai_results[lvl]
            else:
                # Fallback jika AI gagal di salah satu level
                adaptive_content_map[lvl] = {
                    "title": f"Materi {lvl} (Sedang Proses)",
                    "content": content_text,
                    "summary": "Belum tersedia."
                }

        lesson_data = {
            "title": "Materi Utama (Adaptive)", # Judul Bab
            "order": 1,
            "type": "adaptive", 
            "is_published": True,
            
            # INI KUNCINYA: Simpan sebagai Object/Map, bukan dokumen terpisah
            "adaptive_content": adaptive_content_map, 
            
            # Field cadangan agar tidak error null
            "content": ai_results.get('easy', {}).get('content', content_text),
            "summary": ai_results.get('easy', {}).get('summary', '')
        }
        
        # Simpan sebagai 1 Dokumen Lesson saja
        l_ref = db.collection('courses').document(new_course_id).collection('lessons').document()
        l_ref.set(lesson_data)
        
        # Siapkan return data untuk Frontend
        lesson_data['lesson_id'] = l_ref.id
        
        course_data['course_id'] = new_course_id
        course_data['modules'] = [lesson_data]
        course_data['lessons'] = [lesson_data]
        
        return course_data

    except Exception as e:
        logger.error(f"❌ Error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Gagal: {str(e)}")