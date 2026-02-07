# File: backend_ai/app/services/auth_service.py
# (Perbaikan FINAL v3 - Memastikan full_name dan user_id disimpan)

import logging
from fastapi import HTTPException, status
from firebase_admin import auth as firebase_auth_admin 
from google.cloud.firestore_v1.client import Client
# --- Impor 'firestore' untuk SERVER_TIMESTAMP ---
from firebase_admin import firestore

# --- Impor dari file-file pondasi kita ---
from app.models.user import UserCreate, UserLogin, Token
from app.core.security import get_password_hash, verify_password, create_access_token

# --- PERBAIKAN: Menggunakan logger standar ---
logger = logging.getLogger(__name__) 

class AuthService:
    """
    Service (Logika Bisnis) untuk menangani semua operasi Otentikasi.
    """
    
    def __init__(self, db: Client, firebase_auth: firebase_auth_admin):
        if not db or not firebase_auth:
            logger.error("❌ AuthService diinisialisasi tanpa koneksi DB/Auth yang valid!")
            raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, "Koneksi Firebase gagal.")
            
        self.db: Client = db
        self.firebase_auth: firebase_auth_admin = firebase_auth
        self.users_collection = self.db.collection('users')

    def register_user(self, user_create: UserCreate) -> Token:
        """
        Mendaftarkan pengguna baru.
        """
        uid = None # Inisialisasi uid di luar try block
        try:
            # 1. Buat pengguna di Firebase Authentication
            # --- PERBAIKAN: Menggunakan .full_name ---
            new_firebase_user = self.firebase_auth.create_user(
                email=user_create.email,
                password=user_create.password,
                display_name=user_create.full_name # <-- PERBAIKAN DARI 'name'
            )
            uid = new_firebase_user.uid
            logger.info(f"✅ User berhasil dibuat di Firebase Auth, UID: {uid}")

            # 2. Buat hash password untuk database KITA (Firestore)
            hashed_password = get_password_hash(user_create.password)
            
            # 3. Siapkan data untuk disimpan di Firestore
            user_data = {
                # --- PERBAIKAN: Menambahkan 'user_id' ---
                "user_id": uid,
                "email": user_create.email.lower(),
                # --- PERBAIKAN: Menggunakan .full_name ---
                "full_name": user_create.full_name,
                "hashed_password": hashed_password,
                "role": "student", # Role default
                "created_at": firestore.SERVER_TIMESTAMP
            }

            # 4. Simpan data ke Firestore menggunakan UID sebagai ID dokumen
            self.users_collection.document(uid).set(user_data)
            logger.info(f"✅ Detail user disimpan di Firestore, Doc ID: {uid}")

            # 5. Buat JWT Token untuk sesi login pertama
            token_data = {"user_id": uid, "email": user_create.email, "role": "student"}
            access_token = create_access_token(data=token_data)
            
            logger.info(f"✅ User {uid} (Role: student) berhasil dibuat di Auth & Firestore.")
            return Token(access_token=access_token)

        except firebase_auth_admin.EmailAlreadyExistsError:
            logger.warning(f"⚠️ Gagal register: Email {user_create.email} sudah ada.")
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email ini sudah terdaftar."
            )
        except Exception as e:
            if uid:
                try:
                    self.firebase_auth.delete_user(uid)
                    logger.info(f"🧹 Membersihkan user {uid} yang gagal dibuat di Firestore.")
                except Exception as del_e:
                    logger.error(f"❌ GAGAL membersihkan user {uid}: {del_e}")
            
            logger.error(f"❌ Error tidak terduga saat register: {e}", exc_info=True)
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Terjadi kesalahan internal saat mendaftar: {e}"
            )

    def login_user(self, user_login: UserLogin) -> Token:
        try:
            user_query = self.users_collection.where("email", "==", user_login.email.lower()).limit(1).stream()
            
            user_doc = None
            for doc in user_query:
                user_doc = doc
                break 

            if not user_doc:
                logger.warning(f"⚠️ Gagal login: Email {user_login.email} tidak ditemukan.")
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Email atau password salah."
                )
            
            user_data = user_doc.to_dict()
            hashed_password = user_data.get("hashed_password")

            if not hashed_password or not verify_password(user_login.password, hashed_password):
                logger.warning(f"⚠️ Gagal login: Password salah untuk email {user_login.email}.")
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Email atau password salah."
                )

            uid = user_data.get("user_id", user_doc.id)
            role = user_data.get("role", "student")
            
            token_data = {"user_id": uid, "email": user_data.get("email"), "role": role}
            access_token = create_access_token(data=token_data)
            
            logger.info(f"✅ User {uid} (Role: {role}) berhasil login.")
            return Token(access_token=access_token)
        
        except HTTPException as e:
            raise e
        except Exception as e:
            logger.error(f"❌ Error tidak terduga saat login: {e}", exc_info=True)
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Terjadi kesalahan internal saat login."
            )
        