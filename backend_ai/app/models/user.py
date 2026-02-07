# File: backend_ai/app/models/user.py
# (Pembaruan - Menambahkan skema 'UserUpdateProfile')

from pydantic import BaseModel, Field, EmailStr
from typing import Optional

# --- Skema untuk Request Body (JSON dari Frontend) ---

class UserCreate(BaseModel):
    """
    Skema (JSON) yang diharapkan saat pengguna mendaftar.
    (SINKRON: 'full_name' sudah benar)
    """
    email: EmailStr = Field(..., example="siswa@del.ac.id")
    password: str = Field(..., min_length=8, example="SandiMinimal8Karakter!")
    full_name: str = Field(..., min_length=3, max_length=100, example="Budi Sudarsono")

class UserLogin(BaseModel):
    """
    Skema (JSON) yang diharapkan saat pengguna login.
    """
    email: EmailStr = Field(..., example="siswa@del.ac.id")
    password: str = Field(..., example="SandiMinimal8Karakter!")

class UserChangePassword(BaseModel):
    """
    Skema (JSON) yang diharapkan dari Frontend
    saat user mencoba mengganti password mereka.
    (SINKRON: Sudah selesai kita buat)
    """
    old_password: str = Field(..., example="PasswordLamaSaya123")
    new_password: str = Field(..., min_length=8, example="PasswordBaruSaya_Minimal8!")

# --- TAMBAHAN BARU (LANGKAH 1 KITA) ---
class UserUpdateProfile(BaseModel):
    """
    Skema (JSON) yang diharapkan dari Frontend
    saat user memperbarui profil mereka (misal: ganti nama).
    """
    # Kita hanya izinkan 'full_name' yang diubah untuk saat ini
    # (Mengubah email jauh lebih rumit)
    full_name: str = Field(..., min_length=3, max_length=100, example="Nama Baru Saya")
    
    # Kita bisa tambahkan field lain di sini nanti
    # misal: nim: Optional[str] = None
# -------------------------------------


# --- Skema untuk Response Body (JSON ke Frontend) ---

class Token(BaseModel):
    """
    Skema (JSON) yang kita kirim kembali ke user ("Resi").
    """
    access_token: str
    token_type: str = "bearer"

class UserPublic(BaseModel):
    """
    Skema data pengguna yang aman untuk dikembalikan (tanpa password).
    (SINKRON: 'user_id' dan 'full_name' sudah benar)
    """
    user_id: str = Field(..., description="ID unik pengguna dari Firebase Auth")
    email: EmailStr
    full_name: str
    role: str = Field("student", description="Peran pengguna")
    
    class Config:
        from_attributes = True

# --- Skema Internal (Hanya untuk Backend) ---

class TokenData(BaseModel):
    """
    Skema internal untuk data yang kita simpan di dalam JWT.
    (SINKRON: Menambahkan 'role' agar bisa digunakan di 'sidebar')
    """
    email: Optional[str] = None
    user_id: Optional[str] = None
    role: Optional[str] = None # <-- Tambahan baru