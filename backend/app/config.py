import os
import secrets
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent


def _resolve_secret_key() -> str:
    env_secret = os.environ.get("SECRET_KEY", "").strip()
    if env_secret:
        return env_secret

    # Persist an ephemeral runtime secret on disk so multiple processes/restarts
    # share one signing key without ever hardcoding a secret in source control.
    db_url = os.environ.get("DATABASE_URL", "")
    if db_url.startswith("sqlite:////"):
        secret_dir = Path("/" + db_url[len("sqlite:////") :]).parent
    else:
        secret_dir = BASE_DIR
    secret_file = secret_dir / ".runtime_secret"
    try:
        secret_dir.mkdir(parents=True, exist_ok=True)
        if secret_file.exists():
            stored = secret_file.read_text(encoding="utf-8").strip()
            if stored:
                return stored
        generated = secrets.token_hex(32)
        try:
            with secret_file.open("x", encoding="utf-8") as fh:
                fh.write(generated)
            return generated
        except FileExistsError:
            stored = secret_file.read_text(encoding="utf-8").strip()
            if stored:
                return stored
            return generated
    except OSError:
        return secrets.token_hex(32)


class Config:
    SECRET_KEY = _resolve_secret_key()
    SQLALCHEMY_DATABASE_URI = os.environ.get(
        "DATABASE_URL", f"sqlite:///{BASE_DIR / 'fasalproof.db'}"
    )
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    UPLOAD_FOLDER = os.environ.get("UPLOAD_FOLDER", str(BASE_DIR / "uploads"))
    SEED_ASSETS_FOLDER = str(BASE_DIR / "seed_assets")
    MAX_CONTENT_LENGTH = int(os.environ.get("MAX_CONTENT_LENGTH_MB", "10")) * 1024 * 1024
    CORS_ORIGINS = [
        origin.strip().rstrip("/")
        for origin in os.environ.get(
            "CORS_ORIGINS",
            "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,http://127.0.0.1:4173,http://localhost:3000",
        ).split(",")
        if origin.strip().rstrip("/")
    ]
    AI_PROVIDER = os.environ.get("AI_PROVIDER", "none")
    ALLOWED_IMAGE_EXTENSIONS = {"png", "jpg", "jpeg", "webp"}
    ALLOWED_IMAGE_MIMES = {"image/png", "image/jpeg", "image/webp"}
