# File: backend_ai/app/core/config.py

from pydantic_settings import BaseSettings
from typing import Optional

class Settings(BaseSettings):
    """
    Memuat semua variabel lingkungan dari file .env
    """
    
    # --- PENGATURAN UMUM & KEAMANAN JWT ---
    PROJECT_NAME: str = "E-Learning AI Service"
    SECRET_KEY: str
    API_V1_STR: str = "/api/v1"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # Token berlaku 24 jam

    # --- FIREBASE / FIRESTORE ---
    FIREBASE_KEY_PATH: Optional[str] = None
    FIREBASE_WEB_API_KEY: Optional[str] = None

    # --- PINECONE VECTOR DB ---
    PINECONE_API_KEY: str
    PINECONE_HOST: str
    PINECONE_INDEX_NAME: str

    # --- PENGATURAN MODEL AI (LLM) ---
    QWEN_MODEL_ID: str
    EMBEDDING_MODEL_ID: str
    HUGGINGFACE_TOKEN: Optional[str] = None
    
    # Model Adapter (LoRA)
    ADAPTER_MODEL_ID: str = "seccret444/qwen-skripsi-v1" 

    # --- [TAMBAHAN BARU] SAKLAR MODE TESTING ---
    # Jika True = Auth dimatikan (User Dummy). 
    # Jika False = Auth dinyalakan (Wajib Login Firebase).
    SKIP_AUTH: bool = False 

    class Config:
        env_file = ".env"
        env_file_encoding = 'utf-8'
        extra = "ignore"  # Supaya aman dari variabel tambahan di .env

# Instance global
settings = Settings()