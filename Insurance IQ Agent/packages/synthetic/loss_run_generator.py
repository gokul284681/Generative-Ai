import json
import random
from decimal import Decimal
from pathlib import Path

from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter
from reportlab.lib import colors
from reportlab.lib.pagesizes import landscape, letter
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

from packages.core.config import settings
from packages.core.logging import get_logger

logger = get_logger("synthetic.loss_runs")

random.seed(42)

CLAIM_CAUSES = [
    "Slip and fall on wet floor in retail lobby",
    "Water damage from broken sprinkler pipe",
    "Rear-end collision at intersection while delivering goods",
    "Worker strained lower back while lifting heavy crates",
    "Forklift operator damaged customer inventory in warehouse",
    "Product failure causing minor customer property damage",
    "Windstorm tore off section of warehouse metal roof",
    "Electrical fire in server room battery backup unit",
    "Employee lacerated hand on metal cutting machine",
    "Stolen catalytic converters from company delivery vans",
]

LINES_OF_BUSINESS = [
    "General Liability",
    "Commercial Property",
    "Commercial Auto",
    "Workers Compensation",
]

INSURED_ENTITIES = [
    ("Apex Precision Logistics Inc.", "POL-APEX-9921"),
    ("Summit Horizon Manufacturing LLC", "POL-SUM-4482"),
    ("Cascadia Pacific Distribution Co.", "POL-CAS-7731"),
    ("Beacon Commercial Enterprises", "POL-BEA-1109"),
]


def _create_synthetic_claims_data(doc_index: int, layout_id: str) -> tuple[list[dict], list[dict]]:
    """
    Generate synthetic claims data with controlled seed and planted validation anomalies.
    Returns (claims_list, planted_flags_list).
    """
    base_claims = []
    flags = []

    insured_name, pol_num = INSURED_ENTITIES[(doc_index - 1) % len(INSURED_ENTITIES)]
    num_claims = 10 + (doc_index % 6)

    # 4 policy years (2021-2024)
    years = [2021, 2022, 2023, 2024]

    for i in range(1, num_claims + 1):
        year = years[i % len(years)]
        claim_num = f"CLM-{year}-{doc_index:02d}{i:03d}"
        month = (i * 2) % 12 + 1
        day = (i * 3) % 28 + 1
        date_of_loss = f"{month:02d}/{day:02d}/{year}"
        cause = CLAIM_CAUSES[i % len(CLAIM_CAUSES)]
        status = "Open" if (i % 4 == 0) else "Closed"
        lob = LINES_OF_BUSINESS[i % len(LINES_OF_BUSINESS)]

        # Financials
        if i == 2:  # Seeded Large Loss (> $50k)
            paid = Decimal("48500.00")
            reserved = Decimal("25000.00") if status == "Open" else Decimal("0.00")
            incurred = paid + reserved
        elif i == 5 and doc_index % 2 == 1:
            # Seeded Math Discrepancy (BR-VAL-03): paid + reserved != incurred
            paid = Decimal("3200.00")
            reserved = Decimal("1500.00")
            incurred = Decimal("6000.00")  # Discrepancy of $1,300!
            flags.append(
                {
                    "claim_number": claim_num,
                    "rule_code": "BR-VAL-03",
                    "severity": "BLOCKING",
                    "field": "total_incurred",
                    "observed_value": "6000.00",
                    "expected_condition": "paid ($3200.00) + reserved ($1500.00) = $4700.00",
                    "explanation": "Calculated total incurred does not equal sum of paid loss and reserve.",
                }
            )
        elif i == 8 and doc_index == 1:
            # Seeded Duplicate Claim Number (BR-VAL-01)
            duplicate_claim_num = base_claims[0]["claim_number"] if base_claims else claim_num
            paid = Decimal("1450.00")
            reserved = Decimal("0.00")
            incurred = paid + reserved
            claim_num = duplicate_claim_num
            flags.append(
                {
                    "claim_number": claim_num,
                    "rule_code": "BR-VAL-01",
                    "severity": "BLOCKING",
                    "field": "claim_number",
                    "observed_value": claim_num,
                    "expected_condition": "Claim numbers must be globally unique across policy years.",
                    "explanation": f"Duplicate claim number {claim_num} detected.",
                }
            )
        else:
            paid = Decimal(f"{(i * 750) % 12000 + 400}.{i:02d}")
            reserved = Decimal(f"{(i * 300) % 5000}.00") if status == "Open" else Decimal("0.00")
            incurred = paid + reserved

        base_claims.append(
            {
                "claim_number": claim_num,
                "policy_year": year,
                "policy_number": pol_num,
                "date_of_loss": date_of_loss,
                "cause": cause,
                "status": status,
                "paid": str(paid),
                "reserved": str(reserved),
                "total_incurred": str(incurred),
                "line_of_business": lob,
                "source_page": 1 if i <= 15 else 2,
            }
        )

    return base_claims, flags


