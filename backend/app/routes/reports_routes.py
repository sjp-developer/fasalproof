from datetime import datetime, timezone
import json
import re
from flask import Blueprint, current_app, g, jsonify, make_response, request
from app.models import Report, SubmissionRecord, db, utc_now
from app.repositories.report_repo import (
    get_owned_report,
    list_user_reports,
    log_timeline_event,
    refresh_report_completeness,
)
from app.services.auth_service import require_auth
from app.services.pdf_service import build_report_pdf_bytes
from app.services.validation_service import evaluate_report_completeness

reports_bp = Blueprint("reports", __name__, url_prefix="/api/reports")

ALLOWED_STATUSES = {
    "DRAFT",
    "READY_FOR_REPORTING",
    "SUBMISSION_ATTEMPTED",
    "ACKNOWLEDGED",
}

EDITABLE_FIELDS = {
    "farmer_name",
    "mobile",
    "crop",
    "damage_type",
    "acres",
    "incident_date",
    "incident_time",
    "village",
    "district",
    "survey_number",
    "policy_number",
    "latitude",
    "longitude",
    "location_source",
    "report_summary",
}


def _sanitize_str(val, max_len: int = 120):
    if val is None:
        return None
    text = str(val).strip()
    return text[:max_len] if text else None


def _apply_report_fields(report: Report, data: dict) -> list[str]:
    errors = []
    for field in EDITABLE_FIELDS:
        if field not in data:
            continue
        val = data[field]
        if field == "acres":
            if val in (None, ""):
                report.acres = None
            else:
                try:
                    num = float(val)
                    if num <= 0 or num > 500:
                        errors.append("acres must be between 0.01 and 500.")
                    else:
                        report.acres = num
                except (TypeError, ValueError):
                    errors.append("acres must be a valid number.")
        elif field in ("latitude", "longitude"):
            if val in (None, ""):
                setattr(report, field, None)
            else:
                try:
                    coord = float(val)
                    bound = 90 if field == "latitude" else 180
                    if not (-bound <= coord <= bound):
                        errors.append(f"{field} is out of valid bounds.")
                    else:
                        setattr(report, field, coord)
                except (TypeError, ValueError):
                    errors.append(f"{field} must be a valid coordinate.")
        elif field == "mobile":
            if val in (None, ""):
                report.mobile = None
            else:
                digits = re.sub(r"\D", "", str(val))
                if len(digits) == 12 and digits.startswith("91"):
                    digits = digits[2:]
                if not re.match(r"^[6-9]\d{9}$", digits):
                    errors.append("mobile must be a valid 10-digit Indian mobile number.")
                else:
                    report.mobile = digits
        elif field == "incident_date":
            if val in (None, ""):
                report.incident_date = None
            else:
                ds = str(val).strip()
                try:
                    datetime.strptime(ds, "%Y-%m-%d")
                    report.incident_date = ds
                except ValueError:
                    errors.append("incident_date must be YYYY-MM-DD.")
        elif field == "report_summary":
            report.report_summary = _sanitize_str(val, max_len=1500)
        else:
            setattr(report, field, _sanitize_str(val, max_len=120))

    if "conversation_state" in data and data["conversation_state"] is not None:
        report.conversation_state_json = json.dumps(data["conversation_state"])

    return errors


