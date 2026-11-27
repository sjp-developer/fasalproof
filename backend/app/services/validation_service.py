"""Deterministic 9-point evidence completeness validation engine."""

from datetime import datetime, timezone
import re
from typing import Any, Dict, List
from app.models import Report

REQUIRED_PHOTO_CATEGORIES = ("wide", "closeup", "boundary")


def evaluate_report_completeness(report: Report) -> Dict[str, Any]:
    """Validate report fields and evidence against the 9-point FasalProof rubric."""
    checks: List[Dict[str, Any]] = []
    validation_errors: List[Dict[str, str]] = []

    # 1. Farmer identity & contact
    mobile_digits = re.sub(r"\D", "", report.mobile or "")
    if len(mobile_digits) == 12 and mobile_digits.startswith("91"):
        mobile_digits = mobile_digits[2:]
    has_valid_mobile = bool(re.match(r"^[6-9]\d{9}$", mobile_digits))
    has_name = bool((report.farmer_name or "").strip())
    if report.mobile and not has_valid_mobile:
        validation_errors.append(
            {
                "field": "mobile",
                "message_en": "Mobile number must be a valid 10-digit Indian mobile number.",
                "message_ta": "கைபேசி எண் 10 இலக்க சரியான எண்ணாக இருக்க வேண்டும்.",
            }
        )
    identity_ok = has_name and has_valid_mobile
    checks.append(
        {
            "key": "farmer_identity",
            "tier": "mandatory",
            "label_en": "Farmer Name & Mobile Number",
            "label_ta": "விவசாயி பெயர் மற்றும் கைபேசி எண்",
            "completed": identity_ok,
            "value_summary": (
                f"{report.farmer_name} (+91 {mobile_digits})" if identity_ok else None
            ),
            "action_route": "/report-review",
            "action_label_en": "Add Farmer Details",
            "action_label_ta": "விவரம் சேர்க்க",
        }
    )

    # 2. Crop type
    crop_ok = bool((report.crop or "").strip())
    checks.append(
        {
            "key": "crop",
            "tier": "mandatory",
            "label_en": "Affected Crop Type",
            "label_ta": "பாதிக்கப்பட்ட பயிர் வகை",
            "completed": crop_ok,
            "value_summary": report.crop if crop_ok else None,
            "action_route": "/conversation",
            "action_label_en": "Specify Crop",
            "action_label_ta": "பயிரைக் கூறவும்",
        }
    )

    # 3. Affected acreage & damage type
    acres_val = report.acres
    acres_valid = acres_val is not None and 0 < float(acres_val) <= 500
    if acres_val is not None and not acres_valid:
        validation_errors.append(
            {
                "field": "acres",
                "message_en": "Affected acreage must be between 0.01 and 500 acres.",
                "message_ta": "பாதிக்கப்பட்ட பரப்பளவு 0.01 முதல் 500 ஏக்கருக்குள் இருக்க வேண்டும்.",
            }
        )
    damage_ok = bool((report.damage_type or "").strip())
    area_damage_ok = acres_valid and damage_ok
    checks.append(
        {
            "key": "acres",
            "tier": "mandatory",
            "label_en": "Affected Acreage & Damage Cause",
            "label_ta": "பாதிக்கப்பட்ட ஏக்கர் மற்றும் சேத காரணம்",
            "completed": area_damage_ok,
            "value_summary": (
                f"{acres_val} acres ({report.damage_type})" if area_damage_ok else None
            ),
            "action_route": "/conversation",
            "action_label_en": "Update Area & Damage",
            "action_label_ta": "பரப்பளவு சேர்க்க",
        }
    )

    # 4. Incident date & time
    date_str = (report.incident_date or "").strip()
    date_valid = False
    if date_str:
        try:
            parsed_date = datetime.strptime(date_str, "%Y-%m-%d").date()
            if parsed_date > datetime.now(timezone.utc).date():
                validation_errors.append(
                    {
                        "field": "incident_date",
                        "message_en": "Incident date cannot be in the future.",
                        "message_ta": "சேதம் நடந்த தேதி எதிர்கால தேதியாக இருக்க முடியாது.",
                    }
                )
            else:
                date_valid = True
        except ValueError:
            validation_errors.append(
                {
                    "field": "incident_date",
                    "message_en": "Incident date must be in YYYY-MM-DD format.",
                    "message_ta": "தேதி YYYY-MM-DD வடிவத்தில் இருக்க வேண்டும்.",
                }
            )
    time_ok = bool((report.incident_time or "").strip())
    datetime_ok = date_valid and time_ok
    checks.append(
        {
            "key": "incident_datetime",
            "tier": "mandatory",
            "label_en": "Incident Date & Approximate Time",
            "label_ta": "சம்பவம் நடந்த தேதி மற்றும் நேரம்",
            "completed": datetime_ok,
            "value_summary": (
                f"{date_str} ({report.incident_time})" if datetime_ok else None
            ),
            "action_route": "/conversation",
            "action_label_en": "Set Incident Date/Time",
            "action_label_ta": "தேதி நேரம் சேர்க்க",
        }
    )

    # 5. Village & District
    village_ok = bool((report.village or "").strip())
    district_ok = bool((report.district or "").strip())
    location_text_ok = village_ok and district_ok
    checks.append(
        {
            "key": "village_district",
            "tier": "mandatory",
            "label_en": "Village & District",
            "label_ta": "கிராமம் மற்றும் மாவட்டம்",
            "completed": location_text_ok,
            "value_summary": (
                f"{report.village}, {report.district}" if location_text_ok else None
            ),
            "action_route": "/conversation",
            "action_label_en": "Add Village & District",
            "action_label_ta": "ஊர் விவரம் சேர்க்க",
        }
    )

    # 6. Survey number (scheme-dependent)
    survey_ok = bool((report.survey_number or "").strip())
    checks.append(
        {
            "key": "survey_number",
            "tier": "scheme_dependent",
            "label_en": "Land Survey / Patta Number",
            "label_ta": "நில சர்வே / பட்டா எண்",
            "completed": survey_ok,
            "value_summary": report.survey_number if survey_ok else None,
            "action_route": "/report-review",
            "action_label_en": "Enter Survey Number",
            "action_label_ta": "சர்வே எண் சேர்க்க",
        }
    )

    # 7. Policy / Application number (scheme-dependent)
    policy_ok = bool((report.policy_number or "").strip())
    checks.append(
        {
            "key": "policy_number",
            "tier": "scheme_dependent",
            "label_en": "Crop Insurance Policy / Application No.",
            "label_ta": "பயிர் காப்பீடு பாலிசி / விண்ணப்ப எண்",
            "completed": policy_ok,
            "value_summary": report.policy_number if policy_ok else None,
            "action_route": "/report-review",
            "action_label_en": "Enter Policy Number",
            "action_label_ta": "பாலிசி எண் சேர்க்க",
        }
    )

    # 8. Evidence photographs (wide, closeup, boundary)
    present_categories = {e.category for e in report.evidence}
    missing_categories = [c for c in REQUIRED_PHOTO_CATEGORIES if c not in present_categories]
    photos_ok = len(missing_categories) == 0
    checks.append(
        {
            "key": "evidence_photos",
            "tier": "mandatory",
            "label_en": "Field Photographs (Wide, Close-up, Boundary)",
            "label_ta": "வயல் புகைப்படங்கள் (முழு, அருகில், எல்லை)",
            "completed": photos_ok,
            "value_summary": (
                f"{len(report.evidence)} photo(s): {', '.join(sorted(present_categories))}"
                if report.evidence
                else None
            ),
            "missing_categories": missing_categories,
            "action_route": "/evidence",
            "action_label_en": "Capture Photos",
            "action_label_ta": "புகைப்படம் எடுக்க",
        }
    )

    # 9. GPS or manual coordinates (recommended)
    gps_ok = report.latitude is not None and report.longitude is not None
    if gps_ok and (
        not (-90 <= float(report.latitude) <= 90)
        or not (-180 <= float(report.longitude) <= 180)
    ):
        validation_errors.append(
            {
                "field": "gps",
                "message_en": "GPS coordinates are outside valid geographic bounds.",
                "message_ta": "GPS ஆயத்தொலைவுகள் தவறான வரம்பில் உள்ளன.",
            }
        )
        gps_ok = False
    checks.append(
        {
            "key": "location_gps",
            "tier": "recommended",
            "label_en": "Field GPS Coordinates",
            "label_ta": "வயல் GPS இருப்பிடம்",
            "completed": gps_ok,
            "value_summary": (
                f"{float(report.latitude):.5f}, {float(report.longitude):.5f}"
                if gps_ok
                else None
            ),
            "action_route": "/evidence",
            "action_label_en": "Attach Location",
            "action_label_ta": "இருப்பிடம் சேர்க்க",
        }
    )

    score = sum(1 for c in checks if c["completed"])
    total = len(checks)
    missing_items = [c for c in checks if not c["completed"] and c["tier"] != "recommended"]
    recommended_additions = [
        c for c in checks if not c["completed"] and c["tier"] == "recommended"
    ]
    mandatory_complete = all(
        c["completed"] for c in checks if c["tier"] == "mandatory"
    )

    return {
        "report_id": report.id,
        "score": score,
        "total": total,
        "percentage": round((score / total) * 100),
        "ready_for_reporting": mandatory_complete and len(validation_errors) == 0,
        "headline_en": f"Your report is {score}/{total} complete.",
        "headline_ta": f"உங்கள் அறிக்கை {score}/{total} நிறைவடைந்துள்ளது.",
        "checks": checks,
        "completed_items": [c for c in checks if c["completed"]],
        "missing_items": missing_items,
        "recommended_additions": recommended_additions,
        "validation_errors": validation_errors,
    }
