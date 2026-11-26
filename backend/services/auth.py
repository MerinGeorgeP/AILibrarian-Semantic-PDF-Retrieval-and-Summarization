"""Authentication, JWT tokens, and user storage management."""

import hashlib
import os
import pickle
import time
from pathlib import Path
from typing import Optional, Dict, Tuple, Any
import jwt

# Root directory detection: preserve existing users directory
BACKEND_DIR = Path(__file__).resolve().parent.parent
PROJECT_ROOT = BACKEND_DIR.parent
USERS_DIR = os.environ.get("USERS_DIR", str(PROJECT_ROOT / "users"))
USERS_DB = os.path.join(USERS_DIR, "users_db.pkl")

SECRET_KEY = os.environ.get("JWT_SECRET_KEY", "ai-librarian-super-secret-key-2026")
ALGORITHM = "HS256"
TOKEN_EXPIRE_SECONDS = 60 * 60 * 24 * 7  # 7 days

os.makedirs(USERS_DIR, exist_ok=True)


def _load_users_db() -> Dict[str, str]:
    if os.path.exists(USERS_DB):
        try:
            with open(USERS_DB, "rb") as f:
                return pickle.load(f)
        except Exception:
            return {}
    return {}


def _save_users_db(users_db: Dict[str, str]) -> None:
    with open(USERS_DB, "wb") as f:
        pickle.dump(users_db, f)


def hash_password(password: str) -> str:
    return hashlib.sha256(password.encode("utf-8")).hexdigest()


def verify_password(password: str, hashed: str) -> bool:
    return hash_password(password) == hashed


def create_access_token(username: str) -> str:
    payload = {
        "sub": username,
        "exp": int(time.time()) + TOKEN_EXPIRE_SECONDS,
        "iat": int(time.time()),
    }
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)


def decode_access_token(token: str) -> Optional[str]:
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return payload.get("sub")
    except (jwt.PyJWTError, Exception):
        return None


def signup(username: str, password: str) -> Tuple[bool, str, Optional[str]]:
    """Register a new user. Returns (success, message, token)."""
    username = username.strip()
    if not username or not password:
        return False, "Username and password cannot be empty.", None

    users_db = _load_users_db()
    if username in users_db:
        return False, "Username already exists. Please pick another.", None

    users_db[username] = hash_password(password)
    _save_users_db(users_db)

    # Initialize user directories
    paths = get_user_paths(username)
    os.makedirs(paths["UPLOAD_DIR"], exist_ok=True)

    token = create_access_token(username)
    return True, f"Welcome to AI Librarian, {username}!", token


def login(username: str, password: str) -> Tuple[bool, str, Optional[str]]:
    """Authenticate existing user. Returns (success, message, token)."""
    username = username.strip()
    if not username or not password:
        return False, "Username and password cannot be empty.", None

    users_db = _load_users_db()
    if username not in users_db:
        return False, "User not found. Please sign up first.", None

    if not verify_password(password, users_db[username]):
        return False, "Incorrect password. Please try again.", None

    # Ensure user directories exist
    paths = get_user_paths(username)
    os.makedirs(paths["UPLOAD_DIR"], exist_ok=True)

    token = create_access_token(username)
    return True, f"Logged in as {username}", token


def get_user_paths(username: str) -> Dict[str, str]:
    user_dir = os.path.join(USERS_DIR, username)
    os.makedirs(user_dir, exist_ok=True)
    return {
        "UPLOAD_DIR": os.path.join(user_dir, "uploaded_pdfs"),
        "INDEX_PATH": os.path.join(user_dir, "faiss_index.index"),
        "DOC_CHUNKS_PATH": os.path.join(user_dir, "doc_chunks.pkl"),
    }