def _generate_l1_clean_pdf(
    doc_name: str, claims: list[dict], flags: list[dict], output_dir: Path
) -> Path:
    """Layout L1: Clean tabular PDF with explicit headers and US date formats."""
    pdf_path = output_dir / f"{doc_name}.pdf"
    doc = SimpleDocTemplate(
        str(pdf_path), pagesize=letter, leftMargin=30, rightMargin=30, topMargin=30, bottomMargin=30
    )
    styles = getSampleStyleSheet()

    story = [
        Paragraph("<b>COMMERCIAL LOSS RUN STATEMENT</b>", styles["Heading1"]),
        Paragraph(
            "Insured: Apex Precision Logistics Inc. | Policy: POL-APEX-9921 | Evaluation Date: 2026-01-15",
            styles["Normal"],
        ),
        Paragraph(
            "<i>Layout L1 — Clean Tabular Format | DEMO / SYNTHETIC DATA ONLY</i>", styles["Italic"]
        ),
        Spacer(1, 10),
    ]

    headers = [
        "Claim #",
        "Loss Date",
        "LOB",
        "Status",
        "Paid Loss",
        "Reserve",
        "Incurred",
        "Description",
    ]
    table_data = [headers]

    for c in claims:
        table_data.append(
            [
                c["claim_number"],
                c["date_of_loss"],
                c["line_of_business"],
                c["status"],
                f"${float(c['paid']):,.2f}",
                f"${float(c['reserved']):,.2f}",
                f"${float(c['total_incurred']):,.2f}",
                c["cause"][:28] + "...",
            ]
        )

    t = Table(table_data, colWidths=[80, 60, 75, 45, 65, 65, 65, 120])
    t.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1e293b")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 8),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
                ("ALIGN", (4, 1), (6, -1), "RIGHT"),
            ]
        )
    )
    story.append(t)
    doc.build(story)
    return pdf_path


def _generate_l2_multiline_pdf(
    doc_name: str, claims: list[dict], flags: list[dict], output_dir: Path
) -> Path:
    """Layout L2: Multiline claims with wrapped incident notes and split rows."""
    pdf_path = output_dir / f"{doc_name}.pdf"
    doc = SimpleDocTemplate(
        str(pdf_path), pagesize=letter, leftMargin=30, rightMargin=30, topMargin=30, bottomMargin=30
    )
    styles = getSampleStyleSheet()

    story = [
        Paragraph("<b>POLICY CLAIMS HISTORY SUMMARY</b>", styles["Heading1"]),
        Paragraph(
            "Account: Summit Horizon Manufacturing LLC | Carrier: Northwind Mutual",
            styles["Normal"],
        ),
        Paragraph(
            "<i>Layout L2 — Multiline Incident Wrap Format | DEMO SYNTHETIC DATA</i>",
            styles["Italic"],
        ),
        Spacer(1, 10),
    ]

    headers = ["Claim Details", "Policy Year", "Status", "Financial Summary"]
    table_data = [headers]

    for c in claims:
        detail_para = Paragraph(
            f"<b>{c['claim_number']}</b><br/>Date: {c['date_of_loss']}<br/>Cause: {c['cause']}",
            styles["Normal"],
        )
        fin_para = Paragraph(
            f"Paid: ${float(c['paid']):,.2f}<br/>Reserve: ${float(c['reserved']):,.2f}<br/><b>Total: ${float(c['total_incurred']):,.2f}</b>",
            styles["Normal"],
        )
        table_data.append([detail_para, str(c["policy_year"]), c["status"], fin_para])

    t = Table(table_data, colWidths=[240, 80, 80, 150])
    t.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0f766e")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 8.5),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
                ("VALIGN", (0, 1), (-1, -1), "TOP"),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f0fdfa")]),
            ]
        )
    )
    story.append(t)
    doc.build(story)
    return pdf_path


