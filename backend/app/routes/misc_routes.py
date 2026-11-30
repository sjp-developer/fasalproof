import asyncio
from io import BytesIO
from flask import Blueprint, g, jsonify, make_response, request
from app.models import Report
from app.services.auth_service import require_auth
from app.services.nlu_service import parse_crop_loss_utterance

voice_bp = Blueprint("voice", __name__, url_prefix="/api/voice")
dashboard_bp = Blueprint("dashboard", __name__, url_prefix="/api/dashboard")
health_bp = Blueprint("health", __name__, url_prefix="/api")


@voice_bp.post("/parse")
def parse_utterance():
    data = request.get_json(silent=True) or {}
    text = (data.get("text") or "").strip()
    if not text:
        return jsonify({"error": "text is required", "code": "TEXT_REQUIRED"}), 400
    result = parse_crop_loss_utterance(text)
    return jsonify(result)


async def _synthesize_edge_tts(text: str, voice: str, rate_pct: str) -> bytes:
    import edge_tts

    communicate = edge_tts.Communicate(text=text, voice=voice, rate=rate_pct)
    buf = BytesIO()
    async for chunk in communicate.stream():
        if chunk.get("type") == "audio":
            buf.write(chunk["data"])
    return buf.getvalue()


@voice_bp.post("/tts")
def synthesize_speech():
    """Optional free neural TTS fallback (ta-IN-PallaviNeural / en-IN-NeerjaNeural).

    Used when a desktop browser (such as Windows Chrome) lacks a local Tamil
    SpeechSynthesis voice pack. Never requires paid API keys.
    """
    data = request.get_json(silent=True) or {}
    text = (data.get("text") or "").strip()
    lang = data.get("lang", "ta")
    if not text:
        return jsonify({"error": "text is required", "code": "TEXT_REQUIRED"}), 400
    text = text[:600]

    try:
        rate_float = float(data.get("rate", 0.95))
    except (TypeError, ValueError):
        rate_float = 0.95
    pct = max(-40, min(40, round((rate_float - 1.0) * 100)))
    rate_str = f"{pct:+d}%"
    voice_name = "ta-IN-PallaviNeural" if lang == "ta" else "en-IN-NeerjaNeural"

    try:
        audio_bytes = asyncio.run(_synthesize_edge_tts(text, voice_name, rate_str))
        if not audio_bytes:
            return jsonify({"error": "Empty TTS audio", "code": "TTS_UNAVAILABLE"}), 503
        resp = make_response(audio_bytes)
        resp.headers["Content-Type"] = "audio/mpeg"
        resp.headers["Cache-Control"] = "no-store"
        return resp
    except Exception:
        return (
            jsonify(
                {
                    "error": "Neural TTS service unavailable offline",
                    "code": "TTS_UNAVAILABLE",
                }
            ),
            503,
        )


@dashboard_bp.get("/stats")
@require_auth
def get_dashboard_stats():
    user = g.current_user
    reports = Report.query.filter_by(user_id=user.id).order_by(Report.updated_at.desc()).all()

    total_reports = len(reports)
    draft_reports = sum(1 for r in reports if r.status == "DRAFT")
    ready_reports = sum(1 for r in reports if r.status == "READY_FOR_REPORTING")
    attempted_reports = sum(1 for r in reports if r.status == "SUBMISSION_ATTEMPTED")
    acknowledged_reports = sum(1 for r in reports if r.status == "ACKNOWLEDGED")

    avg_completeness = (
        round(
            sum((r.completeness_score / max(r.completeness_total, 1)) * 100 for r in reports)
            / total_reports
        )
        if total_reports > 0
        else 0
    )

    return jsonify(
        {
            "is_demo": user.is_demo,
            "stats": {
                "total_reports": total_reports,
                "draft_reports": draft_reports,
                "ready_reports": ready_reports,
                "submission_attempted_reports": attempted_reports,
                "acknowledged_reports": acknowledged_reports,
                "average_completeness_pct": avg_completeness,
            },
            "recent_reports": [r.to_dict() for r in reports[:5]],
        }
    )


@health_bp.get("/health")
def health_check():
    return jsonify(
        {
            "status": "ok",
            "service": "fasalproof-backend",
            "ai_mode": "deterministic_rule_based",
        }
    )
