import hashlib
import json
from pathlib import Path

from packages.core.config import settings
from packages.core.logging import get_logger, setup_logging
from packages.db.models import CarrierGuide, Submission
from packages.db.session import SessionLocal, init_db
from packages.synthetic.adversarial_generator import generate_adversarial_fixtures
from packages.synthetic.benchmark_generator import (
    RAG_BENCHMARK_CASES,
    SYNTHETIC_SUBMISSIONS_DATA,
    generate_benchmark_assets,
)
from packages.synthetic.carrier_generator import generate_all_carrier_guides
from packages.synthetic.loss_run_generator import generate_all_synthetic_loss_runs

setup_logging("INFO")
logger = get_logger("synthetic.orchestrator")


def _compute_sha256(file_path: Path) -> str:
    """Compute hex SHA-256 digest of file."""
    h = hashlib.sha256()
    with open(file_path, "rb") as f:
        while chunk := f.read(65536):
            h.update(chunk)
    return h.hexdigest()


def seed_synthetic_database():
    """Populate database with synthetic carrier guides and submissions."""
    init_db()
    with SessionLocal() as db:
        # 1. Seed Carrier Guides
        carrier_dir = settings.SYNTHETIC_DATA_DIR / "carriers"
        carrier_guides_data = [
            (
                "cg-northwind",
                "Northwind Mutual",
                "Commercial Middle-Market Appetite & Underwriting Guidelines",
                "northwind_mutual_appetite_guide.pdf",
            ),
            (
                "cg-pinecrest",
                "Pinecrest Casualty",
                "Transportation, Logistics & Fleet Underwriting Guide",
                "pinecrest_casualty_appetite_guide.pdf",
            ),
            (
                "cg-harbor",
                "Harbor Shield",
                "Commercial Property & Marine Underwriting Guide",
                "harbor_shield_appetite_guide.pdf",
            ),
            (
                "cg-summit",
                "Summit Mutual",
                "Professional Liability, Tech E&O & Cyber Underwriting Guide",
                "summit_mutual_appetite_guide.pdf",
            ),
            (
                "cg-blueridge",
                "BlueRidge Insurance",
                "Regional Manufacturing, Industrial & Distribution Guide",
                "blueridge_insurance_appetite_guide.pdf",
            ),
            (
                "cg-orion",
                "Orion Specialty",
                "Excess, Surplus & High-Hazard Non-Standard Guidelines",
                "orion_specialty_appetite_guide.pdf",
            ),
        ]

        for cg_id, c_name, title, pdf_name in carrier_guides_data:
            existing = db.query(CarrierGuide).filter(CarrierGuide.id == cg_id).first()
            pdf_path = carrier_dir / pdf_name
            if not existing:
                db.add(
                    CarrierGuide(
                        id=cg_id,
                        carrier_name=c_name,
                        title=title,
                        effective_date="2026-01-01",
                        file_path=str(pdf_path),
                        is_active=True,
                    )
                )

        # 2. Seed Submissions
        for sub_item in SYNTHETIC_SUBMISSIONS_DATA:
            sub_id = sub_item["submission_id"].lower()
            existing_sub = db.query(Submission).filter(Submission.id == sub_id).first()
            if not existing_sub:
                db.add(
                    Submission(
                        id=sub_id,
                        tenant_id="tenant-1",
                        client_name=sub_item["client_name"],
                        exposures_json=sub_item["exposures"],
                        status="DRAFT",
                    )
                )

        db.commit()
        logger.info("database_seeded_with_carriers_and_submissions")


def run_full_synthetic_generation() -> dict:
    """
    Orchestrate generation of 100% of synthetic test data:
    - 6 Carrier Appetite Guides (MD and PDF)
    - 24 Loss Runs (L1-L6, 4 each in PDF and XLSX) + 24 Ground-Truth JSONs
    - 5 Adversarial and boundary test fixtures
    - 30 Labeled RAG benchmark cases
    - 8 Synthetic Client Submissions
    - Complete SHA-256 Manifest
    """
    logger.info("starting_full_synthetic_generation", seed=42)

    # 1. Carrier Guides
    carriers = generate_all_carrier_guides()

    # 2. Loss Runs
    loss_runs = generate_all_synthetic_loss_runs()

    # 3. Adversarial Fixtures
    adversarial = generate_adversarial_fixtures()

    # 4. Benchmarks & Submissions
    rag_path, sub_path = generate_benchmark_assets()

    # 5. Database Seeding
    seed_synthetic_database()

    # 6. Generate Manifest
    manifest_entries = []
    base_dir = settings.SYNTHETIC_DATA_DIR

    all_files = list(base_dir.rglob("*.*"))
    for file_path in all_files:
        if file_path.name == "ground_truth_manifest.json":
            continue
        rel_path = file_path.relative_to(base_dir)
        manifest_entries.append(
            {
                "path": str(rel_path).replace("\\", "/"),
                "filename": file_path.name,
                "size_bytes": file_path.stat().st_size,
                "sha256": _compute_sha256(file_path),
                "category": rel_path.parts[0] if len(rel_path.parts) > 1 else "root",
            }
        )

    manifest_data = {
        "generator_version": "1.0.0",
        "random_seed": 42,
        "total_files": len(manifest_entries),
        "summary": {
            "carrier_guides": len(carriers),
            "loss_runs": len(loss_runs),
            "adversarial_fixtures": len(adversarial),
            "rag_benchmarks": len(RAG_BENCHMARK_CASES),
            "synthetic_submissions": len(SYNTHETIC_SUBMISSIONS_DATA),
        },
        "files": manifest_entries,
    }

    manifest_file = base_dir / "ground_truth_manifest.json"
    manifest_file.write_text(json.dumps(manifest_data, indent=2), encoding="utf-8")

    logger.info(
        "full_synthetic_generation_complete",
        total_files=len(manifest_entries),
        manifest_path=str(manifest_file),
    )
    return manifest_data


if __name__ == "__main__":
    run_full_synthetic_generation()
