from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

from packages.core.config import settings
from packages.core.logging import get_logger

logger = get_logger("synthetic.carriers")

CARRIERS_DATA = [
    {
        "name": "Northwind Mutual",
        "slug": "northwind_mutual",
        "title": "Commercial Middle-Market Appetite & Underwriting Guidelines",
        "effective_date": "2026-01-01",
        "version": "v2026.1",
        "lines": ["Commercial General Liability", "Commercial Property", "Commercial Auto"],
        "target_industries": [
            "Wholesale durable goods distribution",
            "Light assembly and component manufacturing",
            "Professional office and business services",
            "Retail stores (single and multi-location up to 10 stores)",
        ],
        "hard_exclusions": [
            "Heavy manufacturing and chemical processing",
            "Roofing and exterior siding contractors",
            "Habitational properties exceeding 4 stories or 50 units",
            "Logging, lumber milling, and forestry operations",
            "Fireworks, explosives, and munitions manufacturing",
        ],
        "financial_limits": {
            "max_annual_revenue": "$50,000,000",
            "max_property_tiv_per_location": "$25,000,000",
            "max_vehicle_fleet": "25 power units",
            "loss_ratio_threshold": "3-year loss ratio must be below 45%",
        },
        "submission_requirements": [
            "Completed ACORD 125 and applicable line applications",
            "Currently valued carrier loss runs for prior 4 years",
            "Statement of Values (SOV) for property schedules",
            "Driver list with MVRs for auto coverage",
        ],
    },
    {
        "name": "Pinecrest Casualty",
        "slug": "pinecrest_casualty",
        "title": "Transportation, Logistics & Fleet Underwriting Guide",
        "effective_date": "2026-01-01",
        "version": "v2026.1",
        "lines": ["Commercial Auto", "Motor Truck Cargo", "Workers Compensation"],
        "target_industries": [
            "Local and regional freight trucking (under 250 miles radius)",
            "Courier and last-mile package delivery fleets",
            "Specialized refrigerated freight and grocery distribution",
            "Intermodal drayage and container transfer operations",
        ],
        "hard_exclusions": [
            "Long-haul interstate trucking with operating radius exceeding 250 miles",
            "Hazardous materials (HAZMAT) class 1, 2, or 7 transport",
            "Automobile repossession and towing services",
            "Passenger bus or livery transit services",
        ],
        "financial_limits": {
            "max_vehicle_fleet": "75 power units",
            "max_driver_turnover": "Driver turnover rate must not exceed 40%",
            "min_operating_history": "Minimum 3 years continuous operating authority",
            "loss_ratio_threshold": "Prior 3-year auto loss ratio below 50%",
        },
        "submission_requirements": [
            "CAB report and safety measurement system (SMS) scores",
            "Equipment schedule with VINs, year, make, and GVWR",
            "Documented fleet maintenance and telematics program details",
            "Prior 5 years commercial auto loss runs",
        ],
    },
    {
        "name": "Harbor Shield",
        "slug": "harbor_shield",
        "title": "Commercial Property & Marine Underwriting Guide",
        "effective_date": "2026-01-01",
        "version": "v2026.1",
        "lines": ["Commercial Property", "Inland Marine", "Excess Casualty"],
        "target_industries": [
            "Port facilities and intermodal terminals",
            "Coastal warehousing and cold storage logistics",
            "Marine contractors and vessel service facilities",
            "High-value coastal commercial office and research parks",
        ],
        "hard_exclusions": [
            "Unmitigated properties located in FEMA Special Flood Hazard Areas (Zone A or V)",
            "Wood-frame residential habitational structures exceeding $5M TIV",
            "Open storage yards without perimeter intrusion security",
            "Vacant or unoccupied industrial facilities",
        ],
        "financial_limits": {
            "max_annual_revenue": "$100,000,000",
            "max_location_tiv": "$50,000,000",
            "named_storm_deductible": "Minimum 5% named storm deductible for coastal tier 1",
            "loss_ratio_threshold": "Prior 5-year property loss ratio under 40%",
        },
        "submission_requirements": [
            "Comprehensive Statement of Values with COPE details",
            "Flood elevation certificates for coastal locations",
            "Roof inspection reports for structures over 15 years old",
            "Loss runs currently valued within 60 days",
        ],
    },
    {
        "name": "Summit Mutual",
        "slug": "summit_mutual",
        "title": "Professional Liability, Tech E&O & Cyber Underwriting Guide",
        "effective_date": "2026-01-01",
        "version": "v2026.1",
        "lines": ["Errors & Omissions (E&O)", "Directors & Officers (D&O)", "Cyber Liability"],
        "target_industries": [
            "Software as a Service (SaaS) and enterprise tech providers",
            "IT staffing, systems integration, and cybersecurity consultants",
            "Management consulting and market research firms",
            "Architectural, engineering, and environmental design firms",
        ],
        "hard_exclusions": [
            "Cryptocurrency, digital asset, or blockchain development",
            "Third-party payment gateways and money service businesses (MSB)",
            "Adult entertainment and gambling platforms",
            "High-frequency algorithmic trading software development",
        ],
        "financial_limits": {
            "max_annual_revenue": "$35,000,000",
            "min_profitable_history": "Minimum 2 years profitable operations",
            "mandatory_controls": "Mandatory Multi-Factor Authentication (MFA) on all access",
            "loss_ratio_threshold": "Zero prior E&O claims exceeding $25,000 in past 5 years",
        },
        "submission_requirements": [
            "Completed Tech E&O / Cyber supplement application",
            "Sample customer master service agreements (MSAs) and limitation of liability clauses",
            "Incident response plan and backup continuity documentation",
            "Prior 5 years carrier loss runs",
        ],
    },
    {
        "name": "BlueRidge Insurance",
        "slug": "blueridge_insurance",
        "title": "Regional Manufacturing, Industrial & Distribution Guide",
        "effective_date": "2026-01-01",
        "version": "v2026.1",
        "lines": [
            "Commercial Package (CMP)",
            "General Liability",
            "Equipment Breakdown",
            "Commercial Umbrella",
        ],
        "target_industries": [
            "Precision metal fabrication and CNC machining",
            "Food and beverage processing and commercial packaging",
            "Plastics injection molding and thermoforming",
            "Wholesale building materials and industrial hardware distribution",
        ],
        "hard_exclusions": [
            "Chemical synthesis, refining, and industrial solvents",
            "Primary explosives and propellant manufacture",
            "Foundries operating uncontained molten metal operations",
            "Consumer sporting equipment with head impact exposure",
        ],
        "financial_limits": {
            "max_annual_revenue": "$40,000,000",
            "max_employee_count": "250 full-time employees",
            "min_management_experience": "Minimum 5 years continuous management in trade",
            "loss_ratio_threshold": "Prior 5-year combined loss ratio under 45%",
        },
        "submission_requirements": [
            "Quality control and product safety inspection protocols",
            "Equipment maintenance logs for key production machinery",
            "ACORD applications with complete line details",
            "Currently valued carrier loss runs for past 5 years",
        ],
    },
    {
        "name": "Orion Specialty",
        "slug": "orion_specialty",
        "title": "Excess, Surplus & High-Hazard Non-Standard Guidelines",
        "effective_date": "2026-01-01",
        "version": "v2026.1",
        "lines": ["Environmental Liability", "Excess Casualty", "Non-Standard General Liability"],
        "target_industries": [
            "Environmental remediation contractors and soil decontamination",
            "Asbestos, lead, and hazardous waste abatement contractors",
            "Commercial demolition and structural dismantling",
            "High-hazard specialty trade contractors and crane operators",
        ],
        "hard_exclusions": [
            "Nuclear waste handling and radioactive disposal",
            "Offshore deepwater oil and gas operations",
            "Uncertified contractors without OSHA / EPA certified training programs",
            "Residential tract home development exceeding 25 units per year",
        ],
        "financial_limits": {
            "min_annual_premium": "$25,000 minimum policy premium",
            "excess_attachment_points": "Minimum underlying attachment of $1,000,000",
            "max_aggregate_limit": "$10,000,000 policy aggregate limit",
            "loss_ratio_threshold": "Accounts with adverse loss history considered with deductible buy-ups",
        },
        "submission_requirements": [
            "Detailed job history of largest 5 projects in past 3 years",
            "Certificates of insurance for all tier-1 subcontractors",
            "Corporate health and safety manual (HASP)",
            "Currently valued carrier loss runs for past 5 years",
        ],
    },
]


