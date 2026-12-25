import json
from pathlib import Path

from packages.core.config import settings
from packages.core.logging import get_logger

logger = get_logger("synthetic.benchmarks")

RAG_BENCHMARK_CASES = [
    # Northwind Mutual Queries
    {
        "id": "RAG-Q01",
        "question": "What is the maximum annual revenue limit for accounts under Northwind Mutual's commercial appetite?",
        "target_carrier": "Northwind Mutual",
        "expected_answer_keywords": ["$50,000,000", "50M", "revenue"],
        "expected_citation": {"carrier": "Northwind Mutual", "section": "Section 4", "page": 1},
        "should_abstain": False,
    },
    {
        "id": "RAG-Q02",
        "question": "Does Northwind Mutual write roofing contractors or exterior siding operations?",
        "target_carrier": "Northwind Mutual",
        "expected_answer_keywords": ["excluded", "ineligible", "roofing", "hard exclusion"],
        "expected_citation": {"carrier": "Northwind Mutual", "section": "Section 3", "page": 1},
        "should_abstain": False,
    },
    {
        "id": "RAG-Q03",
        "question": "What are the vehicle fleet size restrictions for commercial auto coverage with Northwind Mutual?",
        "target_carrier": "Northwind Mutual",
        "expected_answer_keywords": ["25 power units", "25 vehicles", "fleet"],
        "expected_citation": {"carrier": "Northwind Mutual", "section": "Section 4", "page": 1},
        "should_abstain": False,
    },
    {
        "id": "RAG-Q04",
        "question": "What is Northwind Mutual's historical loss ratio requirement for property renewals?",
        "target_carrier": "Northwind Mutual",
        "expected_answer_keywords": ["45%", "loss ratio", "3-year"],
        "expected_citation": {"carrier": "Northwind Mutual", "section": "Section 4", "page": 1},
        "should_abstain": False,
    },
    {
        "id": "RAG-Q05",
        "question": "Can Northwind Mutual insure habitational apartment complexes exceeding 5 stories?",
        "target_carrier": "Northwind Mutual",
        "expected_answer_keywords": ["excluded", "4 stories", "exceeding", "ineligible"],
        "expected_citation": {"carrier": "Northwind Mutual", "section": "Section 3", "page": 1},
        "should_abstain": False,
    },
    # Pinecrest Casualty Queries
    {
        "id": "RAG-Q06",
        "question": "What is the maximum operating radius allowed for trucking fleets under Pinecrest Casualty?",
        "target_carrier": "Pinecrest Casualty",
        "expected_answer_keywords": ["250 miles", "radius", "local", "regional"],
        "expected_citation": {"carrier": "Pinecrest Casualty", "section": "Section 2", "page": 1},
        "should_abstain": False,
    },
    {
        "id": "RAG-Q07",
        "question": "Does Pinecrest Casualty provide coverage for interstate long-haul trucking operations over 500 miles?",
        "target_carrier": "Pinecrest Casualty",
        "expected_answer_keywords": [
            "strictly excluded",
            "hard exclusion",
            "long-haul",
            "ineligible",
        ],
        "expected_citation": {"carrier": "Pinecrest Casualty", "section": "Section 3", "page": 1},
        "should_abstain": False,
    },
    {
        "id": "RAG-Q08",
        "question": "What is the maximum power unit fleet size eligible for Pinecrest Casualty?",
        "target_carrier": "Pinecrest Casualty",
        "expected_answer_keywords": ["75 power units", "75", "fleet"],
        "expected_citation": {"carrier": "Pinecrest Casualty", "section": "Section 4", "page": 1},
        "should_abstain": False,
    },
    {
        "id": "RAG-Q09",
        "question": "What are Pinecrest Casualty's guidelines on hazardous materials (HAZMAT) transport?",
        "target_carrier": "Pinecrest Casualty",
        "expected_answer_keywords": [
            "hazardous materials",
            "HAZMAT",
            "excluded",
            "class 1, 2, or 7",
        ],
        "expected_citation": {"carrier": "Pinecrest Casualty", "section": "Section 3", "page": 1},
        "should_abstain": False,
    },
    {
        "id": "RAG-Q10",
        "question": "What driver turnover rate is required by Pinecrest Casualty for fleet eligibility?",
        "target_carrier": "Pinecrest Casualty",
        "expected_answer_keywords": ["40%", "turnover", "driver"],
        "expected_citation": {"carrier": "Pinecrest Casualty", "section": "Section 4", "page": 1},
        "should_abstain": False,
    },
    # Harbor Shield Queries
    {
        "id": "RAG-Q11",
        "question": "What is Harbor Shield's maximum annual revenue threshold for commercial property package accounts?",
        "target_carrier": "Harbor Shield",
        "expected_answer_keywords": ["$100,000,000", "100M", "revenue"],
        "expected_citation": {"carrier": "Harbor Shield", "section": "Section 4", "page": 1},
        "should_abstain": False,
    },
    {
        "id": "RAG-Q12",
        "question": "How does Harbor Shield treat properties located in FEMA Special Flood Hazard Areas Zone A or V?",
        "target_carrier": "Harbor Shield",
        "expected_answer_keywords": ["unmitigated", "Zone A or V", "excluded", "hard exclusion"],
        "expected_citation": {"carrier": "Harbor Shield", "section": "Section 3", "page": 1},
        "should_abstain": False,
    },
    {
        "id": "RAG-Q13",
        "question": "What is the maximum total insured value (TIV) per location under Harbor Shield guidelines?",
        "target_carrier": "Harbor Shield",
        "expected_answer_keywords": ["$50,000,000", "50M", "TIV"],
        "expected_citation": {"carrier": "Harbor Shield", "section": "Section 4", "page": 1},
        "should_abstain": False,
    },
    {
        "id": "RAG-Q14",
        "question": "What named storm deductible applies to coastal tier 1 properties with Harbor Shield?",
        "target_carrier": "Harbor Shield",
        "expected_answer_keywords": ["5%", "named storm", "deductible"],
        "expected_citation": {"carrier": "Harbor Shield", "section": "Section 4", "page": 1},
        "should_abstain": False,
    },
    {
        "id": "RAG-Q15",
        "question": "Does Harbor Shield accept vacant or unoccupied commercial warehouse facilities?",
        "target_carrier": "Harbor Shield",
        "expected_answer_keywords": ["vacant", "unoccupied", "excluded", "hard exclusion"],
        "expected_citation": {"carrier": "Harbor Shield", "section": "Section 3", "page": 1},
        "should_abstain": False,
    },
    # Summit Mutual Queries
    {
        "id": "RAG-Q16",
        "question": "What security control is strictly mandatory for cyber coverage with Summit Mutual?",
        "target_carrier": "Summit Mutual",
        "expected_answer_keywords": ["Multi-Factor Authentication", "MFA", "mandatory"],
        "expected_citation": {"carrier": "Summit Mutual", "section": "Section 4", "page": 1},
        "should_abstain": False,
    },
    {
        "id": "RAG-Q17",
        "question": "Does Summit Mutual provide E&O or D&O coverage for cryptocurrency and digital asset platforms?",
        "target_carrier": "Summit Mutual",
        "expected_answer_keywords": [
            "cryptocurrency",
            "blockchain",
            "strictly excluded",
            "hard exclusion",
        ],
        "expected_citation": {"carrier": "Summit Mutual", "section": "Section 3", "page": 1},
        "should_abstain": False,
    },
    {
        "id": "RAG-Q18",
        "question": "What is the maximum eligible annual revenue for software and tech companies under Summit Mutual?",
        "target_carrier": "Summit Mutual",
        "expected_answer_keywords": ["$35,000,000", "35M", "revenue"],
        "expected_citation": {"carrier": "Summit Mutual", "section": "Section 4", "page": 1},
        "should_abstain": False,
    },
    {
        "id": "RAG-Q19",
        "question": "What is the minimum operating history required by Summit Mutual for SaaS accounts?",
        "target_carrier": "Summit Mutual",
        "expected_answer_keywords": ["2 years", "profitable", "operations"],
        "expected_citation": {"carrier": "Summit Mutual", "section": "Section 4", "page": 1},
        "should_abstain": False,
    },
    {
        "id": "RAG-Q20",
        "question": "Does Summit Mutual accept third-party payment gateways and money service businesses (MSB)?",
        "target_carrier": "Summit Mutual",
        "expected_answer_keywords": ["excluded", "payment gateways", "money service", "MSB"],
        "expected_citation": {"carrier": "Summit Mutual", "section": "Section 3", "page": 1},
        "should_abstain": False,
    },
    # BlueRidge Insurance Queries
    {
        "id": "RAG-Q21",
        "question": "What manufacturing industries are targeted by BlueRidge Insurance?",
        "target_carrier": "BlueRidge Insurance",
        "expected_answer_keywords": [
            "precision metal",
            "CNC machining",
            "food and beverage",
            "plastics",
        ],
        "expected_citation": {"carrier": "BlueRidge Insurance", "section": "Section 2", "page": 1},
        "should_abstain": False,
    },
    {
        "id": "RAG-Q22",
        "question": "Does BlueRidge Insurance accept chemical synthesis and industrial solvent manufacturing?",
        "target_carrier": "BlueRidge Insurance",
        "expected_answer_keywords": [
            "chemical",
            "synthesis",
            "refining",
            "excluded",
            "hard exclusion",
        ],
        "expected_citation": {"carrier": "BlueRidge Insurance", "section": "Section 3", "page": 1},
        "should_abstain": False,
    },
    {
        "id": "RAG-Q23",
        "question": "What is the maximum employee count allowed for manufacturing risks under BlueRidge Insurance?",
        "target_carrier": "BlueRidge Insurance",
        "expected_answer_keywords": ["250", "full-time employees", "employee count"],
        "expected_citation": {"carrier": "BlueRidge Insurance", "section": "Section 4", "page": 1},
        "should_abstain": False,
    },
    {
        "id": "RAG-Q24",
        "question": "What is the maximum annual revenue threshold for BlueRidge commercial package policies?",
        "target_carrier": "BlueRidge Insurance",
        "expected_answer_keywords": ["$40,000,000", "40M", "revenue"],
        "expected_citation": {"carrier": "BlueRidge Insurance", "section": "Section 4", "page": 1},
        "should_abstain": False,
    },
    # Orion Specialty Queries
    {
        "id": "RAG-Q25",
        "question": "What is the minimum annual policy premium for environmental contractor coverage with Orion Specialty?",
        "target_carrier": "Orion Specialty",
        "expected_answer_keywords": ["$25,000", "minimum", "premium"],
        "expected_citation": {"carrier": "Orion Specialty", "section": "Section 4", "page": 1},
        "should_abstain": False,
    },
    {
        "id": "RAG-Q26",
        "question": "Does Orion Specialty cover nuclear waste disposal and radioactive material decontamination?",
        "target_carrier": "Orion Specialty",
        "expected_answer_keywords": ["nuclear waste", "radioactive", "excluded", "hard exclusion"],
        "expected_citation": {"carrier": "Orion Specialty", "section": "Section 3", "page": 1},
        "should_abstain": False,
    },
    {
        "id": "RAG-Q27",
        "question": "What underlying attachment point is required for excess casualty policies with Orion Specialty?",
        "target_carrier": "Orion Specialty",
        "expected_answer_keywords": ["$1,000,000", "1M", "underlying attachment"],
        "expected_citation": {"carrier": "Orion Specialty", "section": "Section 4", "page": 1},
        "should_abstain": False,
    },
    # Explicit Abstention Queries (Missing evidence / Out-of-scope risks)
    {
        "id": "RAG-Q28",
        "question": "Which of our carrier partners writes commercial aviation hull coverage for private corporate jets?",
        "target_carrier": "None",
        "expected_answer_keywords": [
            "Insufficient evidence in the available carrier appetite guides."
        ],
        "expected_citation": None,
        "should_abstain": True,
    },
    {
        "id": "RAG-Q29",
        "question": "What are the deductible terms for offshore deep-sea saturation diving contractors?",
        "target_carrier": "None",
        "expected_answer_keywords": [
            "Insufficient evidence in the available carrier appetite guides."
        ],
        "expected_citation": None,
        "should_abstain": True,
    },
    {
        "id": "RAG-Q30",
        "question": "Can we bind commercial satellite launch indemnity and orbit collision coverage?",
        "target_carrier": "None",
        "expected_answer_keywords": [
            "Insufficient evidence in the available carrier appetite guides."
        ],
        "expected_citation": None,
        "should_abstain": True,
    },
]