def _generate_l3_grouped_subtotals_pdf(
    doc_name: str, claims: list[dict], flags: list[dict], output_dir: Path
) -> Path:
    """Layout L3: Grouped by policy year with intermediate subtotal rows."""
    pdf_path = output_dir / f"{doc_name}.pdf"
    doc = SimpleDocTemplate(
        str(pdf_path), pagesize=letter, leftMargin=30, rightMargin=30, topMargin=30, bottomMargin=30
    )
    styles = getSampleStyleSheet()

    story = [
        Paragraph("<b>EXPERIENCE LOSS RUN REPORT (BY POLICY YEAR)</b>", styles["Heading1"]),
        Paragraph(
            "Insured: Cascadia Pacific Distribution Co. | Layout L3 Grouped Subtotals",
            styles["Normal"],
        ),
        Spacer(1, 10),
    ]

    headers = ["Claim Number", "Date", "Line of Business", "Paid", "Reserve", "Incurred"]
    table_data = [headers]

    # Group by year
    by_year: dict[int, list[dict]] = {}
    for c in claims:
        by_year.setdefault(c["policy_year"], []).append(c)

    for yr in sorted(by_year.keys(), reverse=True):
        yr_claims = by_year[yr]
        table_data.append([f"--- POLICY YEAR {yr} ---", "", "", "", "", ""])
        yr_paid = sum(Decimal(c["paid"]) for c in yr_claims)
        yr_res = sum(Decimal(c["reserved"]) for c in yr_claims)
        yr_inc = sum(Decimal(c["total_incurred"]) for c in yr_claims)

        for c in yr_claims:
            table_data.append(
                [
                    c["claim_number"],
                    c["date_of_loss"],
                    c["line_of_business"],
                    f"${float(c['paid']):,.2f}",
                    f"${float(c['reserved']):,.2f}",
                    f"${float(c['total_incurred']):,.2f}",
                ]
            )

        table_data.append(
            [
                f"SUBTOTAL {yr}",
                f"{len(yr_claims)} claims",
                "",
                f"${yr_paid:,.2f}",
                f"${yr_res:,.2f}",
                f"${yr_inc:,.2f}",
            ]
        )

    t = Table(table_data, colWidths=[120, 80, 130, 80, 80, 85])
    t.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1e3a8a")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 8),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#e2e8f0")),
                ("ALIGN", (3, 1), (-1, -1), "RIGHT"),
            ]
        )
    )
    story.append(t)
    doc.build(story)
    return pdf_path


def _generate_l4_landscape_pdf(
    doc_name: str, claims: list[dict], flags: list[dict], output_dir: Path
) -> Path:
    """Layout L4: Landscape PDF with separated paid and reserve columns."""
    pdf_path = output_dir / f"{doc_name}.pdf"
    doc = SimpleDocTemplate(
        str(pdf_path),
        pagesize=landscape(letter),
        leftMargin=25,
        rightMargin=25,
        topMargin=25,
        bottomMargin=25,
    )
    styles = getSampleStyleSheet()

    story = [
        Paragraph(
            "<b>DETAILED COMPREHENSIVE COMMERCIAL LOSS RUN (LANDSCAPE)</b>", styles["Heading1"]
        ),
        Paragraph(
            "Insured: Beacon Commercial Enterprises | Policy: POL-BEA-1109 | Layout L4 Landscape",
            styles["Normal"],
        ),
        Spacer(1, 10),
    ]

    headers = [
        "Claim #",
        "Loss Date",
        "Status",
        "Policy Yr",
        "Indemnity Paid",
        "Expense Paid",
        "Indemnity Reserve",
        "Expense Reserve",
        "Total Incurred",
        "Claim Description",
    ]
    table_data = [headers]

    for c in claims:
        paid_val = Decimal(c["paid"])
        res_val = Decimal(c["reserved"])
        ind_paid = paid_val * Decimal("0.85")
        exp_paid = paid_val * Decimal("0.15")
        ind_res = res_val * Decimal("0.80")
        exp_res = res_val * Decimal("0.20")

        table_data.append(
            [
                c["claim_number"],
                c["date_of_loss"],
                c["status"],
                str(c["policy_year"]),
                f"${ind_paid:,.2f}",
                f"${exp_paid:,.2f}",
                f"${ind_res:,.2f}",
                f"${exp_res:,.2f}",
                f"${float(c['total_incurred']):,.2f}",
                c["cause"][:30],
            ]
        )

    t = Table(table_data, colWidths=[80, 60, 45, 55, 75, 70, 85, 75, 80, 140])
    t.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#334155")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 7.5),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
                ("ALIGN", (4, 1), (8, -1), "RIGHT"),
            ]
        )
    )
    story.append(t)
    doc.build(story)
    return pdf_path


