# File: backend_ai/app/services/course_service.py
# (File BARU - Logika Bisnis untuk Kursus)
#
# SINKRONISASI:
# - Dibuat untuk mengambil data dari Firestore.
# - Mengembalikan skema Pydantic 'Course' (dari File 15).

import logging
from fastapi import HTTPException, status
from google.cloud.firestore_v1.client import Client
from typing import List, Optional

# --- Impor dari file-file pondasi kita ---
# (File 15 - Skema Data Kursus)
from app.models.course import Course 
# (File 6 - Skema Data User, untuk otentikasi)
from app.models.user import UserPublic

# Mengatur logger
logger = logging.getLogger(__name__)

class CourseService:
    """
    Service (Logika Bisnis) untuk menangani semua operasi Kursus.
    """
    
    def __init__(self, db: Client):
        """
        Inisialisasi service dengan koneksi Firestore
        (Disuntik oleh 'Depends' di endpoint)
        """
        if not db:
            logger.error("❌ CourseService diinisialisasi tanpa koneksi Firestore!")
            raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, "Koneksi Firebase gagal.")
        
        self.db: Client = db
        # Buat referensi ke koleksi 'courses' di Firestore
        self.courses_collection = self.db.collection('courses')

    def get_all_courses(self, user: UserPublic) -> List[Course]:
        """
        Mengambil SEMUA kursus dari koleksi 'courses' di Firestore.
        """
        logger.info(f"Mengambil semua kursus untuk user {user.user_id}...")
        
        try:
            courses_query = self.courses_collection.stream()
            courses_list: List[Course] = []
            
            for doc in courses_query:
                try:
                    # Ubah dokumen Firestore menjadi dict
                    course_data = doc.to_dict()
                    
                    # Tambahkan 'course_id' (yang merupakan ID dokumen) ke data
                    course_data["course_id"] = doc.id 
                    
                    # Validasi data menggunakan Pydantic model 'Course' (File 15)
                    # Ini memastikan data di Firestore Anda SINKRON
                    # dengan skema Pydantic Anda.
                    course = Course.model_validate(course_data)
                    courses_list.append(course)
                
                except Exception as validation_error:
                    # Jika satu kursus di DB Anda datanya tidak lengkap
                    # (mis. 'title' hilang), kita lewati & catat.
                    logger.warning(f"Data kursus {doc.id} tidak valid (tidak sinkron): {validation_error}")
            
            logger.info(f"✅ Berhasil mengambil {len(courses_list)} kursus.")
            return courses_list

        except Exception as e:
            logger.error(f"❌ Error saat mengambil semua kursus: {e}", exc_info=True)
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Terjadi kesalahan internal saat mengambil data kursus."
            )

    def get_course_by_id(self, course_id: str, user: UserPublic) -> Course:
        """
        Mengambil SATU kursus spesifik berdasarkan ID-nya.
        """
        logger.info(f"Mengambil detail kursus '{course_id}' untuk user {user.user_id}...")
        
        try:
            doc_ref = self.courses_collection.document(course_id)
            doc = doc_ref.get()

            if not doc.exists:
                logger.warning(f"Kursus '{course_id}' tidak ditemukan.")
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail=f"Kursus dengan ID '{course_id}' tidak ditemukan."
                )
                
            course_data = doc.to_dict()
            course_data["course_id"] = doc.id
            
            # Validasi data
            course = Course.model_validate(course_data)
            
            logger.info(f"✅ Berhasil mengambil detail kursus '{course_id}'.")
            return course

        except HTTPException as e:
            raise e # Lemparkan kembali error 404
        except Exception as e:
            logger.error(f"❌ Error saat mengambil kursus '{course_id}': {e}", exc_info=True)
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Terjadi kesalahan internal saat mengambil data kursus."
            )