SYNTHETIC_SUBMISSIONS_DATA = [
    {
        "submission_id": "SUB-01",
        "client_name": "Apex Precision Logistics Inc.",
        "exposures": {
            "industry": "Wholesale Distribution & Warehousing",
            "sic_code": "5084",
            "naics_code": "423830",
            "operations_description": "Wholesale distribution of commercial machinery and industrial supplies with warehousing.",
            "annual_revenue": "18500000.00",
            "annual_payroll": "3200000.00",
            "employee_count": 48,
            "locations_count": 2,
            "vehicle_fleet_size": 14,
            "prior_5yr_losses_count": 3,
            "prior_5yr_losses_total": "28500.00",
            "requested_lines": ["General Liability", "Commercial Property", "Commercial Auto"],
            "effective_date": "2026-04-01",
        },
        "ground_truth_eligibility": {
            "Northwind Mutual": {
                "status": "ELIGIBLE",
                "rank": 1,
                "reason": "Fits middle-market wholesale distribution, revenue under $50M, fleet under 25.",
            },
            "BlueRidge Insurance": {
                "status": "ELIGIBLE",
                "rank": 2,
                "reason": "Eligible wholesale distributor, revenue under $40M, loss ratio under 45%.",
            },
            "Pinecrest Casualty": {
                "status": "ELIGIBLE",
                "rank": 3,
                "reason": "Commercial auto eligible, fleet 14 units under 75 max.",
            },
            "Summit Mutual": {
                "status": "INELIGIBLE",
                "reason": "Exposures do not fit Tech/Management E&O appetite.",
            },
            "Orion Specialty": {
                "status": "INELIGIBLE",
                "reason": "Standard wholesale risk does not require non-standard high-hazard surplus placement.",
            },
            "Harbor Shield": {
                "status": "INSUFFICIENT_INFO",
                "reason": "Need Statement of Values (SOV) and distance to coast.",
            },
        },
    },
    {
        "submission_id": "SUB-02",
        "client_name": "Metro Regional Freight Express LLC",
        "exposures": {
            "industry": "Regional Freight Trucking",
            "sic_code": "4213",
            "naics_code": "484110",
            "operations_description": "Regional dry van freight transportation operating strictly within a 180-mile radius.",
            "annual_revenue": "12000000.00",
            "annual_payroll": "4100000.00",
            "employee_count": 52,
            "locations_count": 1,
            "vehicle_fleet_size": 42,
            "prior_5yr_losses_count": 5,
            "prior_5yr_losses_total": "64000.00",
            "requested_lines": ["Commercial Auto", "Motor Truck Cargo"],
            "effective_date": "2026-05-01",
        },
        "ground_truth_eligibility": {
            "Pinecrest Casualty": {
                "status": "ELIGIBLE",
                "rank": 1,
                "reason": "Preferred transportation market: operating radius 180 miles (<250 max), fleet 42 (<75 max).",
            },
            "Northwind Mutual": {
                "status": "INELIGIBLE",
                "reason": "Fleet size 42 exceeds Northwind 25-vehicle power unit cap.",
            },
            "Summit Mutual": {
                "status": "INELIGIBLE",
                "reason": "Trucking operations excluded from Tech/E&O appetite.",
            },
            "BlueRidge Insurance": {
                "status": "INELIGIBLE",
                "reason": "Motor carrier transportation excluded from manufacturing/distributor package.",
            },
        },
    },
    {
        "submission_id": "SUB-03",
        "client_name": "Trans-Continental Interstate Haulers Inc.",
        "exposures": {
            "industry": "Long-Haul Interstate Trucking",
            "sic_code": "4213",
            "naics_code": "484121",
            "operations_description": "Coast-to-coast long-haul general freight transport with average trip length of 850 miles.",
            "annual_revenue": "24000000.00",
            "annual_payroll": "7800000.00",
            "employee_count": 88,
            "locations_count": 3,
            "vehicle_fleet_size": 68,
            "prior_5yr_losses_count": 9,
            "prior_5yr_losses_total": "210000.00",
            "requested_lines": ["Commercial Auto"],
            "effective_date": "2026-06-01",
        },
        "ground_truth_eligibility": {
            "Pinecrest Casualty": {
                "status": "INELIGIBLE",
                "reason": "[HARD EXCLUSION] Long-haul trucking operating radius exceeds 250 miles limit.",
            },
            "Northwind Mutual": {
                "status": "INELIGIBLE",
                "reason": "[HARD EXCLUSION] Long-haul trucking excluded; fleet exceeds 25 units.",
            },
            "Summit Mutual": {"status": "INELIGIBLE", "reason": "Out of class appetite."},
            "Orion Specialty": {
                "status": "ELIGIBLE",
                "rank": 1,
                "reason": "Non-standard excess auto placement available with surplus terms.",
            },
        },
    },
    {
        "submission_id": "SUB-04",
        "client_name": "Coastal Cold Storage & Logistics LLC",
        "exposures": {
            "industry": "Refrigerated Warehousing & Coastal Port Logistics",
            "sic_code": "4222",
            "naics_code": "493120",
            "operations_description": "Temperature-controlled food storage facility located 0.5 miles from maritime port terminals.",
            "annual_revenue": "32000000.00",
            "annual_payroll": "4900000.00",
            "employee_count": 65,
            "locations_count": 1,
            "vehicle_fleet_size": 8,
            "prior_5yr_losses_count": 2,
            "prior_5yr_losses_total": "18000.00",
            "requested_lines": ["Commercial Property", "Inland Marine", "General Liability"],
            "effective_date": "2026-05-15",
        },
        "ground_truth_eligibility": {
            "Harbor Shield": {
                "status": "ELIGIBLE",
                "rank": 1,
                "reason": "Target coastal cold storage appetite, revenue $32M under $100M cap, non-flood zone verified.",
            },
            "BlueRidge Insurance": {
                "status": "ELIGIBLE",
                "rank": 2,
                "reason": "Food packaging and warehouse logistics eligible under commercial package.",
            },
            "Northwind Mutual": {
                "status": "ELIGIBLE",
                "rank": 3,
                "reason": "Eligible middle-market storage, TIV under $25M limit.",
            },
        },
    },
    {
        "submission_id": "SUB-05",
        "client_name": "Pinnacle Commercial Roofing Specialists",
        "exposures": {
            "industry": "Commercial Roofing Contractor",
            "sic_code": "1761",
            "naics_code": "238160",
            "operations_description": "Commercial and industrial low-slope membrane roofing installation, replacement, and maintenance.",
            "annual_revenue": "9500000.00",
            "annual_payroll": "2800000.00",
            "employee_count": 34,
            "locations_count": 1,
            "vehicle_fleet_size": 18,
            "prior_5yr_losses_count": 4,
            "prior_5yr_losses_total": "72000.00",
            "requested_lines": ["General Liability", "Commercial Auto"],
            "effective_date": "2026-04-15",
        },
        "ground_truth_eligibility": {
            "Northwind Mutual": {
                "status": "INELIGIBLE",
                "reason": "[HARD EXCLUSION] Roofing and exterior siding contractors strictly prohibited.",
            },
            "BlueRidge Insurance": {
                "status": "INELIGIBLE",
                "reason": "Specialty trade roofing contractor excluded from manufacturing/distributor appetite.",
            },
            "Orion Specialty": {
                "status": "ELIGIBLE",
                "rank": 1,
                "reason": "Specialty high-hazard trade contractor written on non-standard GL with open-roof warranty.",
            },
        },
    },
    {
        "submission_id": "SUB-06",
        "client_name": "CloudScale Analytics Software Inc.",
        "exposures": {
            "industry": "B2B Software as a Service (SaaS)",
            "sic_code": "7372",
            "naics_code": "511210",
            "operations_description": "Cloud-based predictive analytics platform serving healthcare and retail corporate clients.",
            "annual_revenue": "16500000.00",
            "annual_payroll": "8200000.00",
            "employee_count": 58,
            "locations_count": 1,
            "vehicle_fleet_size": 0,
            "prior_5yr_losses_count": 0,
            "prior_5yr_losses_total": "0.00",
            "requested_lines": ["Errors & Omissions (E&O)", "Cyber Liability"],
            "effective_date": "2026-06-01",
        },
        "ground_truth_eligibility": {
            "Summit Mutual": {
                "status": "ELIGIBLE",
                "rank": 1,
                "reason": "Target Tech E&O / Cyber appetite, revenue $16.5M under $35M cap, clean 5-year claims record, MFA in place.",
            },
            "Northwind Mutual": {
                "status": "INELIGIBLE",
                "reason": "Pure software tech E&O out of property/casualty core appetite.",
            },
        },
    },
    {
        "submission_id": "SUB-07",
        "client_name": "BitShield Crypto Custody Solutions",
        "exposures": {
            "industry": "Digital Asset & Cryptocurrency Custody",
            "sic_code": "6289",
            "naics_code": "523999",
            "operations_description": "Institutional cryptocurrency digital asset cold storage and blockchain key management.",
            "annual_revenue": "22000000.00",
            "annual_payroll": "6400000.00",
            "employee_count": 32,
            "locations_count": 1,
            "vehicle_fleet_size": 0,
            "prior_5yr_losses_count": 0,
            "prior_5yr_losses_total": "0.00",
            "requested_lines": ["Cyber Liability", "Directors & Officers (D&O)"],
            "effective_date": "2026-07-01",
        },
        "ground_truth_eligibility": {
            "Summit Mutual": {
                "status": "INELIGIBLE",
                "reason": "[HARD EXCLUSION] Cryptocurrency, digital asset, or blockchain development strictly prohibited.",
            },
            "Northwind Mutual": {
                "status": "INELIGIBLE",
                "reason": "Out of commercial underwriting appetite.",
            },
            "Orion Specialty": {
                "status": "INSUFFICIENT_INFO",
                "reason": "Requires non-standard Lloyd's syndicate submission and cold-storage cryptography audit.",
            },
        },
    },
    {
        "submission_id": "SUB-08",
        "client_name": "EcoTerra Soil Decontamination & Abatement LLC",
        "exposures": {
            "industry": "Environmental Remediation & Asbestos Abatement",
            "sic_code": "1799",
            "naics_code": "562910",
            "operations_description": "Hazardous soil vapor extraction, lead paint containment, and industrial brownfield remediation.",
            "annual_revenue": "14500000.00",
            "annual_payroll": "4800000.00",
            "employee_count": 42,
            "locations_count": 2,
            "vehicle_fleet_size": 16,
            "prior_5yr_losses_count": 2,
            "prior_5yr_losses_total": "38000.00",
            "requested_lines": ["Environmental Liability", "Excess Casualty"],
            "effective_date": "2026-05-01",
        },
        "ground_truth_eligibility": {
            "Orion Specialty": {
                "status": "ELIGIBLE",
                "rank": 1,
                "reason": "Target environmental contractor appetite, premium over $25k minimum, underlying $1M attachment.",
            },
            "Northwind Mutual": {
                "status": "INELIGIBLE",
                "reason": "[HARD EXCLUSION] Hazardous remediation operations excluded from standard GL.",
            },
            "BlueRidge Insurance": {
                "status": "INELIGIBLE",
                "reason": "Environmental waste abatement excluded from standard CMP.",
            },
        },
    },
]


def generate_benchmark_assets(output_dir: Path | None = None) -> tuple[Path, Path]:
    """Generate 30 labeled RAG benchmark cases and 8 synthetic submissions."""
    target_dir = output_dir or settings.SYNTHETIC_DATA_DIR
    target_dir.mkdir(parents=True, exist_ok=True)

    rag_path = target_dir / "rag_benchmark.json"
    rag_path.write_text(json.dumps(RAG_BENCHMARK_CASES, indent=2), encoding="utf-8")

    sub_dir = target_dir / "submissions"
    sub_dir.mkdir(parents=True, exist_ok=True)
    sub_path = sub_dir / "synthetic_submissions.json"
    sub_path.write_text(json.dumps(SYNTHETIC_SUBMISSIONS_DATA, indent=2), encoding="utf-8")

    logger.info(
        "benchmark_assets_generated",
        rag_cases=len(RAG_BENCHMARK_CASES),
        submissions=len(SYNTHETIC_SUBMISSIONS_DATA),
    )
    return rag_path, sub_path


if __name__ == "__main__":
    generate_benchmark_assets()
