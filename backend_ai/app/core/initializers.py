# File: backend_ai/app/core/initializers.py
# (Pembaruan v3 - MENONAKTIFKAN Storage Bucket agar tidak error)

import firebase_admin
from firebase_admin import credentials, firestore, auth
# from firebase_admin import storage  <-- KITA KOMENTARI INI KARENA TIDAK DIPAKAI
from pinecone import Pinecone
import logging
import os
from fastapi import HTTPException, status

from app.core.config import settings

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# --- Variabel Cache ---
_db: firestore.client = None
_firebase_auth: auth = None
_pinecone_client: Pinecone = None
_storage_bucket = None # Kita biarkan None selamanya

def get_firebase_deps():
    """
    Dependency FastAPI untuk mendapatkan klien Firebase.
    (Versi Modifikasi: HANYA Firestore & Auth. Storage Dimatikan.)
    """
    global _db, _firebase_auth, _storage_bucket
    
    # Cek cache dulu (Cukup cek _db dan _firebase_auth)
    if _db and _firebase_auth:
        yield (_db, _firebase_auth, None) # <-- Selalu return None untuk bucket
        return

    # --- Jika tidak ada di cache, buat koneksi baru ---
    logger.info("Menginisialisasi koneksi Firebase (Firestore & Auth Only)...")
    
    # Kita cek path kunci. Bisa dari settings.FIREBASE_KEY_PATH atau pakai logika main.py sebelumnya
    # Asumsi: settings.FIREBASE_KEY_PATH sudah diatur ke 'serviceAccountKey.json' 
    # atau kita hardcode path-nya jika settings belum update.
    
    # Supaya aman, kita cari file serviceAccountKey.json di root backend jika settings kosong
    key_path = settings.FIREBASE_KEY_PATH
    if not key_path:
        base_dir = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
        key_path = os.path.join(base_dir, "serviceAccountKey.json")

    if not os.path.exists(key_path):
        logger.error(f"❌ GAGAL: File Service Account tidak ditemukan di: {key_path}")
        # Jangan raise error dulu, coba cek apakah default auth jalan
    
    try:
        # Cek apakah app sudah ada, jika belum inisialisasi
        if not firebase_admin._apps:
            if os.path.exists(key_path):
                cred = credentials.Certificate(key_path)
                # --- PERUBAHAN UTAMA: Hapus 'storageBucket' ---
                firebase_admin.initialize_app(cred)
            else:
                # Fallback ke environment variable
                firebase_admin.initialize_app()
        
        # Isi cache
        _db = firestore.client()
        _firebase_auth = auth
        
        # --- PERUBAHAN: Matikan inisialisasi bucket ---
        _storage_bucket = None 
        
        logger.info("✅ Koneksi ke Firebase (Firestore & Auth) BERHASIL. (Storage Disabled)")
        yield (_db, _firebase_auth, _storage_bucket)
    
    except Exception as e:
        logger.error(f"❌ GAGAL inisialisasi Firebase: {e}", exc_info=True)
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, "Gagal terhubung ke Firebase.")


def get_pinecone_client():
    """
    Dependency FastAPI untuk mendapatkan klien Pinecone.
    (Tidak ada perubahan di sini)
    """
    global _pinecone_client
    
    if _pinecone_client:
        yield _pinecone_client
        return

    logger.info("Menginisialisasi koneksi Pinecone (pertama kali)...")
    if settings.PINECONE_API_KEY:
        try:
            _pinecone_client = Pinecone(api_key=settings.PINECONE_API_KEY)
            
            # Cek Index (Opsional, agar tidak crash di awal kalau index belum ada)
            try:
                if settings.PINECONE_INDEX_NAME not in _pinecone_client.list_indexes().names():
                    logger.warning(f"⚠️ Peringatan: Index Pinecone '{settings.PINECONE_INDEX_NAME}' tidak ditemukan.")
            except:
                pass 
            
            logger.info(f"✅ Koneksi ke Pinecone BERHASIL.")
            yield _pinecone_client
        
        except Exception as e:
            logger.error(f"❌ GAGAL inisialisasi Pinecone: {e}", exc_info=True)
            raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, "Gagal terhubung ke Pinecone.")
    else:
        logger.warning("⚠️ Peringatan: PINECONE_API_KEY tidak ditemukan. Pinecone tidak akan berfungsi.")
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, "PINECONE_API_KEY tidak diatur.")