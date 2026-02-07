# File: backend_ai/app/models/login_history.py
# Model untuk mencatat riwayat login user (Firebase Firestore)

from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional


class LoginHistory(BaseModel):
    """
    Model untuk menyimpan riwayat login di Firestore.
    Collection: 'login_history'
    Document ID: Auto-generated
    """
    login_id: Optional[str] = None  # Auto-generated oleh Firestore
    user_id: str = Field(..., description="UID user dari Firebase Auth")
    email: str = Field(..., description="Email user")
    full_name: Optional[str] = Field(None, description="Nama lengkap user")
    role: str = Field(..., description="Role user (student/instructor)")
    login_time: datetime = Field(default_factory=datetime.utcnow, description="Waktu login")
    ip_address: Optional[str] = Field(None, description="IP address (opsional)")
    
    class Config:
        json_schema_extra = {
            "example": {
                "user_id": "abc123xyz",
                "email": "student@example.com",
                "full_name": "Ahmad Rizki",
                "role": "student",
                "login_time": "2025-11-18T10:30:00Z",
                "ip_address": "192.168.1.1"
            }
        }