from typing import List, Optional
import os
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    PROJECT_NAME: str = "FieldOps AI"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api/v1"
    ENVIRONMENT: str = "development"
    DEBUG: bool = True
    
    # Security
    SECRET_KEY: str = "fieldops-ai-secure-dev-secret-key-change-in-prod-2026"
    API_KEY: str = "fieldops-dev-key-12345"
    ALLOWED_ORIGINS: List[str] = ["*"]
    
    # Database
    DATABASE_URL: str = "sqlite:///./data/fieldops.db"
    
    # File Storage
    UPLOAD_DIR: str = "./data/uploads"
    MAX_UPLOAD_SIZE_BYTES: int = 25 * 1024 * 1024  # 25 MB
    ALLOWED_EXTENSIONS: List[str] = [".pdf", ".docx", ".csv", ".json", ".txt"]
    
    # AI Model Settings
    DEFAULT_PROVIDER: str = "deterministic"  # options: deterministic, ollama, openai, gemini
    DEFAULT_MODEL: str = "fieldops-reasoner-v1"
    OLLAMA_BASE_URL: str = "http://localhost:11434"
    OPENAI_API_KEY: Optional[str] = None
    GEMINI_API_KEY: Optional[str] = None
    
    # RAG Settings
    CHUNK_SIZE: int = 500
    CHUNK_OVERLAP: int = 50
    HYBRID_RRF_K: int = 60
    TOP_K_RETRIEVAL: int = 5
    
    # Human Review & Escalation Thresholds
    CONFIDENCE_THRESHOLD: float = 0.85
    HIGH_VALUE_THRESHOLD: float = 10000.0
    
    # Mock ERP / External System Settings
    MOCK_ERP_BASE_URL: str = "http://localhost:8000/api/v1/mock-erp"
    MOCK_ERP_API_KEY: str = "erp-secret-key-999"

    class Config:
        env_file = ".env"
        extra = "allow"

settings = Settings()
