from datetime import datetime, timezone
import json
import uuid
from flask_sqlalchemy import SQLAlchemy

db = SQLAlchemy()


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


def generate_report_id() -> str:
    short = uuid.uuid4().hex[:6].upper()
    year = datetime.now(timezone.utc).year
    return f"FP-{year}-{short}"


class User(db.Model):
    __tablename__ = "users"

    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    name = db.Column(db.String(120), nullable=False, default="Farmer")
    mobile = db.Column(db.String(20), nullable=False, unique=True, index=True)
    role = db.Column(db.String(40), nullable=False, default="farmer")
    language = db.Column(db.String(10), nullable=False, default="ta")
    is_demo = db.Column(db.Boolean, nullable=False, default=False)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utc_now)

    reports = db.relationship("Report", back_populates="user", lazy="dynamic")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "name": self.name,
            "mobile": self.mobile,
            "role": self.role,
            "language": self.language,
            "is_demo": self.is_demo,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class Report(db.Model):
    __tablename__ = "reports"

    id = db.Column(db.String(32), primary_key=True, default=generate_report_id)
    user_id = db.Column(db.String(36), db.ForeignKey("users.id"), nullable=False, index=True)
    farmer_name = db.Column(db.String(120), nullable=True)
    mobile = db.Column(db.String(20), nullable=True)
    crop = db.Column(db.String(80), nullable=True)
    damage_type = db.Column(db.String(80), nullable=True)
    acres = db.Column(db.Float, nullable=True)
    incident_date = db.Column(db.String(30), nullable=True)
    incident_time = db.Column(db.String(40), nullable=True)
    village = db.Column(db.String(120), nullable=True)
    district = db.Column(db.String(120), nullable=True)
    survey_number = db.Column(db.String(80), nullable=True)
    policy_number = db.Column(db.String(80), nullable=True)
    latitude = db.Column(db.Float, nullable=True)
    longitude = db.Column(db.Float, nullable=True)
    location_source = db.Column(db.String(30), nullable=True)
    status = db.Column(db.String(40), nullable=False, default="DRAFT", index=True)
    completeness_score = db.Column(db.Integer, nullable=False, default=0)
    completeness_total = db.Column(db.Integer, nullable=False, default=9)
    is_demo = db.Column(db.Boolean, nullable=False, default=False)
    report_summary = db.Column(db.Text, nullable=True)
    conversation_state_json = db.Column(db.Text, nullable=True)
    generated_at = db.Column(db.DateTime(timezone=True), nullable=True)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utc_now)
    updated_at = db.Column(
        db.DateTime(timezone=True), nullable=False, default=utc_now, onupdate=utc_now
    )

    user = db.relationship("User", back_populates="reports")
    evidence = db.relationship(
        "Evidence",
        back_populates="report",
        cascade="all, delete-orphan",
        order_by="Evidence.created_at.asc()",
    )
    timeline_events = db.relationship(
        "TimelineEvent",
        back_populates="report",
        cascade="all, delete-orphan",
        order_by="TimelineEvent.timestamp.asc()",
    )
    submissions = db.relationship(
        "SubmissionRecord",
        back_populates="report",
        cascade="all, delete-orphan",
        order_by="SubmissionRecord.attempt_time.asc()",
    )

    def to_dict(self, include_relations: bool = False) -> dict:
        conv_state = None
        if self.conversation_state_json:
            try:
                conv_state = json.loads(self.conversation_state_json)
            except (ValueError, TypeError):
                conv_state = None

        data = {
            "id": self.id,
            "user_id": self.user_id,
            "farmer_name": self.farmer_name,
            "mobile": self.mobile,
            "crop": self.crop,
            "damage_type": self.damage_type,
            "acres": self.acres,
            "incident_date": self.incident_date,
            "incident_time": self.incident_time,
            "village": self.village,
            "district": self.district,
            "survey_number": self.survey_number,
            "policy_number": self.policy_number,
            "latitude": self.latitude,
            "longitude": self.longitude,
            "location_source": self.location_source,
            "status": self.status,
            "completeness_score": self.completeness_score,
            "completeness_total": self.completeness_total,
            "is_demo": self.is_demo,
            "report_summary": self.report_summary,
            "conversation_state": conv_state,
            "generated_at": self.generated_at.isoformat() if self.generated_at else None,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
            "evidence_count": len(self.evidence),
            "evidence_categories": list({e.category for e in self.evidence}),
        }
        if include_relations:
            data["evidence"] = [e.to_dict() for e in self.evidence]
            data["timeline_events"] = [t.to_dict() for t in self.timeline_events]
            data["submissions"] = [s.to_dict() for s in self.submissions]
        return data


