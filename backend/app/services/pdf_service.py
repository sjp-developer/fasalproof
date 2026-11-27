"""Structured PDF report generator using ReportLab."""

from io import BytesIO
from pathlib import Path
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import Image as RLImage
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle
from app.models import Report
from app.services.validation_service import evaluate_report_completeness

FOREST = colors.HexColor("#174D35")
PRIMARY = colors.HexColor("#216B45")
SAGE = colors.HexColor("#E8F0E7")
INK = colors.HexColor("#202820")
MUTED = colors.HexColor("#5C645C")


def build_report_pdf_bytes(report: Report, upload_folder: str) -> bytes:
    """Render a clean, structured A4 PDF summary for farmer documentation."""
    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        leftMargin=18 * mm,
        rightMargin=18 * mm,
        topMargin=16 * mm,
        bottomMargin=16 * mm,
        title=f"FasalProof Crop-Loss Report {report.id}",
    )

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "FasalTitle",
        parent=styles["Heading1"],
        fontSize=18,
        textColor=FOREST,
        spaceAfter=4,
    )
    subtitle_style = ParagraphStyle(
        "FasalSubtitle",
        parent=styles["Normal"],
        fontSize=10,
        textColor=MUTED,
        spaceAfter=12,
    )
    section_style = ParagraphStyle(
        "FasalSection",
        parent=styles["Heading2"],
        fontSize=12,
        textColor=PRIMARY,
        spaceBefore=10,
        spaceAfter=6,
    )
    normal_style = ParagraphStyle(
        "FasalBody",
        parent=styles["Normal"],
        fontSize=9.5,
        textColor=INK,
        leading=14,
    )

    completeness = evaluate_report_completeness(report)
    elements = []

    elements.append(Paragraph("FasalProof — Crop-Loss Evidence Report", title_style))
    demo_tag = " [DEMONSTRATION RECORD]" if report.is_demo else ""
    elements.append(
        Paragraph(
            f"Report ID: <b>{report.id}</b>{demo_tag} &nbsp;|&nbsp; Status: <b>{report.status}</b> &nbsp;|&nbsp; Completeness: <b>{completeness['score']}/{completeness['total']}</b>",
            subtitle_style,
        )
    )

    # Farmer & Incident details table
    elements.append(Paragraph("1. Farmer & Crop-Loss Summary", section_style))
    gps_text = (
        f"{report.latitude:.5f}, {report.longitude:.5f} ({report.location_source or 'recorded'})"
        if report.latitude is not None and report.longitude is not None
        else "Not recorded"
    )
    details_data = [
        ["Farmer Name", report.farmer_name or "Not provided", "Mobile", report.mobile or "Not provided"],
        ["Crop Type", report.crop or "Not provided", "Damage Type", report.damage_type or "Not provided"],
        ["Affected Area", f"{report.acres} acres" if report.acres is not None else "Not provided", "Incident Date", report.incident_date or "Not provided"],
        ["Incident Time", report.incident_time or "Not provided", "Village", report.village or "Not provided"],
        ["District", report.district or "Not provided", "Survey No.", report.survey_number or "Not provided"],
        ["Policy / App No.", report.policy_number or "Not provided", "Field GPS", gps_text],
    ]
    details_table = Table(details_data, colWidths=[34 * mm, 53 * mm, 32 * mm, 55 * mm])
    details_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (0, -1), SAGE),
                ("BACKGROUND", (2, 0), (2, -1), SAGE),
                ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
                ("FONTNAME", (2, 0), (2, -1), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 8.5),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5CB")),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("LEFTPADDING", (0, 0), (-1, -1), 6),
                ("RIGHTPADDING", (0, 0), (-1, -1), 6),
                ("TOPPADDING", (0, 0), (-1, -1), 5),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
            ]
        )
    )
    elements.append(details_table)
    elements.append(Spacer(1, 8))

    # Completeness summary
    elements.append(Paragraph("2. Evidence Completeness Checklist", section_style))
    check_rows = [["Check Item", "Tier", "Status", "Recorded Detail"]]
    for item in completeness["checks"]:
        check_rows.append(
            [
                item["label_en"],
                item["tier"].replace("_", " ").title(),
                "Complete" if item["completed"] else "Missing",
                item.get("value_summary") or "-",
            ]
        )
    check_table = Table(check_rows, colWidths=[56 * mm, 32 * mm, 24 * mm, 62 * mm])
    check_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), FOREST),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 8),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5CB")),
                ("LEFTPADDING", (0, 0), (-1, -1), 5),
                ("TOPPADDING", (0, 0), (-1, -1), 4),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
            ]
        )
    )
    elements.append(check_table)
    elements.append(Spacer(1, 8))

    # Photographic Evidence
    elements.append(Paragraph("3. Photographic Evidence & Metadata", section_style))
    if not report.evidence:
        elements.append(Paragraph("No photographs attached yet.", normal_style))
    else:
        for ev in report.evidence:
            img_path = Path(upload_folder) / ev.file_path
            meta_line = (
                f"<b>Category:</b> {ev.category.title()} &nbsp;|&nbsp; "
                f"<b>Captured:</b> {ev.captured_at.strftime('%Y-%m-%d %H:%M UTC') if ev.captured_at else 'Unknown'} &nbsp;|&nbsp; "
                f"<b>SHA-256:</b> {(ev.sha256_hash or '')[:16]}..."
            )
            elements.append(Paragraph(meta_line, normal_style))
            if img_path.exists():
                try:
                    img = RLImage(str(img_path), width=70 * mm, height=45 * mm, kind="proportional")
                    elements.append(img)
                except Exception:
                    elements.append(Paragraph(f"[Image file: {ev.file_path}]", normal_style))
            elements.append(Spacer(1, 6))

    # Proof Timeline
    elements.append(Paragraph("4. Chronological Proof Timeline", section_style))
    if not report.timeline_events:
        elements.append(Paragraph("No timeline events recorded yet.", normal_style))
    else:
        tl_rows = [["Timestamp (UTC)", "Event", "Description"]]
        for ev in report.timeline_events:
            ts = ev.timestamp.strftime("%Y-%m-%d %H:%M") if ev.timestamp else "-"
            tl_rows.append([ts, ev.title, ev.description[:95]])
        tl_table = Table(tl_rows, colWidths=[34 * mm, 46 * mm, 94 * mm])
        tl_table.setStyle(
            TableStyle(
                [
                    ("BACKGROUND", (0, 0), (-1, 0), PRIMARY),
                    ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                    ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                    ("FONTSIZE", (0, 0), (-1, -1), 8),
                    ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5CB")),
                    ("LEFTPADDING", (0, 0), (-1, -1), 5),
                    ("TOPPADDING", (0, 0), (-1, -1), 4),
                    ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
                ]
            )
        )
        elements.append(tl_table)

    elements.append(Spacer(1, 10))
    elements.append(
        Paragraph(
            "<i>Disclaimer: This document was compiled by FasalProof to help the farmer organize crop-loss documentation. "
            "FasalProof does not automatically submit claims to government or insurance portals. Farmers should report losses "
            "via PMFBY Crop Insurance Helpline (14447), Crop Insurance App, or their local Agriculture Office/CSC within applicable deadlines.</i>",
            ParagraphStyle("Disclaimer", parent=normal_style, fontSize=8, textColor=MUTED),
        )
    )

    doc.build(elements)
    return buffer.getvalue()
