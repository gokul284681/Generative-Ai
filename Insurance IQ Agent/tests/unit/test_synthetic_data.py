import json

from packages.core.config import settings
from packages.db.models import CarrierGuide, Submission
from packages.db.session import SessionLocal
from packages.synthetic.generate_all import run_full_synthetic_generation


def test_synthetic_data_full_generation():
    """Verify that synthetic generation runs and produces 100% of required assets."""
    manifest = run_full_synthetic_generation()

    assert manifest["total_files"] >= 50
    assert manifest["summary"]["carrier_guides"] == 6
    assert manifest["summary"]["loss_runs"] == 24
    assert manifest["summary"]["adversarial_fixtures"] == 5
    assert manifest["summary"]["rag_benchmarks"] == 30
    assert manifest["summary"]["synthetic_submissions"] == 8

    # Verify Carrier Guides
    carrier_dir = settings.SYNTHETIC_DATA_DIR / "carriers"
    expected_slugs = [
        "northwind_mutual",
        "pinecrest_casualty",
        "harbor_shield",
        "summit_mutual",
        "blueridge_insurance",
        "orion_specialty",
    ]
    for slug in expected_slugs:
        md_file = carrier_dir / f"{slug}_appetite_guide.md"
        pdf_file = carrier_dir / f"{slug}_appetite_guide.pdf"
        assert md_file.exists(), f"Missing carrier markdown: {md_file}"
        assert pdf_file.exists(), f"Missing carrier PDF: {pdf_file}"
        assert pdf_file.stat().st_size > 1000

    # Verify Loss Runs (L1-L6, 4 each)
    lr_dir = settings.SYNTHETIC_DATA_DIR / "loss_runs"
    for layout in ["L1", "L2", "L3", "L4", "L5", "L6"]:
        for idx in range(1, 5):
            doc_id = f"LR_{layout}_{idx:02d}"
            ext = ".xlsx" if layout == "L5" else ".pdf"
            doc_file = lr_dir / f"{doc_id}{ext}"
            gt_file = lr_dir / f"{doc_id}_ground_truth.json"

            assert doc_file.exists(), f"Missing loss run document: {doc_file}"
            assert gt_file.exists(), f"Missing ground truth file: {gt_file}"

            # Validate ground truth JSON structure
            with open(gt_file, "r", encoding="utf-8") as f:
                gt_data = json.load(f)
                assert gt_data["document_id"] == doc_id
                assert gt_data["layout_id"] == layout
                assert gt_data["total_claims_count"] >= 10
                assert float(gt_data["total_paid"]) >= 0.0
                assert float(gt_data["total_incurred"]) >= float(gt_data["total_paid"])

    # Verify Adversarial Fixtures
    adv_dir = settings.SYNTHETIC_DATA_DIR / "adversarial"
    assert (adv_dir / "ADV_01_prompt_injection.pdf").exists()
    assert (adv_dir / "ADV_02_formula_injection.xlsx").exists()
    assert (adv_dir / "ADV_03_corrupted_header.pdf").exists()
    assert (adv_dir / "ADV_04_blank_multipage.pdf").exists()
    assert (adv_dir / "ADV_05_disallowed_extension.exe").exists()

    # Verify Benchmarks
    rag_benchmark = settings.SYNTHETIC_DATA_DIR / "rag_benchmark.json"
    assert rag_benchmark.exists()
    with open(rag_benchmark, "r", encoding="utf-8") as f:
        benchmarks = json.load(f)
        assert len(benchmarks) == 30
        assert any(b["should_abstain"] is True for b in benchmarks)

    # Verify Submissions
    sub_file = settings.SYNTHETIC_DATA_DIR / "submissions" / "synthetic_submissions.json"
    assert sub_file.exists()
    with open(sub_file, "r", encoding="utf-8") as f:
        subs = json.load(f)
        assert len(subs) == 8

    # Verify Database Seeding
    with SessionLocal() as db:
        cg_count = db.query(CarrierGuide).count()
        assert cg_count >= 6

        sub_count = db.query(Submission).count()
        assert sub_count >= 8
