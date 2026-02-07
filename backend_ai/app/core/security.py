# File: backend_ai/app/core/security.py
# (Perbaikan FINAL - Mengganti hashing 'bcrypt' menjadi 'argon2')

from datetime import datetime, timedelta, timezone
from typing import Optional
from passlib.context import CryptContext
from jose import JWTError, jwt

# Impor 'settings' dari config.py (File 2)
from app.core.config import settings
# Impor 'TokenData' dari user.py (File 6)
from app.models.user import TokenData

# --- PERBAIKAN HASHING DI SINI ---
# Kita ganti 'bcrypt' menjadi 'argon2' sebagai skema default.
# 'bcrypt' tetap ada di daftar agar bisa memverifikasi password lama (jika ada).
# Ini akan 100% memperbaiki error 'ValueError: 72 bytes'.
pwd_context = CryptContext(
    schemes=["argon2", "bcrypt"], 
    deprecated="auto"
)
# ----------------------------------

def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Memverifikasi password teks biasa dengan hash di database."""
    # Passlib akan otomatis mendeteksi apakah hash-nya argon2 atau bcrypt
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password: str) -> str:
    """Membuat hash dari password teks biasa (sekarang menggunakan Argon2)."""
    return pwd_context.hash(password)

# --- Pengaturan JWT (JSON Web Token) ---

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    """
    Membuat JWT (Access Token) baru.
    """
    to_encode = data.copy()
    
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
        
    to_encode.update({"exp": expire})
    
    encoded_jwt = jwt.encode(
        to_encode, 
        settings.SECRET_KEY, 
        algorithm="HS256"
    )
    return encoded_jwt

def decode_access_token(token: str) -> Optional[TokenData]:
    """
    Memvalidasi dan mendekode JWT.
    """
    try:
        payload = jwt.decode(
            token, 
            settings.SECRET_KEY, 
            algorithms=["HS256"]
        )
        
        user_id: str = payload.get("user_id")
        email: str = payload.get("email")
        
        if user_id is None or email is None:
            return None
            
        return TokenData(user_id=user_id, email=email)
        
    except JWTError:
        # Jika token kadaluarsa atau signature-nya salah
        return None