import re
from flask import Blueprint, g, jsonify, request
from app.models import User, db
from app.services.auth_service import issue_token, require_auth
from app.services.seed_service import DEMO_MOBILE

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")
users_bp = Blueprint("users", __name__, url_prefix="/api/users")

VALID_ROLES = {"farmer", "family_member", "krishi_sakhi"}
VALID_LANGUAGES = {"ta", "en"}


def _normalize_mobile(raw: str) -> str:
    digits = re.sub(r"\D", "", raw or "")
    if len(digits) == 12 and digits.startswith("91"):
        digits = digits[2:]
    return digits


@auth_bp.post("/demo-login")
def demo_login():
    """Authenticate either as the pre-seeded Demo Farmer or via simulated demo OTP.

    Never represents simulated OTP as real telecom or government KYC verification.
    """
    data = request.get_json(silent=True) or {}
    mode = data.get("mode", "demo_farmer")
    language = data.get("language", "ta")
    if language not in VALID_LANGUAGES:
        language = "ta"

    role = data.get("role", "farmer")
    if role not in VALID_ROLES:
        role = "farmer"

    if mode == "demo_farmer":
        user = User.query.filter_by(mobile=DEMO_MOBILE, is_demo=True).first()
        if not user:
            user = User(
                name="Demo Farmer",
                mobile=DEMO_MOBILE,
                role="farmer",
                language=language,
                is_demo=True,
            )
            db.session.add(user)
            db.session.commit()
        elif "language" in data and user.language != language:
            user.language = language
            db.session.commit()
        token = issue_token(user)
        return jsonify(
            {
                "token": token,
                "user": user.to_dict(),
                "auth_mode": "demonstration",
                "notice": "Signed into Demonstration Mode with sample Thiruvaiyaru paddy loss records.",
            }
        )

    # Simulated OTP mode for hackathon testing (no real SMS sent)
    mobile = _normalize_mobile(data.get("mobile", ""))
    otp = str(data.get("otp", "")).strip()
    name = (data.get("name") or "").strip()[:120] or "Farmer"

    if not re.match(r"^[6-9]\d{9}$", mobile):
        return (
            jsonify(
                {
                    "error": "Enter a valid 10-digit Indian mobile number.",
                    "code": "INVALID_MOBILE",
                }
            ),
            400,
        )

    if not re.match(r"^\d{6}$", otp):
        return (
            jsonify(
                {
                    "error": "Enter a 6-digit demo OTP (e.g. 123456).",
                    "code": "INVALID_OTP",
                }
            ),
            400,
        )

    # Keep demo account separate from real/OTP users
    if mobile == DEMO_MOBILE:
        return (
            jsonify(
                {
                    "error": "This number is reserved for the Demo Farmer profile. Use Demo Login or another mobile number.",
                    "code": "RESERVED_DEMO_MOBILE",
                }
            ),
            400,
        )

    user = User.query.filter_by(mobile=mobile).first()
    if not user:
        user = User(
            name=name,
            mobile=mobile,
            role=role,
            language=language,
            is_demo=False,
        )
        db.session.add(user)
    else:
        if data.get("name"):
            user.name = name
        if data.get("role") in VALID_ROLES:
            user.role = data["role"]
        if data.get("language") in VALID_LANGUAGES:
            user.language = data["language"]

    db.session.commit()
    token = issue_token(user)
    return jsonify(
        {
            "token": token,
            "user": user.to_dict(),
            "auth_mode": "simulated_otp",
            "notice": "Authenticated using simulated hackathon OTP (no SMS verification performed).",
        }
    )


@users_bp.get("/me")
@require_auth
def get_me():
    return jsonify({"user": g.current_user.to_dict()})


@users_bp.put("/me")
@require_auth
def update_me():
    data = request.get_json(silent=True) or {}
    user = g.current_user

    if "name" in data and isinstance(data["name"], str):
        cleaned_name = data["name"].strip()[:120]
        if cleaned_name:
            user.name = cleaned_name

    if "role" in data:
        if data["role"] not in VALID_ROLES:
            return jsonify({"error": "Invalid user role", "code": "INVALID_ROLE"}), 400
        user.role = data["role"]

    if "language" in data:
        if data["language"] not in VALID_LANGUAGES:
            return jsonify({"error": "Unsupported language", "code": "INVALID_LANGUAGE"}), 400
        user.language = data["language"]

    db.session.commit()
    return jsonify({"user": user.to_dict()})
