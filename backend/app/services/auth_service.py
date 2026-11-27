from functools import wraps
from typing import Callable, Optional
from flask import current_app, g, jsonify, request
from itsdangerous import BadSignature, SignatureExpired, URLSafeTimedSerializer
from app.models import User, db

TOKEN_SALT = "fasalproof-session-v1"
TOKEN_MAX_AGE_SECONDS = 60 * 60 * 24 * 7  # 7 days


def _get_serializer() -> URLSafeTimedSerializer:
    return URLSafeTimedSerializer(current_app.config["SECRET_KEY"], salt=TOKEN_SALT)


def issue_token(user: User) -> str:
    serializer = _get_serializer()
    return serializer.dumps({"user_id": user.id, "is_demo": user.is_demo})


def verify_token(token: str) -> Optional[dict]:
    if not token:
        return None
    serializer = _get_serializer()
    try:
        return serializer.loads(token, max_age=TOKEN_MAX_AGE_SECONDS)
    except (BadSignature, SignatureExpired):
        return None


def extract_bearer_token() -> Optional[str]:
    auth_header = request.headers.get("Authorization", "")
    if auth_header.startswith("Bearer "):
        return auth_header[7:].strip()
    token_param = request.args.get("token")
    if token_param:
        return token_param.strip()
    return None


def get_current_user() -> Optional[User]:
    token = extract_bearer_token()
    if not token:
        return None
    payload = verify_token(token)
    if not payload or "user_id" not in payload:
        return None
    return db.session.get(User, payload["user_id"])


def require_auth(fn: Callable) -> Callable:
    @wraps(fn)
    def wrapper(*args, **kwargs):
        user = get_current_user()
        if not user:
            return (
                jsonify(
                    {
                        "error": "Authentication required",
                        "code": "UNAUTHORIZED",
                    }
                ),
                401,
            )
        g.current_user = user
        return fn(*args, **kwargs)

    return wrapper
