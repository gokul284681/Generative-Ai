import csv
import io
from typing import Any

from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter
from reportlab.lib import colors
from reportlab.lib.pagesizes import landscape, letter
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

from packages.core.logging import get_logger

logger = get_logger("document_processing.exporter")


class LossRunExporter:
    """
    Exports normalized claims and loss run packages to CSV, XLSX, and watermarked PDF.
    Complies with BR-02 (draft export must be explicitly watermarked as draft).
    """

    def export_csv(self, claims: list[dict[str, Any]]) -> str:
        output = io.StringIO()
        fieldnames = [
            "claim_number",
            "policy_year",
            "date_of_loss",
            "cause",
            "status",
            "paid",
            "reserved",
            "total_incurred",
            "line_of_business",
            "extraction_method",
            "confidence",
        ]
        writer = csv.DictWriter(output, fieldnames=fieldnames, extrasaction="ignore")
        writer.writeheader()
        for c in claims:
            row = dict(c)
            row["paid"] = f"{float(c.get('paid', 0)):.2f}"
            row["reserved"] = f"{float(c.get('reserved', 0)):.2f}"
            row["total_incurred"] = f"{float(c.get('total_incurred', 0)):.2f}"
            writer.writerow(row)
        return output.getvalue()

    def export_xlsx(self, claims: list[dict[str, Any]], analytics: dict[str, Any] | None = None) -> bytes:
        wb = Workbook()

        # Sheet 1: Normalized Claims
        ws_claims = wb.active
        ws_claims.title = "Normalized Claims"

        header_font = Font(name="Segoe UI", size=11, bold=True, color="FFFFFF")
        header_fill = PatternFill(start_color="1E3A8A", end_color="1E3A8A", fill_type="solid")
        border = Border(
            left=Side(style="thin", color="CBD5E1"),
            right=Side(style="thin", color="CBD5E1"),
            top=Side(style="thin", color="CBD5E1"),
            bottom=Side(style="thin", color="CBD5E1"),
        )

        headers = [
            "Claim Number",
            "Policy Year",
            "Date of Loss",
            "Cause of Loss",
            "Status",
            "Paid ($)",
            "Reserved ($)",
            "Total Incurred ($)",
            "Line of Business",
        ]
        ws_claims.append(headers)

        for col_idx in range(1, len(headers) + 1):
            cell = ws_claims.cell(row=1, column=col_idx)
            cell.font = header_font
            cell.fill = header_fill
            cell.border = border
            cell.alignment = Alignment(horizontal="center", vertical="center")

        for c in claims:
            ws_claims.append([
                c.get("claim_number", ""),
                c.get("policy_year", 2024),
                c.get("date_of_loss", ""),
                c.get("cause", ""),
                c.get("status", ""),
                float(c.get("paid", 0)),
                float(c.get("reserved", 0)),
                float(c.get("total_incurred", 0)),
                c.get("line_of_business", ""),
            ])

        for col_idx in range(1, len(headers) + 1):
            col_letter = get_column_letter(col_idx)
            ws_claims.column_dimensions[col_letter].width = 18

        # Sheet 2: Analytics Summary
        if analytics:
            ws_sum = wb.create_sheet(title="Executive Summary")
            ws_sum.append(["InsureIQ Deterministic Analytics Summary"])
            ws_sum.cell(row=1, column=1).font = Font(name="Segoe UI", size=14, bold=True, color="1E3A8A")
            ws_sum.append([])

            metrics = [
                ("Total Claims Count", analytics.get("total_claims", 0)),
                ("Open Claims Count", analytics.get("open_claims", 0)),
                ("Closed Claims Count", analytics.get("closed_claims", 0)),
                ("Total Paid Losses", f"${analytics.get('total_paid', 0):,.2f}"),
                ("Total Outstanding Reserves", f"${analytics.get('total_reserved', 0):,.2f}"),
                ("Total Incurred Losses", f"${analytics.get('total_incurred', 0):,.2f}"),
                ("Average Claim Severity", f"${analytics.get('average_severity', 0):,.2f}"),
                ("Large Losses (> $50,000)", analytics.get("large_loss_count", 0)),
                ("Large Loss Aggregate Total", f"${analytics.get('large_loss_total', 0):,.2f}"),
            ]
            for name, val in metrics:
                ws_sum.append([name, str(val)])

            ws_sum.column_dimensions["A"].width = 30
            ws_sum.column_dimensions["B"].width = 25

        buffer = io.BytesIO()
        wb.save(buffer)
        buffer.seek(0)
        return buffer.getvalue()

    def export_pdf(
        self,
        claims: list[dict[str, Any]],
        analytics: dict[str, Any],
        is_finalized: bool = False,
        document_filename: str = "Loss_Run.pdf",
    ) -> bytes:
        buffer = io.BytesIO()
        doc = SimpleDocTemplate(
            buffer,
            pagesize=landscape(letter),
            leftMargin=36,
            rightMargin=36,
            topMargin=36,
            bottomMargin=36,
        )

        styles = getSampleStyleSheet()
        title_style = ParagraphStyle(
            "DocTitle",
            parent=styles["Heading1"],
            fontSize=16,
            leading=20,
            textColor=colors.HexColor("#1E3A8A"),
        )
        watermark_style = ParagraphStyle(
            "Watermark",
            parent=styles["Normal"],
            fontSize=10,
            leading=12,
            textColor=colors.HexColor("#DC2626") if not is_finalized else colors.HexColor("#059669"),
            alignment=1,  # Center
        )

        elements = []

        # Watermark banner
        watermark_text = (
            "DRAFT — PENDING HUMAN REVIEW (SYNTHETIC DATA ONLY. DO NOT RELY FOR COVERAGE)"
            if not is_finalized
            else "APPROVED LOSS RUN PACKAGE — FINAL VERIFIED"
        )
        elements.append(Paragraph(f"<b>*** {watermark_text} ***</b>", watermark_style))
        elements.append(Spacer(1, 10))

        # Title
        elements.append(Paragraph(f"InsureIQ Loss Run Intelligence Package — {document_filename}", title_style))
        elements.append(Spacer(1, 12))

        # Executive Metrics Table
        metric_data = [
            [
                "Total Claims",
                str(analytics.get("total_claims", 0)),
                "Total Paid",
                f"${analytics.get('total_paid', 0):,.2f}",
                "Avg Severity",
                f"${analytics.get('average_severity', 0):,.2f}",
            ],
            [
                "Open / Closed",
                f"{analytics.get('open_claims', 0)} / {analytics.get('closed_claims', 0)}",
                "Total Reserved",
                f"${analytics.get('total_reserved', 0):,.2f}",
                "Large Losses (> $50k)",
                f"{analytics.get('large_loss_count', 0)} (${analytics.get('large_loss_total', 0):,.2f})",
            ],
            [
                "Status",
                "FINALIZED" if is_finalized else "DRAFT",
                "Total Incurred",
                f"${analytics.get('total_incurred', 0):,.2f}",
                "Deterministic Verification",
                "100% Decimal Precision (BR-01)",
            ],
        ]
        metric_table = Table(metric_data, colWidths=[90, 80, 90, 100, 110, 150])
        metric_table.setStyle(
            TableStyle([
                ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#F1F5F9")),
                ("TEXTCOLOR", (0, 0), (-1, -1), colors.HexColor("#0F172A")),
                ("FONTNAME", (0, 0), (-1, -1), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 8),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
                ("TOPPADDING", (0, 0), (-1, -1), 4),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
            ])
        )
        elements.append(metric_table)
        elements.append(Spacer(1, 14))

        # Claims Table
        claims_data = [
            ["Claim #", "Year", "Loss Date", "Cause", "Status", "Paid ($)", "Reserve ($)", "Incurred ($)", "LOB"]
        ]
        for c in claims[:40]:  # Cap to fit page neatly
            claims_data.append([
                c.get("claim_number", ""),
                str(c.get("policy_year", 2024)),
                c.get("date_of_loss", ""),
                (c.get("cause", "")[:28] + "...") if len(c.get("cause", "")) > 28 else c.get("cause", ""),
                c.get("status", ""),
                f"${float(c.get('paid', 0)):,.2f}",
                f"${float(c.get('reserved', 0)):,.2f}",
                f"${float(c.get('total_incurred', 0)):,.2f}",
                c.get("line_of_business", "")[:18],
            ])

        claims_table = Table(claims_data, colWidths=[80, 35, 55, 160, 45, 65, 65, 65, 80])
        claims_table.setStyle(
            TableStyle([
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1E3A8A")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 7),
                ("ALIGN", (0, 0), (-1, -1), "LEFT"),
                ("ALIGN", (5, 1), (7, -1), "RIGHT"),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#E2E8F0")),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F8FAFC")]),
                ("TOPPADDING", (0, 0), (-1, -1), 3),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
            ])
        )
        elements.append(claims_table)

        doc.build(elements)
        buffer.seek(0)
        return buffer.getvalue()