def generate_carrier_markdown(carrier: dict, output_dir: Path) -> Path:
    """Generate Markdown version of carrier appetite guide."""
    filename = output_dir / f"{carrier['slug']}_appetite_guide.md"
    content = f"""# {carrier["name"]}
## {carrier["title"]}
* **Effective Date:** {carrier["effective_date"]}
* **Version:** {carrier["version"]}
* **Policy Environment:** SYNTHETIC DATA ONLY — FOR DEMONSTRATION PURPOSES ONLY

---

### Section 1: Carrier Overview & Target Lines of Business
{carrier["name"]} provides underwriting solutions for selected commercial accounts.
Primary lines of business written:
{chr(10).join(f"- {line}" for line in carrier["lines"])}

---

### Section 2: Eligible Classes of Business & Target Operations
Accounts engaged in the following business activities represent preferred target appetite:
{chr(10).join(f"- {item}" for item in carrier["target_industries"])}

---

### Section 3: Ineligible Operations & Hard Exclusions (Deterministic Rules)
The following classes of business and operating profiles are strictly excluded from underwriting consideration.
No exceptions or discretionary overrides are permitted:
{chr(10).join(f"- {item} [RULE: EXCLUDED]" for item in carrier["hard_exclusions"])}

---

### Section 4: Underwriting Thresholds & Exposure Limits
Underwriting appetite is subject to the following quantitative criteria:
{chr(10).join(f"- **{k.replace('_', ' ').title()}:** {v}" for k, v in carrier["financial_limits"].items())}

---

### Section 5: Mandatory Submission Package Requirements
Complete broker submissions must include:
{chr(10).join(f"- {item}" for item in carrier["submission_requirements"])}
"""
    filename.write_text(content, encoding="utf-8")
    return filename


