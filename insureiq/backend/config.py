"""Centralized configuration for InsureIQ unified backend."""

from __future__ import annotations

from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict

ROOT_DIR = Path(__file__).resolve().parent.parent
BACKEND_DIR = Path(__file__).resolve().parent


class Settings(BaseSettings):
    app_name: str = "InsureIQ Enterprise Commercial Insurance Platform"
    app_version: str = "1.0.0"
    api_prefix: str = "/api/v1"
    environment: str = "development"

    # Security
    jwt_secret: str = "insureiq-dev-secret-change-in-production"
    token_ttl_minutes: int = 720
    cors_origins: str = "http://localhost:3000,http://127.0.0.1:3000"

    # Database (SQLite zero-config local default; switchable to PostgreSQL+pgvector)
    database_url: str = f"sqlite:///{(BACKEND_DIR / 'insureiq_local.db').as_posix()}"

    # Storage
    storage_dir: Path = BACKEND_DIR / "storage"
    character_data_dir: Path = ROOT_DIR / "character-data"

    # Local-first AI (Ollama default; Gemini optional)
    ai_provider: str = "ollama"
    ollama_base_url: str = "http://localhost:11434"
    ollama_model: str = "llama3.1:8b"
    gemini_api_key: str = ""
    gemini_model: str = "gemini-2.0-flash"

    # Optional Redis & S3/MinIO
    redis_url: str = ""
    s3_endpoint: str = ""
    s3_bucket: str = "insureiq-documents"

    model_config = SettingsConfigDict(
        env_file=str(ROOT_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )


settings = Settings()
settings.storage_dir.mkdir(parents=True, exist_ok=True)
