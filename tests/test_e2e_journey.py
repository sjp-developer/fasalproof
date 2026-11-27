import io
from pathlib import Path
import sys
import pytest

BACKEND_DIR = Path(__file__).resolve().parent.parent / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app import create_app


def _make_jpeg_bytes() -> bytes:
    # Minimal valid JPEG SOI + APP0 + EOI signature bytes for magic-byte check
    return b"\xff\xd8\xff\xe0\x00\x10JFIF\x00\x01\x01\x00\x00\x01\x00\x01\x00\x00\xff\xd9"


def test_e2e_journey_and_persistence_across_restart(tmp_path):
    """End-to-end journey surviving application restart on persistent SQLite DB."""
    db_file = tmp_path / "persistent.db"
    upload_dir = tmp_path / "uploads"

    cfg = {
        "TESTING": True,
        "SQLALCHEMY_DATABASE_URI": f"sqlite:///{db_file}",
        "UPLOAD_FOLDER": str(upload_dir),
        "SECRET_KEY": "e2e-persistent-secret-key",
    }

    # Boot 1: Login -> Voice parse -> Create Report -> Upload Evidence -> Validate -> Generate -> Submit
    app1 = create_app(cfg)
    with app1.test_client() as client:
        login = client.post(
            "/api/auth/demo-login",
            json={
                "mode": "simulated_otp",
                "mobile": "9842111222",
                "otp": "123456",
                "name": "Karthikeyan",
                "role": "farmer",
                "language": "ta",
            },
        )
        assert login.status_code == 200
        token = login.get_json()["token"]
        headers = {"Authorization": f"Bearer {token}"}

        # Step 1: Parse Tamil voice input
        parsed = client.post(
            "/api/voice/parse",
            json={"text": "நேத்து night heavy rain, என் paddy ரெண்டு acre போச்சு. திருவையாறு"},
        )
        assert parsed.status_code == 200
        ext = parsed.get_json()["extracted"]
        assert ext["crop"] == "paddy"
        assert ext["acres"] == 2.0
        assert ext["village"] == "Thiruvaiyaru"
        assert ext["district"] == "Thanjavur"

        # Step 2: Create Report
        created = client.post("/api/reports", headers=headers, json=ext)
        assert created.status_code == 201
        report_id = created.get_json()["report"]["id"]

        # Step 3: Check initial incomplete score (missing survey, policy, photos, gps)
        val1 = client.post(f"/api/reports/{report_id}/validate", headers=headers)
        assert val1.status_code == 200
        assert val1.get_json()["completeness"]["ready_for_reporting"] is False

        # Step 4: Upload 3 photos + GPS + update survey & policy
        upd = client.put(
            f"/api/reports/{report_id}",
            headers=headers,
            json={
                "survey_number": "77/1B",
                "policy_number": "PMFBY-TN-7712",
                "latitude": 10.882,
                "longitude": 79.105,
                "timeline_event_type": "FARMER_DETAILS_CONFIRMED",
            },
        )
        assert upd.status_code == 200

        for cat in ("wide", "closeup", "boundary"):
            up = client.post(
                f"/api/reports/{report_id}/evidence",
                headers=headers,
                data={
                    "category": cat,
                    "latitude": "10.882",
                    "longitude": "79.105",
                    "file": (io.BytesIO(_make_jpeg_bytes()), f"{cat}.jpg"),
                },
                content_type="multipart/form-data",
            )
            assert up.status_code == 201

        # Step 5: Generate structured report
        gen = client.post(f"/api/reports/{report_id}/generate", headers=headers)
        assert gen.status_code == 200
        assert gen.get_json()["report"]["status"] == "READY_FOR_REPORTING"

        # Step 6: Conflict handling check (stale base_updated_at -> 409)
        conflict = client.put(
            f"/api/reports/{report_id}",
            headers=headers,
            json={
                "village": "Kumbakonam",
                "base_updated_at": "2020-01-01T00:00:00+00:00",
            },
        )
        assert conflict.status_code == 409
        assert conflict.get_json()["code"] == "SYNC_CONFLICT"

        # Step 7: Submission attempt & acknowledgement
        sub = client.post(
            f"/api/reports/{report_id}/submission-attempt",
            headers=headers,
            json={"channel": "PMFBY Helpline 14447"},
        )
        assert sub.status_code == 201
        ack = client.post(
            f"/api/reports/{report_id}/acknowledgement",
            headers=headers,
            json={"channel": "PMFBY Helpline 14447", "ticket_number": "ACK-2026-5544"},
        )
        assert ack.status_code == 201

    # Boot 2: Simulate full application restart with fresh Flask instance on same DB
    app2 = create_app(cfg)
    with app2.test_client() as client2:
        login2 = client2.post(
            "/api/auth/demo-login",
            json={
                "mode": "simulated_otp",
                "mobile": "9842111222",
                "otp": "123456",
            },
        )
        token2 = login2.get_json()["token"]
        headers2 = {"Authorization": f"Bearer {token2}"}

        persisted = client2.get(f"/api/reports/{report_id}", headers=headers2)
        assert persisted.status_code == 200
        rep_json = persisted.get_json()["report"]
        assert rep_json["status"] == "ACKNOWLEDGED"
        assert rep_json["completeness_score"] == 9
        assert len(rep_json["evidence"]) == 3
        assert len(rep_json["timeline_events"]) >= 6