@reports_bp.post("")
@require_auth
def create_report():
    data = request.get_json(silent=True) or {}
    user = g.current_user

    report = Report(
        user_id=user.id,
        farmer_name=_sanitize_str(data.get("farmer_name")) or user.name,
        mobile=_sanitize_str(data.get("mobile")) or user.mobile,
        status="DRAFT",
        is_demo=bool(user.is_demo),
    )

    # Allow optional client-supplied created_at for offline-first timestamp preservation
    if data.get("created_at"):
        try:
            report.created_at = datetime.fromisoformat(
                str(data["created_at"]).replace("Z", "+00:00")
            )
        except ValueError:
            pass

    errors = _apply_report_fields(report, data)
    if errors:
        return jsonify({"error": "; ".join(errors), "code": "VALIDATION_ERROR"}), 400

    db.session.add(report)
    db.session.flush()
    comp = refresh_report_completeness(report)

    log_timeline_event(
        report_id=report.id,
        event_type="REPORT_INITIATED",
        title="Report Initiated",
        description="Crop-loss documentation started.",
        status="completed",
        metadata={"source": data.get("source", "web")},
    )
    if any(
        getattr(report, f)
        for f in ("crop", "damage_type", "acres", "village", "incident_date")
    ):
        log_timeline_event(
            report_id=report.id,
            event_type="VOICE_DETAILS_CAPTURED",
            title="Initial Incident Details Saved",
            description="Initial crop-loss details saved to draft report.",
            status="completed",
        )

    db.session.commit()
    return (
        jsonify({"report": report.to_dict(include_relations=True), "completeness": comp}),
        201,
    )


@reports_bp.get("")
@require_auth
def get_reports():
    user = g.current_user
    search = request.args.get("search")
    status = request.args.get("status")
    crop = request.args.get("crop")
    sort_by = request.args.get("sort", "updated_desc")

    reports = list_user_reports(
        user_id=user.id, search=search, status=status, crop=crop, sort_by=sort_by
    )
    return jsonify({"reports": [r.to_dict() for r in reports]})


@reports_bp.get("/<report_id>")
@require_auth
def get_report(report_id: str):
    report = Report.query.filter_by(id=report_id).first()
    if not report:
        return jsonify({"error": "Report not found", "code": "NOT_FOUND"}), 404
    if report.user_id != g.current_user.id:
        return jsonify({"error": "Access denied", "code": "FORBIDDEN"}), 403

    completeness = evaluate_report_completeness(report)
    return jsonify(
        {
            "report": report.to_dict(include_relations=True),
            "completeness": completeness,
        }
    )


@reports_bp.put("/<report_id>")
@require_auth
def update_report(report_id: str):
    report = Report.query.filter_by(id=report_id).first()
    if not report:
        return jsonify({"error": "Report not found", "code": "NOT_FOUND"}), 404
    if report.user_id != g.current_user.id:
        return jsonify({"error": "Access denied", "code": "FORBIDDEN"}), 403

    data = request.get_json(silent=True) or {}

    # Conflict check for offline sync when client passes base_updated_at
    base_updated_at = data.get("base_updated_at")
    force_overwrite = bool(data.get("force_overwrite", False))
    if base_updated_at and not force_overwrite and report.updated_at:
        try:
            client_base = datetime.fromisoformat(str(base_updated_at).replace("Z", "+00:00"))
            server_ts = (
                report.updated_at
                if report.updated_at.tzinfo
                else report.updated_at.replace(tzinfo=timezone.utc)
            )
            if server_ts > client_base:
                return (
                    jsonify(
                        {
                            "error": "Server copy is newer than offline base timestamp.",
                            "code": "SYNC_CONFLICT",
                            "server_report": report.to_dict(include_relations=True),
                        }
                    ),
                    409,
                )
        except ValueError:
            pass

    errors = _apply_report_fields(report, data)
    if errors:
        return jsonify({"error": "; ".join(errors), "code": "VALIDATION_ERROR"}), 400

    if "status" in data and data["status"] in ALLOWED_STATUSES:
        report.status = data["status"]

    comp = refresh_report_completeness(report)

    event_type = data.get("timeline_event_type")
    if event_type == "VOICE_DETAILS_CAPTURED":
        log_timeline_event(
            report_id=report.id,
            event_type="VOICE_DETAILS_CAPTURED",
            title="Voice Details Captured",
            description="Crop-loss details captured via assistant conversation.",
            status="completed",
        )
    elif event_type == "FARMER_DETAILS_CONFIRMED":
        log_timeline_event(
            report_id=report.id,
            event_type="FARMER_DETAILS_CONFIRMED",
            title="Farmer Details Confirmed",
            description="Farmer reviewed and confirmed incident details.",
            status="completed",
        )
    elif event_type == "SUBMISSION_GUIDANCE_OPENED":
        log_timeline_event(
            report_id=report.id,
            event_type="SUBMISSION_GUIDANCE_OPENED",
            title="Submission Guidance Opened",
            description="Viewed official PMFBY 14447 and reporting instructions.",
            status="completed",
        )

    db.session.commit()
    return jsonify(
        {
            "report": report.to_dict(include_relations=True),
            "completeness": comp,
        }
    )


