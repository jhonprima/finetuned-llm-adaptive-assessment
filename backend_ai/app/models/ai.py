from pydantic import BaseModel, Field
from typing import List, Optional

# --- Skema untuk Request Body (JSON dari Frontend) ---

class AIGenerateRequest(BaseModel):
    """
    Skema (JSON) yang diharapkan saat pengguna bertanya (Ask RAG).
    Ini adalah "Borang" untuk "Prompt Ter-engineer" Anda.
    """
    # Prompt adalah satu-satunya field yang wajib
    prompt: str = Field(..., example="Apa itu Pemain Libero dalam Bola Voli?")
    
    # --- Parameter Opsional untuk Model Qwen ---
    # Kita bisa menambahkannya agar frontend bisa mengontrol 'kreativitas'
    
    # Berapa banyak token baru yang boleh dihasilkan
    max_new_tokens: int = Field(512, example=512)
    # Seberapa 'kreatif' modelnya (0.1 = kaku, 1.0 = kreatif)
    temperature: float = Field(0.7, ge=0.0, le=1.0) 

# --- Skema untuk Response Body (JSON ke Frontend) ---

class RetrievedContext(BaseModel):
    """
    Sub-model yang merepresentasikan satu 'chunk' konteks
    yang diambil dari Pinecone / Firestore.
    """
    source_id: str = Field(..., description="ID dokumen dari Firestore")
    content: str = Field(..., description="Potongan teks (chunk) dari dokumen")
    score: float = Field(..., description="Skor kemiripan dari Pinecone")

class AIGenerateResponse(BaseModel):
    """
    Skema (JSON) yang kita kirim kembali sebagai "Respons Final".
    Ini berisi "Jawaban AI" dan sumber-sumber yang digunakannya.
    """
    # "Jawaban AI" dari Qwen
    answer: str = Field(..., example="Libero adalah pemain...")
    
    # "Hasil Teks Konteks" yang digunakan untuk menghasilkan jawaban
    # (Sesuai dengan diagram arsitektur Anda)
    retrieved_contexts: List[RetrievedContext]
    
    # (Opsional) ID permintaan untuk logging
    request_id: Optional[str] = None