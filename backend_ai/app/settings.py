from pydantic_settings import BaseSettings
from typing import Optional

class Settings(BaseSettings):
    FIREBASE_KEY_PATH: Optional[str] = None
    FIREBASE_WEB_API_KEY: Optional[str] = None

    class Config:
        env_file = ".env"

settings = Settings()
