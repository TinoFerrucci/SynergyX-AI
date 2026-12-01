import os
from pathlib import Path

from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parent.parent
DEFAULT_DB_PATH = BACKEND_DIR / "synergyx.db"
DEFAULT_OPENAI_MODEL = "gpt-4.1-mini"
DEFAULT_OPENAI_EMBEDDING_MODEL = "text-embedding-3-small"
DEFAULT_CORS_ORIGINS = "http://localhost:5173,http://localhost:3000"

load_dotenv(BACKEND_DIR / ".env")
load_dotenv()


def get_openai_model() -> str:
    value = os.getenv("OPENAI_MODEL", "").strip()
    return value or DEFAULT_OPENAI_MODEL


def get_openai_embedding_model() -> str:
    value = os.getenv("OPENAI_EMBEDDING_MODEL", "").strip()
    return value or DEFAULT_OPENAI_EMBEDDING_MODEL


def get_database_url() -> str:
    value = os.getenv("DATABASE_URL", "").strip()
    if value:
        return value
    return f"sqlite:///{DEFAULT_DB_PATH.as_posix()}"


def get_cors_origins() -> list[str]:
    raw = os.getenv("CORS_ORIGINS", "").strip() or DEFAULT_CORS_ORIGINS
    origins = [origin.strip() for origin in raw.split(",") if origin.strip()]
    return origins or [origin.strip() for origin in DEFAULT_CORS_ORIGINS.split(",")]
