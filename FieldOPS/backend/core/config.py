import os
from pathlib import Path
from typing import List
from pydantic_settings import BaseSettings

BASE_DIR = Path(__file__).resolve().parent.parent.parent
DATA_DIR = BASE_DIR / "data"
UPLOAD_DIR = DATA_DIR / "uploads"
SYNTHETIC_DIR = DATA_DIR / "synthetic"
REPORTS_DIR = DATA_DIR / "reports"

UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
SYNTHETIC_DIR.mkdir(parents=True, exist_ok=True)
REPORTS_DIR.mkdir(parents=True, exist_ok=True)

class Settings(BaseSettings):
    PROJECT_NAME: str = "FieldOps AI"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api/v1"
    
    # Database
    DATABASE_URL: str = os.getenv("DATABASE_URL", f"sqlite:///{BASE_DIR}/fieldops.db")
    
    # Security
    SECRET_KEY: str = os.getenv("SECRET_KEY", "fieldops-super-secure-production-key-9284918237")
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24
    ALLOWED_ORIGINS: List[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "*"
    ]
    
    # Model Provider Config
    DEFAULT_MODEL_PROVIDER: str = os.getenv("DEFAULT_MODEL_PROVIDER", "deterministic-engine")
    DEFAULT_MODEL_NAME: str = os.getenv("DEFAULT_MODEL_NAME", "fieldops-agent-v1")
    FALLBACK_MODEL_NAME: str = os.getenv("FALLBACK_MODEL_NAME", "gpt-4o-mini")
    
    # RAG Configuration
    EMBEDDING_DIMENSIONS: int = 384
    RRF_K_CONSTANT: int = 60
    TOP_K_RETRIEVAL: int = 5
    CONFIDENCE_APPROVAL_THRESHOLD: float = 0.85
    
    # Directories
    UPLOAD_PATH: Path = UPLOAD_DIR
    SYNTHETIC_PATH: Path = SYNTHETIC_DIR
    REPORTS_PATH: Path = REPORTS_DIR

    class Config:
        case_sensitive = True
        extra = "allow"

settings = Settings()
