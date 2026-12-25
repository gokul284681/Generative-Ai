from pathlib import Path
from typing import Literal

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    APP_NAME: str = "InsureIQ"
    APP_VERSION: str = "0.1.0"
    ENVIRONMENT: Literal["development", "testing", "production"] = "development"
    DEBUG: bool = True

    # Security & Auth
    SECRET_KEY: str = "insureiq-insecure-dev-secret-key-must-change-in-prod-32bytes-min"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 120
    ALGORITHM: str = "HS256"
    ENABLE_DEMO_LOGIN: bool = True

    # Database
    DATABASE_URL: str = "sqlite:///./insureiq.db"
    POSTGRES_DATABASE_URL: str = "postgresql+psycopg2://postgres:postgres@localhost:5432/insureiq"
    USE_SQLITE_FALLBACK: bool = True

    # LLM & AI Gateway (Local-First Zero-Cost Mandate)
    LLM_PROVIDER: Literal["demo", "fake", "ollama"] = "ollama"
    OLLAMA_BASE_URL: str = "http://localhost:11434"
    OLLAMA_MODEL: str = "llama3.2:1b"
    OLLAMA_EMBEDDING_MODEL: str = "nomic-embed-text"
    LLM_API_KEY: str | None = None  # Local Ollama requires NO API KEY
    HOSTED_PROVIDER_ENABLED: bool = False  # Disabled by default; zero external costs
    EMBEDDING_PROVIDER: Literal["local", "fake", "ollama"] = "local"
    EMBEDDING_MODEL: str = "all-MiniLM-L6-v2"
    EMBEDDING_DIMENSION: int = 384

    # File Ingestion Constraints
    MAX_FILE_SIZE_BYTES: int = 20 * 1024 * 1024  # 20 MB
    MAX_PDF_PAGES: int = 60
    ALLOWED_EXTENSIONS: list[str] = [".pdf", ".xlsx", ".csv"]

    # Storage Paths
    BASE_DIR: Path = Path(__file__).resolve().parent.parent.parent
    STORAGE_DIR: Path = BASE_DIR / "data" / "storage"
    SYNTHETIC_DATA_DIR: Path = BASE_DIR / "data" / "synthetic"
    ARTIFACTS_DIR: Path = BASE_DIR / "artifacts" / "stakeholder_demo"


settings = Settings()

# Ensure directories exist
settings.STORAGE_DIR.mkdir(parents=True, exist_ok=True)
settings.SYNTHETIC_DATA_DIR.mkdir(parents=True, exist_ok=True)
settings.ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)