@reports_bp.post("/<report_id>/validate")
@require_auth
def validate_report(report_id: str):
    report = Report.query.filter_by(id=report_id).first()
    if not report:
        return jsonify({"error": "Report not found", "code": "NOT_FOUND"}), 404
    if report.user_id != g.current_user.id:
        return jsonify({"error": "Access denied", "code": "FORBIDDEN"}), 403

    comp = refresh_report_completeness(report)
    log_timeline_event(
        report_id=report.id,
        event_type="EVIDENCE_VERIFIED",
        title="Evidence Completeness Checked",
        description=f"Completeness evaluated at {comp['score']}/{comp['total']}.",
        status="completed" if comp["ready_for_reporting"] else "warning",
        metadata={"score": comp["score"], "total": comp["total"]},
    )
    db.session.commit()
    return jsonify({"completeness": comp, "report": report.to_dict()})


@reports_bp.post("/<report_id>/generate")
@require_auth
def generate_report(report_id: str):
    report = Report.query.filter_by(id=report_id).first()
    if not report:
        return jsonify({"error": "Report not found", "code": "NOT_FOUND"}), 404
    if report.user_id != g.current_user.id:
        return jsonify({"error": "Access denied", "code": "FORBIDDEN"}), 403

    data = request.get_json(silent=True) or {}
    errors = _apply_report_fields(report, data)
    if errors:
        return jsonify({"error": "; ".join(errors), "code": "VALIDATION_ERROR"}), 400

    comp = refresh_report_completeness(report)
    if not comp["ready_for_reporting"]:
        return (
            jsonify(
                {
                    "error": "Mandatory fields or required photographs are incomplete.",
                    "code": "INCOMPLETE_EVIDENCE",
                    "completeness": comp,
                }
            ),
            400,
        )

    report.status = (
        report.status
        if report.status in ("SUBMISSION_ATTEMPTED", "ACKNOWLEDGED")
        else "READY_FOR_REPORTING"
    )
    report.generated_at = utc_now()
    if not report.report_summary:
        report.report_summary = (
            f"{report.acres} acres of {report.crop} in {report.village}, {report.district} "
            f"affected by {report.damage_type} on {report.incident_date}."
        )

    log_timeline_event(
        report_id=report.id,
        event_type="REPORT_GENERATED",
        title="Structured Report Generated",
        description=f"Finalized report {report.id} ({comp['score']}/{comp['total']} complete). Ready for official submission.",
        status="completed",
    )
    db.session.commit()
    return jsonify(
        {
            "report": report.to_dict(include_relations=True),
            "completeness": comp,
            "pdf_url": f"/api/reports/{report.id}/pdf",
        }
    )


@reports_bp.get("/<report_id>/pdf")
@require_auth
def download_report_pdf(report_id: str):
    report = get_owned_report(report_id, g.current_user.id)
    if not report:
        return jsonify({"error": "Report not found or access denied", "code": "NOT_FOUND"}), 404

    pdf_bytes = build_report_pdf_bytes(report, current_app.config["UPLOAD_FOLDER"])
    resp = make_response(pdf_bytes)
    resp.headers["Content-Type"] = "application/pdf"
    resp.headers["Content-Disposition"] = f'attachment; filename="FasalProof-{report.id}.pdf"'
    return resp


