# File: backend_ai/app/api/auth.py
# (Perbaikan FINAL v4 - Menambahkan Login History Tracking)
#
# SINKRONISASI:
# - 'get_firebase_deps' (File 3) sekarang mengembalikan 3 item (db, auth, storage).
# - Kita perbaiki 'get_auth_service' agar membukanya dengan benar (db, auth, _).
# - TAMBAHAN: Tracking login history ke Firestore setiap kali user login.

from fastapi import APIRouter, Depends, status, HTTPException
from typing import Tuple
from google.cloud.firestore_v1.client import Client
from firebase_admin import auth as firebase_auth_admin
from google.cloud.storage.bucket import Bucket
from datetime import datetime

# Impor Skema JSON (File 6)
from app.models.user import UserCreate, UserLogin, Token
# Impor Model Login History (BARU)
from app.models.login_history import LoginHistory
# Impor Logika Service (File 9)
from app.services.auth_service import AuthService
# Impor Dependency untuk DB/Auth/Storage (File 11)
from app.core.deps import get_firebase_deps 

# Router untuk semua endpoint otentikasi
router = APIRouter()


# --- Dependency Injector (SUDAH DIPERBAIKI) ---
def get_auth_service(
    firebase_deps: Tuple[Client, firebase_auth_admin, Bucket] = Depends(get_firebase_deps) 
) -> AuthService:
    """
    Dependency injector untuk AuthService.
    """
    db_client, auth_client, _ = firebase_deps
    
    if not db_client or not auth_client:
         raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, "Koneksi Firebase gagal.")
    
    return AuthService(db=db_client, firebase_auth=auth_client)
# -----------------------------------------------


# --- Dependency untuk mendapatkan Firestore Client ---
def get_firestore_client(
    firebase_deps: Tuple[Client, firebase_auth_admin, Bucket] = Depends(get_firebase_deps)
) -> Client:
    """
    Dependency untuk mendapatkan Firestore Client.
    Digunakan untuk menyimpan login history.
    """
    db_client, _, _ = firebase_deps
    
    if not db_client:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, "Koneksi Firestore gagal.")
    
    return db_client
# -----------------------------------------------


@router.post(
    "/register", 
    response_model=Token, 
    status_code=status.HTTP_201_CREATED,
    summary="Mendaftarkan pengguna baru"
)
async def register_user_endpoint(
    user_in: UserCreate, 
    service: AuthService = Depends(get_auth_service)
):
    """
    Endpoint untuk mendaftarkan pengguna baru.
    """
    return service.register_user(user_in)


@router.post(
    "/login", 
    response_model=Token,
    summary="Login pengguna"
)
async def login_user_endpoint(
    user_in: UserLogin,
    service: AuthService = Depends(get_auth_service),
    db: Client = Depends(get_firestore_client)  # <-- TAMBAHAN: Dependency untuk Firestore
):
    """
    Endpoint untuk login pengguna.
    
    TAMBAHAN (v4):
    - Setiap login berhasil akan dicatat ke collection 'login_history'.
    - Ini digunakan untuk dashboard statistics (recent logins, daily chart).
    """
    
    # 1. Panggil service untuk melakukan login (seperti biasa)
    token_response = service.login_user(user_in)
    
    # 2. TAMBAHAN BARU: Simpan login history ke Firestore
    try:
        # Decode token untuk mendapatkan user info
        # (Atau kita bisa query Firestore untuk mendapatkan user data)
        
        # Cara 1: Query user dari Firestore (lebih aman)
        users_ref = db.collection('users').where('email', '==', user_in.email).limit(1)
        user_docs = list(users_ref.stream())
        
        if user_docs:
            user_data = user_docs[0].to_dict()
            user_id = user_docs[0].id
            
            # Buat object LoginHistory
            login_record = LoginHistory(
                user_id=user_id,
                email=user_data.get('email', user_in.email),
                full_name=user_data.get('full_name', 'Unknown'),
                role=user_data.get('role', 'student'),
                login_time=datetime.utcnow()
            )
            
            # Simpan ke Firestore collection 'login_history'
            db.collection('login_history').add(
                login_record.model_dump(exclude={'login_id'})
            )
            
            print(f"✅ Login history saved for user: {user_data.get('email')}")
        
    except Exception as e:
        # Jika gagal menyimpan login history, tidak perlu error
        # (Login tetap berhasil, tracking hanya bonus)
        print(f"⚠️ Warning: Gagal menyimpan login history: {e}")
    
    # 3. Return token (seperti biasa)
    return token_response