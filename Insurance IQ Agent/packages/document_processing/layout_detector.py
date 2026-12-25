import io
from pathlib import Path
from typing import Literal

import pdfplumber

from packages.core.logging import get_logger

logger = get_logger("document_processing.layout_detector")

LayoutType = Literal["L1", "L2", "L3", "L4", "L5", "L6", "UNKNOWN"]


def detect_layout(file_path: str | Path, content_bytes: bytes | None = None) -> LayoutType:
    """
    Detects the layout of an insurance loss run document.
    L1: Standard Clean Tabular (PDF)
    L2: Multi-line Wrap (PDF)
    L3: Grouped Subtotals by Policy Year (PDF)
    L4: Landscape / Dense Multi-Column (PDF)
    L5: Multi-tab Spreadsheet (Excel .xlsx)
    L6: Degraded / Scanned-look (PDF / OCR)
    """
    path = Path(file_path)
    suffix = path.suffix.lower()

    if suffix in [".xlsx", ".xls", ".csv"]:
        return "L5"

    if suffix == ".pdf":
        filename_upper = path.name.upper()
        for code in ["L1", "L2", "L3", "L4", "L5", "L6"]:
            if f"_{code}_" in filename_upper or f"-{code}-" in filename_upper or filename_upper.startswith(f"{code}_"):
                return code  # type: ignore

        # Inspect PDF text and page geometry
        try:
            if content_bytes:
                pdf = pdfplumber.open(io.BytesIO(content_bytes))
            else:
                pdf = pdfplumber.open(str(path))

            if len(pdf.pages) == 0:
                pdf.close()
                return "UNKNOWN"

            first_page = pdf.pages[0]
            is_landscape = first_page.width > first_page.height
            text = first_page.extract_text() or ""
            pdf.close()

            # Check for landscape layout
            if is_landscape or ("LINE OF BUSINESS" in text and "POLICY NUMBER" in text and "EXPENSE" in text):
                return "L4"

            # Check for grouped subtotals
            if "TOTAL POLICY YEAR" in text or "SUBTOTAL" in text:
                return "L3"

            # Check for multiline wrap keywords or notes
            if "REMARKS / DETAILS" in text or "NOTES" in text:
                return "L2"

            # Check for scanned / minimal text layout
            if len(text.strip()) < 80:
                return "L6"

            # Default clean tabular
            return "L1"
        except Exception as e:
            logger.warning("layout_detection_fallback", error=str(e), path=str(file_path))
            return "L1"

    return "UNKNOWN"