@reports_bp.post("/<report_id>/submission-attempt")
@require_auth
def record_submission_attempt(report_id: str):
    report = Report.query.filter_by(id=report_id).first()
    if not report:
        return jsonify({"error": "Report not found", "code": "NOT_FOUND"}), 404
    if report.user_id != g.current_user.id:
        return jsonify({"error": "Access denied", "code": "FORBIDDEN"}), 403

    data = request.get_json(silent=True) or {}
    channel = _sanitize_str(data.get("channel"), max_len=80)
    if not channel:
        return jsonify({"error": "Reporting channel is required.", "code": "INVALID_CHANNEL"}), 400

    ticket_number = _sanitize_str(data.get("ticket_number"), max_len=100)
    notes = _sanitize_str(data.get("notes"), max_len=500)

    record = SubmissionRecord(
        report_id=report.id,
        channel=channel,
        ticket_number=ticket_number,
        acknowledgement_status="SUBMISSION_ATTEMPTED",
        notes=notes,
        user_confirmed_unverified=True,
    )
    db.session.add(record)

    if report.status != "ACKNOWLEDGED":
        report.status = "SUBMISSION_ATTEMPTED"

    log_timeline_event(
        report_id=report.id,
        event_type="REPORTING_ATTEMPT_RECORDED",
        title="Reporting Attempt Recorded",
        description=f"Farmer initiated reporting via {channel}"
        + (f" (User-entered ref: {ticket_number}, unverified)." if ticket_number else "."),
        status="completed",
        metadata={"channel": channel, "ticket_number": ticket_number, "verified": False},
    )
    db.session.commit()
    return jsonify({"submission": record.to_dict(), "report": report.to_dict(include_relations=True)}), 201


@reports_bp.post("/<report_id>/acknowledgement")
@require_auth
def record_acknowledgement(report_id: str):
    report = Report.query.filter_by(id=report_id).first()
    if not report:
        return jsonify({"error": "Report not found", "code": "NOT_FOUND"}), 404
    if report.user_id != g.current_user.id:
        return jsonify({"error": "Access denied", "code": "FORBIDDEN"}), 403

    data = request.get_json(silent=True) or {}
    ticket_number = _sanitize_str(data.get("ticket_number"), max_len=100)
    channel = _sanitize_str(data.get("channel"), max_len=80) or "PMFBY Helpline 14447"
    notes = _sanitize_str(data.get("notes"), max_len=500)

    if not ticket_number or len(ticket_number) < 4:
        return (
            jsonify(
                {
                    "error": "An acknowledgement or helpline ticket number (min 4 chars) is required.",
                    "code": "TICKET_REQUIRED",
                }
            ),
            400,
        )

    record = SubmissionRecord(
        report_id=report.id,
        channel=channel,
        ticket_number=ticket_number,
        acknowledgement_status="ACKNOWLEDGED",
        notes=notes,
        user_confirmed_unverified=True,
    )
    db.session.add(record)
    report.status = "ACKNOWLEDGED"

    log_timeline_event(
        report_id=report.id,
        event_type="ACKNOWLEDGEMENT_RECORDED",
        title="Acknowledgement Recorded (User-Entered)",
        description=f"Farmer recorded ticket/docket #{ticket_number} via {channel}. Note: user-entered, unverified by portal.",
        status="completed",
        metadata={"channel": channel, "ticket_number": ticket_number, "unverified_user_entry": True},
    )
    db.session.commit()
    return jsonify({"submission": record.to_dict(), "report": report.to_dict(include_relations=True)}), 201


@reports_bp.get("/<report_id>/timeline")
@require_auth
def get_timeline(report_id: str):
    report = Report.query.filter_by(id=report_id).first()
    if not report:
        return jsonify({"error": "Report not found", "code": "NOT_FOUND"}), 404
    if report.user_id != g.current_user.id:
        return jsonify({"error": "Access denied", "code": "FORBIDDEN"}), 403

    events = [e.to_dict() for e in report.timeline_events]
    return jsonify({"report_id": report.id, "events": events})
