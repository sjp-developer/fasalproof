import io
from pathlib import Path
import sys
import pytest

BACKEND_DIR = Path(__file__).resolve().parent.parent / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app import create_app
from app.models import db


def _make_png_bytes() -> bytes:
    return (
        b"\x89PNG\r\n\x1a\n"
        b"\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x02\x00\x00\x00\x90wS\xde"
        b"\x00\x00\x00\x0cIDATx\x9cc```\x00\x00\x00\x04\x00\x01\xf6\x178U"
        b"\x00\x00\x00\x00IEND\xaeB`\x82"
    )


@pytest.fixture()
def client(tmp_path):
    upload_dir = tmp_path / "uploads"
    db_file = tmp_path / "test.db"
    app = create_app(
        {
            "TESTING": True,
            "SQLALCHEMY_DATABASE_URI": f"sqlite:///{db_file}",
            "UPLOAD_FOLDER": str(upload_dir),
            "SECRET_KEY": "pytest-ephemeral-signing-secret-value",
        }
    )
    with app.test_client() as test_client:
        yield test_client


def _auth_header(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


def test_health_and_demo_login(client):
    health = client.get("/api/health")
    assert health.status_code == 200
    assert health.get_json()["status"] == "ok"

    res = client.post("/api/auth/demo-login", json={"mode": "demo_farmer"})
    assert res.status_code == 200
    payload = res.get_json()
    assert payload["user"]["is_demo"] is True
    assert payload["user"]["name"] == "Demo Farmer"
    token = payload["token"]

    me = client.get("/api/users/me", headers=_auth_header(token))
    assert me.status_code == 200
    assert me.get_json()["user"]["mobile"] == "9876543210"

    stats = client.get("/api/dashboard/stats", headers=_auth_header(token))
    assert stats.status_code == 200
    assert stats.get_json()["stats"]["total_reports"] >= 1


def test_tamil_voice_nlu_endpoint(client):
    res = client.post(
        "/api/voice/parse",
        json={"text": "நேத்து night heavy rain, என் paddy ரெண்டு acre போச்சு."},
    )
    assert res.status_code == 200
    ext = res.get_json()["extracted"]
    assert ext["crop"] == "paddy"
    assert ext["acres"] == 2.0
    assert ext["damage_type"] == "heavy_rain"
    assert "incident_date" in ext

    # Tamil-script transliteration returned by Chrome ta-IN speech recognition
    res2 = client.post(
        "/api/voice/parse",
        json={"text": "நேத்து நைட் ஹெவி ரெயின் என் பேடி ரெண்டு ஏக்கர் போச்சு"},
    )
    assert res2.status_code == 200
    ext2 = res2.get_json()["extracted"]
    assert ext2["crop"] == "paddy"
    assert ext2["acres"] == 2.0
    assert ext2["damage_type"] == "heavy_rain"
    assert "Night" in ext2["incident_time"]

    # Multi-district TN village extraction
    res3 = client.post("/api/voice/parse", json={"text": "உத்திரமேரூர்"})
    assert res3.status_code == 200
    ext3 = res3.get_json()["extracted"]
    assert ext3["village"] == "Uthiramerur"
    assert ext3["district"] == "Kancheepuram"

    # TTS validation error on empty text
    tts_bad = client.post("/api/voice/tts", json={"text": ""})
    assert tts_bad.status_code == 400


def test_full_report_lifecycle_and_ownership(client):
    # Login User A via simulated OTP
    login_a = client.post(
        "/api/auth/demo-login",
        json={
            "mode": "simulated_otp",
            "mobile": "9443123456",
            "otp": "123456",
            "name": "Muthuvel",
            "role": "farmer",
            "language": "ta",
        },
    )
    assert login_a.status_code == 200
    token_a = login_a.get_json()["token"]

    # Login User B
    login_b = client.post(
        "/api/auth/demo-login",
        json={
            "mode": "simulated_otp",
            "mobile": "9443999888",
            "otp": "654321",
            "name": "Selvam",
            "role": "krishi_sakhi",
            "language": "en",
        },
    )
    assert login_b.status_code == 200
    token_b = login_b.get_json()["token"]

    # Create report as User A
    create_res = client.post(
        "/api/reports",
        headers=_auth_header(token_a),
        json={
            "farmer_name": "Muthuvel",
            "mobile": "9443123456",
            "crop": "paddy",
            "damage_type": "heavy_rain",
            "acres": 2.5,
            "incident_date": "2026-11-26",
            "incident_time": "Night (approx. 10:00 PM)",
            "village": "Kumbakonam",
            "district": "Thanjavur",
        },
    )
    assert create_res.status_code == 201
    report_id = create_res.get_json()["report"]["id"]

    # Ownership check: User B must be forbidden
    forbidden = client.get(f"/api/reports/{report_id}", headers=_auth_header(token_b))
    assert forbidden.status_code == 403

    # Edit report as User A
    update_res = client.put(
        f"/api/reports/{report_id}",
        headers=_auth_header(token_a),
        json={
            "survey_number": "88/2B",
            "policy_number": "PMFBY-TN-9910",
            "latitude": 10.9601,
            "longitude": 79.3845,
            "timeline_event_type": "FARMER_DETAILS_CONFIRMED",
        },
    )
    assert update_res.status_code == 200

    # Upload 3 required photos
    for cat in ("wide", "closeup", "boundary"):
        up = client.post(
            f"/api/reports/{report_id}/evidence",
            headers=_auth_header(token_a),
            data={
                "category": cat,
                "latitude": "10.9601",
                "longitude": "79.3845",
                "file": (io.BytesIO(_make_png_bytes()), f"{cat}.png"),
            },
            content_type="multipart/form-data",
        )
        assert up.status_code == 201

    # Reject invalid non-image file
    bad_up = client.post(
        f"/api/reports/{report_id}/evidence",
        headers=_auth_header(token_a),
        data={
            "category": "wide",
            "file": (io.BytesIO(b"not an image"), "bad.txt"),
        },
        content_type="multipart/form-data",
    )
    assert bad_up.status_code == 400

    # Completeness validation should now be 9/9
    val_res = client.post(f"/api/reports/{report_id}/validate", headers=_auth_header(token_a))
    assert val_res.status_code == 200
    comp = val_res.get_json()["completeness"]
    assert comp["score"] == 9
    assert comp["total"] == 9
    assert comp["ready_for_reporting"] is True

    # Generate structured report + PDF
    gen_res = client.post(f"/api/reports/{report_id}/generate", headers=_auth_header(token_a))
    assert gen_res.status_code == 200
    assert gen_res.get_json()["report"]["status"] == "READY_FOR_REPORTING"

    pdf_res = client.get(f"/api/reports/{report_id}/pdf", headers=_auth_header(token_a))
    assert pdf_res.status_code == 200
    assert pdf_res.data.startswith(b"%PDF")

    # Submission attempt
    sub_res = client.post(
        f"/api/reports/{report_id}/submission-attempt",
        headers=_auth_header(token_a),
        json={"channel": "PMFBY Helpline 14447", "notes": "Dialed toll-free helpline"},
    )
    assert sub_res.status_code == 201
    assert sub_res.get_json()["report"]["status"] == "SUBMISSION_ATTEMPTED"

    # Acknowledgement recording
    ack_res = client.post(
        f"/api/reports/{report_id}/acknowledgement",
        headers=_auth_header(token_a),
        json={"channel": "PMFBY Helpline 14447", "ticket_number": "TK-14447-8891"},
    )
    assert ack_res.status_code == 201
    assert ack_res.get_json()["report"]["status"] == "ACKNOWLEDGED"

    # Timeline should reflect real chronological events
    tl_res = client.get(f"/api/reports/{report_id}/timeline", headers=_auth_header(token_a))
    assert tl_res.status_code == 200
    event_types = [e["event_type"] for e in tl_res.get_json()["events"]]
    assert "REPORT_INITIATED" in event_types
    assert "PHOTO_CAPTURED" in event_types
    assert "EVIDENCE_VERIFIED" in event_types
    assert "REPORT_GENERATED" in event_types
    assert "REPORTING_ATTEMPT_RECORDED" in event_types
    assert "ACKNOWLEDGEMENT_RECORDED" in event_types
