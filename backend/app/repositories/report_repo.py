"""Clean repository layer for Report persistence, ownership checks, and TimelineEvents."""

import json
from typing import List, Optional
from app.models import Report, TimelineEvent, db, utc_now
from app.services.validation_service import evaluate_report_completeness


def log_timeline_event(
    report_id: str,
    event_type: str,
    title: str,
    description: str,
    status: str = "completed",
    related_evidence_id: Optional[str] = None,
    metadata: Optional[dict] = None,
    timestamp=None,
) -> TimelineEvent:
    event = TimelineEvent(
        report_id=report_id,
        event_type=event_type,
        title=title,
        description=description,
        status=status,
        related_evidence_id=related_evidence_id,
        timestamp=timestamp or utc_now(),
        metadata_json=json.dumps(metadata or {}),
    )
    db.session.add(event)
    return event


def refresh_report_completeness(report: Report) -> dict:
    result = evaluate_report_completeness(report)
    report.completeness_score = result["score"]
    report.completeness_total = result["total"]
    return result


def get_owned_report(report_id: str, user_id: str) -> Optional[Report]:
    report = Report.query.filter_by(id=report_id, user_id=user_id).first()
    return report


def list_user_reports(
    user_id: str,
    search: Optional[str] = None,
    status: Optional[str] = None,
    crop: Optional[str] = None,
    sort_by: str = "updated_desc",
) -> List[Report]:
    query = Report.query.filter_by(user_id=user_id)

    if status and status != "ALL":
        query = query.filter(Report.status == status)
    if crop and crop != "ALL":
        query = query.filter(Report.crop.ilike(f"%{crop}%"))
    if search:
        term = f"%{search.strip()}%"
        query = query.filter(
            db.or_(
                Report.id.ilike(term),
                Report.crop.ilike(term),
                Report.village.ilike(term),
                Report.district.ilike(term),
                Report.farmer_name.ilike(term),
            )
        )

    if sort_by == "date_asc":
        query = query.order_by(Report.incident_date.asc().nullslast())
    elif sort_by == "date_desc":
        query = query.order_by(Report.incident_date.desc().nullslast())
    elif sort_by == "completeness_desc":
        query = query.order_by(Report.completeness_score.desc())
    else:
        query = query.order_by(Report.updated_at.desc())

    return query.all()