def _generate_l5_excel(
    doc_name: str, claims: list[dict], flags: list[dict], output_dir: Path
) -> Path:
    """Layout L5: Excel workbook with merged header rows and formatted currency cells."""
    xlsx_path = output_dir / f"{doc_name}.xlsx"
    wb = Workbook()
    ws = wb.active
    ws.title = "Loss Run Details"

    # Title Block
    ws.merge_cells("A1:H1")
    ws["A1"] = "COMMERCIAL INSURANCE CLAIMS EXPERIENCE SCHEDULE"
    ws["A1"].font = Font(name="Calibri", size=14, bold=True, color="1E293B")
    ws["A1"].alignment = Alignment(horizontal="center")

    ws["A2"] = "Insured Name:"
    ws["B2"] = "Apex Precision Logistics Inc."
    ws["D2"] = "Evaluation Date:"
    ws["E2"] = "2026-01-15"

    ws["A3"] = "Layout:"
    ws["B3"] = "L5 - Merged Headers Excel Workbook (DEMO SYNTHETIC DATA)"

    # Headers
    headers = [
        "Claim Number",
        "Date of Loss",
        "Line of Business",
        "Claim Status",
        "Paid Loss",
        "Outstanding Reserve",
        "Total Incurred",
        "Incident Description",
    ]
    header_fill = PatternFill(start_color="1E293B", end_color="1E293B", fill_type="solid")
    header_font = Font(name="Calibri", size=10, bold=True, color="FFFFFF")
    thin_border = Border(
        left=Side(style="thin", color="CBD5E1"),
        right=Side(style="thin", color="CBD5E1"),
        top=Side(style="thin", color="CBD5E1"),
        bottom=Side(style="thin", color="CBD5E1"),
    )

    for col_idx, h in enumerate(headers, 1):
        cell = ws.cell(row=5, column=col_idx, value=h)
        cell.fill = header_fill
        cell.font = header_font
        cell.alignment = Alignment(horizontal="center", vertical="center")
        cell.border = thin_border

    # Data Rows
    for r_idx, c in enumerate(claims, 6):
        ws.cell(row=r_idx, column=1, value=c["claim_number"]).border = thin_border
        ws.cell(row=r_idx, column=2, value=c["date_of_loss"]).border = thin_border
        ws.cell(row=r_idx, column=3, value=c["line_of_business"]).border = thin_border
        ws.cell(row=r_idx, column=4, value=c["status"]).border = thin_border

        cell_paid = ws.cell(row=r_idx, column=5, value=float(c["paid"]))
        cell_paid.number_format = "$#,##0.00"
        cell_paid.border = thin_border

        cell_res = ws.cell(row=r_idx, column=6, value=float(c["reserved"]))
        cell_res.number_format = "$#,##0.00"
        cell_res.border = thin_border

        cell_inc = ws.cell(row=r_idx, column=7, value=float(c["total_incurred"]))
        cell_inc.number_format = "$#,##0.00"
        cell_inc.border = thin_border

        ws.cell(row=r_idx, column=8, value=c["cause"]).border = thin_border

    # Auto-adjust column widths
    for col_idx, col in enumerate(ws.columns, 1):
        max_len = max(len(str(cell.value or "")) for cell in col)
        col_letter = get_column_letter(col_idx)
        ws.column_dimensions[col_letter].width = max(max_len + 3, 12)

    wb.save(xlsx_path)
    return xlsx_path


