from datetime import datetime
import hashlib
from pathlib import Path
import uuid
from flask import Blueprint, current_app, g, jsonify, request, send_from_directory
from werkzeug.utils import secure_filename
from app.models import Evidence, Report, db, utc_now
from app.repositories.report_repo import log_timeline_event, refresh_report_completeness
from app.services.auth_service import require_auth

evidence_bp = Blueprint("evidence", __name__, url_prefix="/api")

VALID_CATEGORIES = {"wide", "closeup", "boundary"}


def _detect_image_mime(raw: bytes) -> str | None:
    if raw.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png"
    if raw.startswith(b"\xff\xd8\xff"):
        return "image/jpeg"
    if raw.startswith(b"RIFF") and raw[8:12] == b"WEBP":
        return "image/webp"
    return None


@evidence_bp.post("/reports/<report_id>/evidence")
@require_auth
def upload_evidence(report_id: str):
    report = Report.query.filter_by(id=report_id).first()
    if not report:
        return jsonify({"error": "Report not found", "code": "NOT_FOUND"}), 404
    if report.user_id != g.current_user.id:
        return jsonify({"error": "Access denied", "code": "FORBIDDEN"}), 403

    category = (request.form.get("category") or "").strip().lower()
    if category not in VALID_CATEGORIES:
        return (
            jsonify(
                {
                    "error": "Category must be one of: wide, closeup, boundary.",
                    "code": "INVALID_CATEGORY",
                }
            ),
            400,
        )

    if "file" not in request.files:
        return jsonify({"error": "Photograph file is required.", "code": "FILE_REQUIRED"}), 400

    file = request.files["file"]
    if not file or not file.filename:
        return jsonify({"error": "Empty filename.", "code": "EMPTY_FILENAME"}), 400

    raw = file.read()
    if not raw:
        return jsonify({"error": "Uploaded file is empty.", "code": "EMPTY_FILE"}), 400

    if len(raw) > current_app.config["MAX_CONTENT_LENGTH"]:
        return jsonify({"error": "File exceeds size limit.", "code": "FILE_TOO_LARGE"}), 413

    detected_mime = _detect_image_mime(raw)
    if not detected_mime:
        return (
            jsonify(
                {
                    "error": "Only valid PNG, JPEG, or WebP images are accepted.",
                    "code": "UNSUPPORTED_MEDIA_TYPE",
                }
            ),
            400,
        )

    ext = "png" if detected_mime == "image/png" else "webp" if detected_mime == "image/webp" else "jpg"
    safe_orig = secure_filename(file.filename) or f"{category}.{ext}"
    stored_name = f"{report.id}_{category}_{uuid.uuid4().hex[:10]}.{ext}"

    upload_dir = Path(current_app.config["UPLOAD_FOLDER"])
    upload_dir.mkdir(parents=True, exist_ok=True)
    (upload_dir / stored_name).write_bytes(raw)

    lat = None
    lng = None
    if request.form.get("latitude") and request.form.get("longitude"):
        try:
            lat = float(request.form["latitude"])
            lng = float(request.form["longitude"])
            if not (-90 <= lat <= 90 and -180 <= lng <= 180):
                lat, lng = None, None
        except ValueError:
            lat, lng = None, None

    captured_at = utc_now()
    if request.form.get("captured_at"):
        try:
            captured_at = datetime.fromisoformat(
                request.form["captured_at"].replace("Z", "+00:00")
            )
        except ValueError:
            pass

    # Replace existing photo in same category if requested (retake)
    replace_existing = request.form.get("replace", "true").lower() == "true"
    if replace_existing:
        existing_same = Evidence.query.filter_by(report_id=report.id, category=category).all()
        for old in existing_same:
            old_path = upload_dir / old.file_path
            if old_path.exists() and not old.file_path.startswith("demo_"):
                old_path.unlink(missing_ok=True)
            db.session.delete(old)

    sha256_hex = hashlib.sha256(raw).hexdigest()
    evidence = Evidence(
        report_id=report.id,
        category=category,
        file_path=stored_name,
        original_filename=safe_orig,
        mime_type=detected_mime,
        file_size=len(raw),
        sha256_hash=sha256_hex,
        latitude=lat,
        longitude=lng,
        captured_at=captured_at,
    )
    db.session.add(evidence)

    if lat is not None and lng is not None and report.latitude is None:
        report.latitude = lat
        report.longitude = lng
        report.location_source = request.form.get("location_source", "device_gps")

    db.session.flush()
    comp = refresh_report_completeness(report)

    log_timeline_event(
        report_id=report.id,
        event_type="PHOTO_CAPTURED",
        title=f"{category.title()} Photograph Captured",
        description=f"Attached {category} evidence ({safe_orig}, SHA-256 {sha256_hex[:12]}...).",
        status="completed",
        related_evidence_id=evidence.id,
        metadata={"category": category, "latitude": lat, "longitude": lng},
    )

    db.session.commit()
    return (
        jsonify(
            {
                "evidence": evidence.to_dict(),
                "completeness": comp,
                "report": report.to_dict(include_relations=True),
            }
        ),
        201,
    )


@evidence_bp.get("/reports/<report_id>/evidence")
@require_auth
def list_evidence(report_id: str):
    report = Report.query.filter_by(id=report_id).first()
    if not report:
        return jsonify({"error": "Report not found", "code": "NOT_FOUND"}), 404
    if report.user_id != g.current_user.id:
        return jsonify({"error": "Access denied", "code": "FORBIDDEN"}), 403

    return jsonify({"evidence": [e.to_dict() for e in report.evidence]})


@evidence_bp.delete("/reports/<report_id>/evidence/<evidence_id>")
@require_auth
def delete_evidence(report_id: str, evidence_id: str):
    report = Report.query.filter_by(id=report_id).first()
    if not report:
        return jsonify({"error": "Report not found", "code": "NOT_FOUND"}), 404
    if report.user_id != g.current_user.id:
        return jsonify({"error": "Access denied", "code": "FORBIDDEN"}), 403

    ev = Evidence.query.filter_by(id=evidence_id, report_id=report.id).first()
    if not ev:
        return jsonify({"error": "Evidence not found", "code": "NOT_FOUND"}), 404

    upload_dir = Path(current_app.config["UPLOAD_FOLDER"])
    file_path = upload_dir / ev.file_path
    if file_path.exists() and not ev.file_path.startswith("demo_"):
        file_path.unlink(missing_ok=True)

    category = ev.category
    db.session.delete(ev)
    db.session.flush()
    comp = refresh_report_completeness(report)

    log_timeline_event(
        report_id=report.id,
        event_type="PHOTO_REMOVED",
        title=f"{category.title()} Photograph Removed",
        description=f"Farmer removed {category} photograph to retake or replace.",
        status="info",
    )
    db.session.commit()
    return jsonify({"deleted": True, "completeness": comp, "report": report.to_dict(include_relations=True)})


@evidence_bp.get("/evidence/file/<path:filename>")
def serve_evidence_file(filename: str):
    safe_name = Path(filename).name
    if safe_name != filename or ".." in filename:
        return jsonify({"error": "Invalid filename", "code": "INVALID_FILENAME"}), 400
    upload_dir = Path(current_app.config["UPLOAD_FOLDER"])
    target = upload_dir / safe_name
    if not target.exists():
        return jsonify({"error": "File not found", "code": "NOT_FOUND"}), 404
    return send_from_directory(str(upload_dir), safe_name)