class Evidence(db.Model):
    __tablename__ = "evidence"

    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    report_id = db.Column(db.String(32), db.ForeignKey("reports.id"), nullable=False, index=True)
    category = db.Column(db.String(30), nullable=False)  # wide | closeup | boundary
    file_path = db.Column(db.String(255), nullable=False)
    original_filename = db.Column(db.String(255), nullable=True)
    mime_type = db.Column(db.String(80), nullable=False)
    file_size = db.Column(db.Integer, nullable=False, default=0)
    sha256_hash = db.Column(db.String(64), nullable=True)
    latitude = db.Column(db.Float, nullable=True)
    longitude = db.Column(db.Float, nullable=True)
    captured_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utc_now)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utc_now)

    report = db.relationship("Report", back_populates="evidence")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "report_id": self.report_id,
            "category": self.category,
            "file_path": self.file_path,
            "file_url": f"/api/evidence/file/{self.file_path}",
            "original_filename": self.original_filename,
            "mime_type": self.mime_type,
            "file_size": self.file_size,
            "sha256_hash": self.sha256_hash,
            "latitude": self.latitude,
            "longitude": self.longitude,
            "captured_at": self.captured_at.isoformat() if self.captured_at else None,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class TimelineEvent(db.Model):
    __tablename__ = "timeline_events"

    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    report_id = db.Column(db.String(32), db.ForeignKey("reports.id"), nullable=False, index=True)
    event_type = db.Column(db.String(60), nullable=False)
    title = db.Column(db.String(160), nullable=False)
    description = db.Column(db.Text, nullable=False)
    status = db.Column(db.String(40), nullable=False, default="completed")
    related_evidence_id = db.Column(db.String(36), nullable=True)
    timestamp = db.Column(db.DateTime(timezone=True), nullable=False, default=utc_now)
    metadata_json = db.Column("metadata", db.Text, nullable=True)

    report = db.relationship("Report", back_populates="timeline_events")

    def to_dict(self) -> dict:
        meta = {}
        if self.metadata_json:
            try:
                meta = json.loads(self.metadata_json)
            except (ValueError, TypeError):
                meta = {}
        return {
            "id": self.id,
            "report_id": self.report_id,
            "event_type": self.event_type,
            "title": self.title,
            "description": self.description,
            "status": self.status,
            "related_evidence_id": self.related_evidence_id,
            "timestamp": self.timestamp.isoformat() if self.timestamp else None,
            "metadata": meta,
        }


class SubmissionRecord(db.Model):
    __tablename__ = "submission_records"

    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    report_id = db.Column(db.String(32), db.ForeignKey("reports.id"), nullable=False, index=True)
    channel = db.Column(db.String(80), nullable=False)
    attempt_time = db.Column(db.DateTime(timezone=True), nullable=False, default=utc_now)
    ticket_number = db.Column(db.String(100), nullable=True)
    acknowledgement_status = db.Column(db.String(40), nullable=False, default="SUBMISSION_ATTEMPTED")
    notes = db.Column(db.Text, nullable=True)
    user_confirmed_unverified = db.Column(db.Boolean, nullable=False, default=True)

    report = db.relationship("Report", back_populates="submissions")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "report_id": self.report_id,
            "channel": self.channel,
            "attempt_time": self.attempt_time.isoformat() if self.attempt_time else None,
            "ticket_number": self.ticket_number,
            "acknowledgement_status": self.acknowledgement_status,
            "notes": self.notes,
            "user_confirmed_unverified": self.user_confirmed_unverified,
        }
