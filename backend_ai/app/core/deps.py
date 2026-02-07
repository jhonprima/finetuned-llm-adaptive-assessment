# File: backend_ai/app/core/deps.py
# (VERSI PRODUCTION-READY: Autentikasi Ketat & Cek Role)

from typing import Tuple, Optional
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from google.cloud.firestore_v1.client import Client
from google.cloud.storage.bucket import Bucket
from firebase_admin import auth as firebase_auth_admin

from pinecone import Pinecone
from app.services.ai_service import AIService 
from app.core.initializers import get_pinecone_client, get_firebase_deps
from app.core.config import settings
from app.models.user import UserPublic
from app.core.security import decode_access_token

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/login", auto_error=False)

# --- DEPENDENCY DATABASE ---
def get_db(
    deps: Tuple[Client, firebase_auth_admin, Bucket] = Depends(get_firebase_deps)
) -> Client:
    db, _, _ = deps
    if not db:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, "Database tidak tersedia.")
    return db

# --- DEPENDENCY USER (SATPAM UTAMA) ---
def get_current_user(
    token: Optional[str] = Depends(oauth2_scheme),
    firebase_deps: Tuple[Client, firebase_auth_admin, Bucket] = Depends(get_firebase_deps)
) -> UserPublic:
    """
    Memvalidasi Token JWT Firebase.
    Mengembalikan data User asli dari Firestore (termasuk Role).
    """
    
    # 1. Cek Mode Testing (Hanya jika benar-benar perlu debug)
    if settings.SKIP_AUTH:
        # PERINGATAN: Ini hanya untuk dev lokal!
        return UserPublic(
            user_id="tester-instructor-123",
            email="tester@del.ac.id",
            full_name="Mode Testing User",
            role="instructor", 
            created_at=None, last_login=None
        )

    # 2. Validasi Token (Mode Production)
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Anda belum login (Token tidak ditemukan).",
            headers={"WWW-Authenticate": "Bearer"},
        )

    db, _, _ = firebase_deps 
    
    try:
        # Dekode Token
        token_data = decode_access_token(token)
        if not token_data or not token_data.user_id:
            raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Token tidak valid.")
            
        # Ambil User dari Firestore untuk memastikan Role terbaru
        user_doc = db.collection('users').document(token_data.user_id).get()
        
        if not user_doc.exists:
            raise HTTPException(status.HTTP_401_UNAUTHORIZED, "User tidak ditemukan di database.")
            
        user_data_dict = user_doc.to_dict()
        
        # Validasi & Return
        return UserPublic.model_validate(user_data_dict)
        
    except Exception as e:
        print(f"❌ Auth Error: {e}")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Sesi kadaluarsa atau tidak valid.",
            headers={"WWW-Authenticate": "Bearer"},
        )

# --- DEPENDENCY AI SERVICE ---
def get_ai_service(
    firebase_deps: Tuple[Client, firebase_auth_admin, Bucket] = Depends(get_firebase_deps),
    pinecone_client: Pinecone = Depends(get_pinecone_client)
) -> AIService:
    db_client, _, _ = firebase_deps
    return AIService(db=db_client, pinecone_client=pinecone_client)