def _generate_l6_scanned_pdf(
    doc_name: str, claims: list[dict], flags: list[dict], output_dir: Path
) -> Path:
    """Layout L6: Scanned / Degraded document layout simulating high-contrast scan for OCR."""
    pdf_path = output_dir / f"{doc_name}.pdf"
    doc = SimpleDocTemplate(
        str(pdf_path), pagesize=letter, leftMargin=35, rightMargin=35, topMargin=35, bottomMargin=35
    )
    styles = getSampleStyleSheet()

    # Monospace font to simulate typed legacy scan
    mono_style = ParagraphStyle(
        "MonoScan",
        parent=styles["Normal"],
        fontName="Courier",
        fontSize=8,
        leading=11,
        textColor=colors.HexColor("#111827"),
    )
    title_style = ParagraphStyle(
        "MonoTitle",
        parent=styles["Heading2"],
        fontName="Courier-Bold",
        fontSize=12,
        leading=15,
        textColor=colors.HexColor("#000000"),
    )

    story = [
        Paragraph("CONFIDENTIAL CARRIER LOSS RUN (ARCHIVED SCAN)", title_style),
        Paragraph("================================================================", mono_style),
        Paragraph(
            "INSURED: SUMMIT HORIZON MFG | AGENT CODE: 884-219 | FORMAT: L6 SCAN", mono_style
        ),
        Paragraph("EVALUATION: 01/15/2026 | ALL AMOUNTS IN USD | SYNTHETIC POC ONLY", mono_style),
        Paragraph("================================================================", mono_style),
        Spacer(1, 10),
    ]

    header_line = (
        f"{'CLAIM NO':<16} {'DATE':<12} {'STATUS':<8} {'PAID':<12} {'RESERVE':<12} {'INCURRED':<12}"
    )
    story.append(Paragraph(f"<b>{header_line}</b>", mono_style))
    story.append(Paragraph("-" * 72, mono_style))

    for c in claims:
        line = f"{c['claim_number']:<16} {c['date_of_loss']:<12} {c['status']:<8} ${float(c['paid']):>9,.2f}  ${float(c['reserved']):>9,.2f}  ${float(c['total_incurred']):>9,.2f}"
        story.append(Paragraph(line, mono_style))

    doc.build(story)
    return pdf_path


def generate_all_synthetic_loss_runs(output_dir: Path | None = None) -> list[dict]:
    """Generate 24 synthetic loss runs (4 per layout L1-L6) with companion ground-truth JSON files."""
    target_dir = output_dir or (settings.SYNTHETIC_DATA_DIR / "loss_runs")
    target_dir.mkdir(parents=True, exist_ok=True)

    layouts = [
        ("L1", "clean_tabular_pdf", _generate_l1_clean_pdf),
        ("L2", "multiline_wrapped_pdf", _generate_l2_multiline_pdf),
        ("L3", "grouped_subtotals_pdf", _generate_l3_grouped_subtotals_pdf),
        ("L4", "landscape_split_pdf", _generate_l4_landscape_pdf),
        ("L5", "excel_workbook", _generate_l5_excel),
        ("L6", "scanned_ocr_pdf", _generate_l6_scanned_pdf),
    ]

    generated_docs = []

    for layout_id, layout_name, generator_fn in layouts:
        for idx in range(1, 5):
            doc_name = f"LR_{layout_id}_{idx:02d}"
            claims, flags = _create_synthetic_claims_data(doc_index=idx, layout_id=layout_id)

            file_path = generator_fn(doc_name, claims, flags, target_dir)

            # Calculate ground-truth statistics deterministically
            total_paid = sum(Decimal(c["paid"]) for c in claims)
            total_reserved = sum(Decimal(c["reserved"]) for c in claims)
            total_incurred = sum(Decimal(c["total_incurred"]) for c in claims)
            large_loss_count = sum(
                1 for c in claims if Decimal(c["total_incurred"]) >= Decimal("50000.00")
            )
            open_count = sum(1 for c in claims if c["status"] == "Open")
            closed_count = sum(1 for c in claims if c["status"] == "Closed")

            gt_data = {
                "document_id": doc_name,
                "layout_id": layout_id,
                "layout_name": layout_name,
                "filename": file_path.name,
                "file_path": str(file_path),
                "total_claims_count": len(claims),
                "open_claims_count": open_count,
                "closed_claims_count": closed_count,
                "total_paid": str(total_paid),
                "total_reserved": str(total_reserved),
                "total_incurred": str(total_incurred),
                "large_loss_count": large_loss_count,
                "seeded_flags": flags,
                "claims": claims,
            }

            gt_path = target_dir / f"{doc_name}_ground_truth.json"
            gt_path.write_text(json.dumps(gt_data, indent=2), encoding="utf-8")

            logger.info(
                "loss_run_generated", doc=doc_name, layout=layout_id, claims_count=len(claims)
            )
            generated_docs.append(gt_data)

    return generated_docs


if __name__ == "__main__":
    generate_all_synthetic_loss_runs()
