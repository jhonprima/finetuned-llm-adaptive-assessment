# File: backend_ai/app/services/user_service.py
# (Perbaikan FINAL - Menambahkan 'get_all_students' untuk Dosen)
#
# SINKRONISASI:
# - Berisi 'change_password' (sudah berfungsi).
# - Berisi 'update_profile' (sudah berfungsi).
# - DITAMBAH: 'get_all_students' (untuk "Manage Students" Dosen).

import logging
from fastapi import HTTPException, status
from google.cloud.firestore_v1.client import Client
from firebase_admin import auth as firebase_auth_admin 
# --- PERBAIKAN: Impor 'List' ---
from typing import Dict, Any, List 

# --- Impor dari file-file pondasi kita ---
from app.models.user import UserPublic, UserChangePassword, UserUpdateProfile
from app.core.security import verify_password, get_password_hash

# Mengatur logger
logger = logging.getLogger(__name__)

class UserService:
    """
    Service (Logika Bisnis) untuk menangani operasi User
    """
    
    def __init__(self, db: Client, firebase_auth: firebase_auth_admin):
        if not db or not firebase_auth:
            logger.error("❌ UserService diinisialisasi tanpa koneksi DB/Auth yang valid!")
            raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, "Koneksi Firebase gagal.")
            
        self.db: Client = db
        self.firebase_auth: firebase_auth_admin = firebase_auth
        self.users_collection = self.db.collection('users')

    # --- Fungsi LAMA (Sudah 100% Berfungsi) ---
    def change_password(
        self, 
        user: UserPublic, 
        data: UserChangePassword 
    ) -> Dict[str, str]:
        """
        Memvalidasi password lama dan memperbarui dengan password baru.
        (Kode Anda yang sudah benar)
        """
        user_id = user.user_id
        logger.info(f"User {user_id} memulai permintaan ubah password...")

        try:
            doc_ref = self.users_collection.document(user_id)
            doc = doc_ref.get()
            
            if not doc.exists:
                logger.error(f"FATAL: User {user_id} ada di Token tapi tidak ada di Firestore!")
                raise HTTPException(status.HTTP_404_NOT_FOUND, "Dokumen user tidak ditemukan.")
                
            user_data = doc.to_dict()
            hashed_password = user_data.get("hashed_password")

            if not hashed_password or not verify_password(data.old_password, hashed_password):
                logger.warning(f"Gagal ubah password untuk user {user_id}: Password lama salah.")
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Password lama yang Anda masukkan salah."
                )
            
            new_hashed_password = get_password_hash(data.new_password)
            
            self.firebase_auth.update_user(
                uid=user_id,
                password=data.new_password
            )
            
            doc_ref.update({
                "hashed_password": new_hashed_password
            })
            
            logger.info(f"✅ User {user_id} berhasil mengubah password (Auth & Firestore).")
            
            return {"message": "Password Anda berhasil diperbarui."}

        except HTTPException as e:
            raise e 
        except Exception as e:
            logger.error(f"❌ Error tidak terduga saat ubah password untuk user {user_id}: {e}", exc_info=True)
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Terjadi kesalahan internal saat memperbarui password."
            )

    # --- Fungsi LAMA (Sudah 100% Berfungsi) ---
    def update_profile(
        self,
        user: UserPublic, # User yang sedang login
        data: UserUpdateProfile # Data baru (full_name) - dari File 6
    ) -> UserPublic: # Kembalikan data user yang baru
        """
        Memperbarui profil user (misal: 'full_name') 
        di Firebase Auth DAN Firestore.
        (Kode Anda yang sudah benar)
        """
        user_id = user.user_id
        new_full_name = data.full_name
        logger.info(f"User {user_id} memulai permintaan ubah profil (Nama: {new_full_name})...")

        try:
            doc_ref = self.users_collection.document(user_id)
            
            self.firebase_auth.update_user(
                uid=user_id,
                display_name=new_full_name
            )
            
            doc_ref.update({
                "full_name": new_full_name
            })

            updated_doc = doc_ref.get()
            if not updated_doc.exists:
                logger.error(f"FATAL: Dokumen user {user_id} hilang setelah di-update!")
                raise HTTPException(status.HTTP_404_NOT_FOUND, "Dokumen user tidak ditemukan setelah update.")

            updated_user_data = UserPublic.model_validate(updated_doc.to_dict())
            
            logger.info(f"✅ User {user_id} berhasil memperbarui profil.")
            return updated_user_data

        except Exception as e:
            logger.error(f"❌ Error tidak terduga saat ubah profil untuk user {user_id}: {e}", exc_info=True)
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Terjadi kesalahan internal saat memperbarui profil."
            )

    # --- TAMBAHAN BARU (FITUR DOSEN - LANGKAH 1 KITA) ---
    def get_all_students(
        self,
        user: UserPublic # Dosen/Admin yang meminta
    ) -> List[UserPublic]:
        """
        Mengambil daftar SEMUA mahasiswa (role: student).
        HANYA BISA DIAKSES OLEH 'instructor'.
        """
        logger.info(f"User {user.user_id} (Role: {user.role}) meminta daftar semua mahasiswa...")
        
        # 1. Logika Keamanan (Sesuai Permintaan Anda)
        if user.role != 'instructor':
            logger.warning(f"⚠️ GAGAL: User {user.user_id} (Role: {user.role}) mencoba mengakses daftar mahasiswa.")
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Akses ditolak. Hanya 'instructor' yang dapat melihat daftar mahasiswa."
            )
        
        # 2. Logika Database
        try:
            # Ambil semua dokumen dari 'users' YANG ROLE-NYA 'student'
            student_query = self.users_collection.where("role", "==", "student").stream()
            
            students_list: List[UserPublic] = []
            for doc in student_query:
                try:
                    # Validasi data Firestore ke skema Pydantic (File 6)
                    students_list.append(UserPublic.model_validate(doc.to_dict()))
                except Exception as validation_error:
                    # Lewati data yang rusak/lama (jika ada)
                    logger.warning(f"Data user {doc.id} tidak valid (tidak sinkron): {validation_error}")

            logger.info(f"✅ Berhasil mengambil {len(students_list)} data mahasiswa.")
            return students_list

        except Exception as e:
            logger.error(f"❌ Error tidak terduga saat mengambil daftar mahasiswa: {e}", exc_info=True)
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Terjadi kesalahan internal saat mengambil daftar mahasiswa."
            )


