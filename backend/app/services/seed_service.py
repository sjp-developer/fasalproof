"""Idempotent demonstration data seeder for FasalProof.

Seeds a dedicated Demo Farmer user (is_demo=True) and a realistic sample report
for Thiruvaiyaru, Tamil Nadu (Paddy, 2 acres, Heavy rainfall) with sample photos
and chronological timeline events, strictly separated from real user records.
"""

from datetime import timedelta
import hashlib
from pathlib import Path
import shutil
import struct
import zlib
from app.models import Evidence, Report, TimelineEvent, User, db, utc_now
from app.services.validation_service import evaluate_report_completeness

DEMO_MOBILE = "9876543210"
DEMO_REPORT_ID = "FP-DEMO-TVR01"


def _create_fallback_png(dest: Path, rgb: tuple[int, int, int]) -> None:
    """Generate a valid minimal PNG if seed image assets are not yet copied."""
    width, height = 320, 200
    r, g, b = rgb
    raw_rows = []
    for y in range(height):
        row = bytearray([0])
        shade = int((y / height) * 25)
        for _ in range(width):
            row.extend([max(0, r - shade), max(0, g - shade), max(0, b - shade)])
        raw_rows.append(bytes(row))
    raw_data = b"".join(raw_rows)

    def chunk(tag: bytes, data: bytes) -> bytes:
        return (
            struct.pack("!I", len(data))
            + tag
            + data
            + struct.pack("!I", zlib.crc32(tag + data) & 0xFFFFFFFF)
        )

    ihdr = struct.pack("!IIBBBBB", width, height, 8, 2, 0, 0, 0)
    idat = zlib.compress(raw_data)
    png_bytes = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", idat) + chunk(b"IEND", b"")
    dest.write_bytes(png_bytes)


def seed_demo_data(upload_folder: str, seed_assets_folder: str) -> None:
    """Create the Demo Farmer and sample Thiruvaiyaru Paddy loss report if missing."""
    demo_user = User.query.filter_by(mobile=DEMO_MOBILE, is_demo=True).first()
    if not demo_user:
        demo_user = User(
            name="Demo Farmer",
            mobile=DEMO_MOBILE,
            role="farmer",
            language="ta",
            is_demo=True,
        )
        db.session.add(demo_user)
        db.session.flush()

    existing_report = Report.query.filter_by(id=DEMO_REPORT_ID).first()
    if existing_report:
        db.session.commit()
        return

    now = utc_now()
    incident_day = (now - timedelta(days=1)).strftime("%Y-%m-%d")

    demo_report = Report(
        id=DEMO_REPORT_ID,
        user_id=demo_user.id,
        farmer_name="Demo Farmer",
        mobile=DEMO_MOBILE,
        crop="paddy",
        damage_type="heavy_rain",
        acres=2.0,
        incident_date=incident_day,
        incident_time="Night (approx. 10:00 PM)",
        village="Thiruvaiyaru",
        district="Thanjavur",
        survey_number="142/3A",
        policy_number="PMFBY-TN-2026-88412",
        latitude=10.8819,
        longitude=79.1046,
        location_source="sample_demo",
        status="READY_FOR_REPORTING",
        is_demo=True,
        report_summary="Demo sample: 2 acres of Samba paddy in Thiruvaiyaru (Thanjavur) affected by heavy overnight rainfall.",
        generated_at=now - timedelta(minutes=20),
        created_at=now - timedelta(hours=2),
        updated_at=now - timedelta(minutes=15),
    )
    db.session.add(demo_report)
    db.session.flush()

    upload_dir = Path(upload_folder)
    upload_dir.mkdir(parents=True, exist_ok=True)
    seed_dir = Path(seed_assets_folder)

    sample_specs = [
        ("wide", "demo-wide.jpg", (45, 110, 62), now - timedelta(minutes=55)),
        ("closeup", "demo-closeup.jpg", (85, 125, 58), now - timedelta(minutes=50)),
        ("boundary", "demo-boundary.jpg", (110, 96, 64), now - timedelta(minutes=45)),
    ]

    evidence_ids = {}
    for category, asset_name, fallback_rgb, cap_time in sample_specs:
        target_name = f"demo_{category}.jpg"
        target_path = upload_dir / target_name
        src_jpg = seed_dir / asset_name
        if src_jpg.exists():
            shutil.copyfile(src_jpg, target_path)
            mime_type = "image/jpeg"
        else:
            target_name = f"demo_{category}.png"
            target_path = upload_dir / target_name
            _create_fallback_png(target_path, fallback_rgb)
            mime_type = "image/png"

        raw = target_path.read_bytes()
        sha = hashlib.sha256(raw).hexdigest()
        ev = Evidence(
            report_id=demo_report.id,
            category=category,
            file_path=target_name,
            original_filename=target_name,
            mime_type=mime_type,
            file_size=len(raw),
            sha256_hash=sha,
            latitude=10.8819,
            longitude=79.1046,
            captured_at=cap_time,
        )
        db.session.add(ev)
        db.session.flush()
        evidence_ids[category] = ev.id

    db.session.flush()
    comp = evaluate_report_completeness(demo_report)
    demo_report.completeness_score = comp["score"]
    demo_report.completeness_total = comp["total"]

    events = [
        TimelineEvent(
            report_id=demo_report.id,
            event_type="REPORT_INITIATED",
            title="Report Initiated",
            description="Demonstration crop-loss report started in Tamil voice-first mode.",
            status="completed",
            timestamp=now - timedelta(hours=2),
        ),
        TimelineEvent(
            report_id=demo_report.id,
            event_type="VOICE_DETAILS_CAPTURED",
            title="Voice Details Captured",
            description="Extracted Paddy, 2 acres, heavy rain, Thiruvaiyaru (Thanjavur) from Tamil utterance.",
            status="completed",
            timestamp=now - timedelta(hours=1, minutes=45),
        ),
        TimelineEvent(
            report_id=demo_report.id,
            event_type="FARMER_DETAILS_CONFIRMED",
            title="Farmer Details Confirmed",
            description="Confirmed Demo Farmer identity, Survey No. 142/3A, and Policy PMFBY-TN-2026-88412.",
            status="completed",
            timestamp=now - timedelta(hours=1, minutes=30),
        ),
        TimelineEvent(
            report_id=demo_report.id,
            event_type="PHOTO_CAPTURED",
            title="Wide Field Photo Attached",
            description="Sample wide-angle paddy field evidence attached with Thiruvaiyaru GPS coordinates.",
            status="completed",
            related_evidence_id=evidence_ids.get("wide"),
            timestamp=now - timedelta(minutes=55),
        ),
        TimelineEvent(
            report_id=demo_report.id,
            event_type="PHOTO_CAPTURED",
            title="Close-up & Boundary Photos Attached",
            description="Sample close-up damaged paddy and field bund photographs verified and hashed.",
            status="completed",
            related_evidence_id=evidence_ids.get("closeup"),
            timestamp=now - timedelta(minutes=45),
        ),
        TimelineEvent(
            report_id=demo_report.id,
            event_type="EVIDENCE_VERIFIED",
            title="Evidence Completeness Verified",
            description=f"Completeness check passed ({comp['score']}/{comp['total']}).",
            status="completed",
            timestamp=now - timedelta(minutes=30),
        ),
        TimelineEvent(
            report_id=demo_report.id,
            event_type="REPORT_GENERATED",
            title="Structured Report Generated",
            description="Crop-loss report compiled and ready for official helpline 14447 / app reporting.",
            status="completed",
            timestamp=now - timedelta(minutes=20),
        ),
    ]
    db.session.add_all(events)
    db.session.commit()