def generate_carrier_pdf(carrier: dict, output_dir: Path) -> Path:
    """Generate formatted PDF version of carrier appetite guide using ReportLab."""
    pdf_path = output_dir / f"{carrier['slug']}_appetite_guide.pdf"
    doc = SimpleDocTemplate(
        str(pdf_path),
        pagesize=letter,
        rightMargin=40,
        leftMargin=40,
        topMargin=40,
        bottomMargin=40,
    )
    styles = getSampleStyleSheet()

    # Custom styles
    title_style = ParagraphStyle(
        "CarrierTitle",
        parent=styles["Heading1"],
        fontName="Helvetica-Bold",
        fontSize=18,
        leading=22,
        textColor=colors.HexColor("#1e293b"),
    )
    subtitle_style = ParagraphStyle(
        "CarrierSubtitle",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=11,
        leading=14,
        textColor=colors.HexColor("#475569"),
    )
    section_heading = ParagraphStyle(
        "SectionHeading",
        parent=styles["Heading2"],
        fontName="Helvetica-Bold",
        fontSize=13,
        leading=16,
        textColor=colors.HexColor("#0f766e"),
        spaceBefore=10,
        spaceAfter=5,
    )
    body_style = ParagraphStyle(
        "BodyTextCustom",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=9.5,
        leading=13,
        textColor=colors.HexColor("#334155"),
    )

    story = []

    # Header Banner
    story.append(Paragraph(f"<b>{carrier['name']}</b>", title_style))
    story.append(
        Paragraph(f"{carrier['title']} | Effective: {carrier['effective_date']}", subtitle_style)
    )
    story.append(
        Paragraph(
            "<i>DEMO / POC — SYNTHETIC DATA ONLY. FICTIONAL CARRIER GUIDELINES.</i>", subtitle_style
        )
    )
    story.append(Spacer(1, 12))

    # Section 1
    story.append(Paragraph("Section 1: Eligible Lines of Business", section_heading))
    lines_text = "<br/>".join(f"• {line}" for line in carrier["lines"])
    story.append(Paragraph(lines_text, body_style))
    story.append(Spacer(1, 8))

    # Section 2
    story.append(Paragraph("Section 2: Preferred Target Industries & Operations", section_heading))
    target_text = "<br/>".join(f"• {ind}" for ind in carrier["target_industries"])
    story.append(Paragraph(target_text, body_style))
    story.append(Spacer(1, 8))

    # Section 3: Hard Exclusions
    story.append(
        Paragraph("Section 3: Ineligible Operations & Strict Hard Exclusions", section_heading)
    )
    excl_text = "<br/>".join(
        f"<b>[HARD EXCLUSION]</b> {excl}" for excl in carrier["hard_exclusions"]
    )
    story.append(Paragraph(excl_text, body_style))
    story.append(Spacer(1, 8))

    # Section 4: Quantitative Limits Table
    story.append(Paragraph("Section 4: Underwriting Exposure Limits & Thresholds", section_heading))
    table_data = [["Parameter", "Underwriting Limit"]]
    for k, v in carrier["financial_limits"].items():
        table_data.append([k.replace("_", " ").title(), str(v)])

    t = Table(table_data, colWidths=[200, 320])
    t.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0f766e")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 9),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
                ("TOPPADDING", (0, 0), (-1, -1), 4),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
            ]
        )
    )
    story.append(t)
    story.append(Spacer(1, 10))

    # Section 5: Submissions
    story.append(Paragraph("Section 5: Submission Requirements", section_heading))
    sub_text = "<br/>".join(f"• {item}" for item in carrier["submission_requirements"])
    story.append(Paragraph(sub_text, body_style))

    doc.build(story)
    return pdf_path


def generate_all_carrier_guides(output_dir: Path | None = None) -> list[dict]:
    """Generate both Markdown and PDF versions of all 6 synthetic carrier guides."""
    target_dir = output_dir or (settings.SYNTHETIC_DATA_DIR / "carriers")
    target_dir.mkdir(parents=True, exist_ok=True)

    results = []
    for c in CARRIERS_DATA:
        md_file = generate_carrier_markdown(c, target_dir)
        pdf_file = generate_carrier_pdf(c, target_dir)
        logger.info(
            "carrier_guide_generated", carrier=c["name"], md=str(md_file), pdf=str(pdf_file)
        )
        results.append(
            {
                "carrier_name": c["name"],
                "slug": c["slug"],
                "title": c["title"],
                "md_path": str(md_file),
                "pdf_path": str(pdf_file),
                "metadata": c,
            }
        )
    return results


if __name__ == "__main__":
    generate_all_carrier_guides()
