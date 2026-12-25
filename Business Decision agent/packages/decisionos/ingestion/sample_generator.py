import os
from pathlib import Path
import pandas as pd
from docx import Document


def generate_sample_banking_files(base_dir: Path) -> dict:
    """
    Generates the exact synthetic banking project files for Snapshot 1 (Oct 20, 2026)
    and Snapshot 2 (Oct 23, 2026 - Follow-up) as specified in the blueprint.
    """
    snap1_dir = base_dir / "data" / "sample_banking_scenario"
    snap2_dir = base_dir / "data" / "snapshot_2_followup"
    snap1_dir.mkdir(parents=True, exist_ok=True)
    snap2_dir.mkdir(parents=True, exist_ok=True)

    # ==========================================
    # SNAPSHOT 1 (Oct 20, 2026)
    # ==========================================

    # A. Project tracker.xlsx
    tracker_data_s1 = [
        {"Task": "API development", "Owner": "Development Lead", "Planned completion": "Oct 20", "Actual completion": "Oct 20", "Current status": "Completed", "Dependency": "None", "Reported progress": "100%"},
        {"Task": "System testing", "Owner": "QA Lead", "Planned completion": "Oct 27", "Actual completion": "", "Current status": "In progress", "Dependency": "Test environment", "Reported progress": "70%"},
        {"Task": "Test data preparation", "Owner": "Data Team", "Planned completion": "Oct 21", "Actual completion": "", "Current status": "Delayed", "Dependency": "Data masking approval", "Reported progress": "40%"},
        {"Task": "Business requirement sign-off", "Owner": "Product Owner", "Planned completion": "Oct 22", "Actual completion": "", "Current status": "Pending", "Dependency": "Business review", "Reported progress": "50%"},
        {"Task": "Defect resolution", "Owner": "Development Team", "Planned completion": "Oct 25", "Actual completion": "", "Current status": "In progress", "Dependency": "Defect triage", "Reported progress": "30%"},
        {"Task": "UAT preparation", "Owner": "BA Lead", "Planned completion": "Oct 29", "Actual completion": "", "Current status": "At risk", "Dependency": "Business sign-off", "Reported progress": "15%"},
        {"Task": "Production readiness", "Owner": "Release Manager", "Planned completion": "Nov 10", "Actual completion": "", "Current status": "Not started", "Dependency": "QA and UAT completion", "Reported progress": "0%"},
    ]
    df_tracker_s1 = pd.DataFrame(tracker_data_s1)
    df_tracker_s1.to_excel(snap1_dir / "project_tracker.xlsx", sheet_name="Tasks", index=False)

    # B. Defect register.xlsx
    defect_data_s1 = [
        {"Defect ID": "DEF-101", "Severity": "Critical", "Status": "Open", "Owner": "API Team", "Impact": "Payment transfer failure", "Reported Date": "Oct 18", "Resolution Target": "Oct 24"},
        {"Defect ID": "DEF-102", "Severity": "High", "Status": "Open", "Owner": "Authentication Team", "Impact": "Login session issue", "Reported Date": "Oct 17", "Resolution Target": "Oct 23"},
        {"Defect ID": "DEF-103", "Severity": "High", "Status": "In progress", "Owner": "API Team", "Impact": "Incorrect beneficiary validation", "Reported Date": "Oct 18", "Resolution Target": "Oct 23"},
        {"Defect ID": "DEF-104", "Severity": "Medium", "Status": "Open", "Owner": "UI Team", "Impact": "Transaction history display", "Reported Date": "Oct 19", "Resolution Target": "Oct 26"},
        {"Defect ID": "DEF-105", "Severity": "Medium", "Status": "Resolved", "Owner": "UI Team", "Impact": "Notification formatting", "Reported Date": "Oct 16", "Resolution Target": "Oct 19"},
    ]
    df_defects_s1 = pd.DataFrame(defect_data_s1)
    df_defects_s1.to_excel(snap1_dir / "defect_register.xlsx", sheet_name="Defects", index=False)

    # C. Test execution report.xlsx
    test_data_s1 = [
        {"Metric": "Total planned test cases", "Value": 500},
        {"Metric": "Executed test cases", "Value": 320},
        {"Metric": "Passed", "Value": 250},
        {"Metric": "Failed", "Value": 50},
        {"Metric": "Blocked", "Value": 20},
        {"Metric": "Not executed", "Value": 180},
    ]
    df_tests_s1 = pd.DataFrame(test_data_s1)
    df_tests_s1.to_excel(snap1_dir / "test_execution_report.xlsx", sheet_name="Execution Metrics", index=False)

    # D. Dependency tracker.xlsx
    dep_data_s1 = [
        {"Dependency ID": "DEP-001", "Dependency Name": "Data masking approval", "Required for Task": "Test data preparation", "Owner": "Information Security / Data Governance", "Due Date": "Oct 19", "Status": "Delayed", "Critical Path": "Yes"},
        {"Dependency ID": "DEP-002", "Dependency Name": "Digital onboarding requirement approval", "Required for Task": "Business requirement sign-off", "Owner": "Retail Banking Head", "Due Date": "Oct 22", "Status": "Pending", "Critical Path": "Yes"},
        {"Dependency ID": "DEP-003", "Dependency Name": "Beneficiary limit approval", "Required for Task": "Business requirement sign-off", "Owner": "Risk Compliance Lead", "Due Date": "Oct 22", "Status": "Pending", "Critical Path": "No"},
        {"Dependency ID": "DEP-004", "Dependency Name": "Core Banking API sandbox uptime", "Required for Task": "System testing", "Owner": "Enterprise Architecture", "Due Date": "Oct 15", "Status": "Active", "Critical Path": "Yes"},
    ]
    df_dep_s1 = pd.DataFrame(dep_data_s1)
    df_dep_s1.to_excel(snap1_dir / "dependency_tracker.xlsx", sheet_name="Dependencies", index=False)

    # E. Meeting minutes.docx
    doc_s1 = Document()
    doc_s1.add_heading("Digital Banking Feature Release - Weekly Status Meeting Minutes", level=1)
    doc_s1.add_paragraph("Date: October 20, 2026 | Project ID: BANK-APP-2026 | Planned Release: November 15, 2026")
    doc_s1.add_paragraph("Attendees: Project Manager, QA Lead, Development Lead, Product Owner, BA Lead, Data Team Lead, Release Manager")
    doc_s1.add_heading("1. Executive Status & Progress Updates", level=2)
    doc_s1.add_paragraph("The QA Lead reported: 'System testing is currently nearly complete in scope coverage, but we are experiencing a delay in system testing. Several defects remain unresolved, test data is incomplete, and business approval for two requirements is still pending. We may miss the planned release date.'")
    doc_s1.add_heading("2. Blockers and Open Commitments", level=2)
    doc_s1.add_paragraph("• Business approval for two requirements (Digital Onboarding Flow and Beneficiary Transfer Limits) is outstanding.")
    doc_s1.add_paragraph("• Data masking approval is required from Information Security before the team can use the prepared test dataset in the QA environment.")
    doc_s1.add_paragraph("• The QA team requested additional time to complete regression testing due to blocked test cases.")
    doc_s1.add_paragraph("• The Release Manager asked teams to provide an updated readiness assessment before the UAT go-no-go meeting.")
    doc_s1.add_paragraph("• The Development Lead committed to investigating the critical payment transfer defect (DEF-101) within 24 hours.")
    doc_s1.add_heading("3. Release Criteria Reminder", level=2)
    doc_s1.add_paragraph("Zero open critical defects, test execution 100%, pass rate above 95%, and 100% mandatory business approvals are required prior to production sign-off.")
    doc_s1.save(snap1_dir / "meeting_minutes.docx")

    # ==========================================
    # SNAPSHOT 2 (Oct 23, 2026) - Follow-up Snapshot
    # ==========================================

    # A. Project tracker.xlsx (Updated)
    tracker_data_s2 = [
        {"Task": "API development", "Owner": "Development Lead", "Planned completion": "Oct 20", "Actual completion": "Oct 20", "Current status": "Completed", "Dependency": "None", "Reported progress": "100%"},
        {"Task": "System testing", "Owner": "QA Lead", "Planned completion": "Oct 27", "Actual completion": "", "Current status": "In progress", "Dependency": "Test environment", "Reported progress": "85%"},
        {"Task": "Test data preparation", "Owner": "Data Team", "Planned completion": "Oct 21", "Actual completion": "Oct 22", "Current status": "Completed", "Dependency": "Data masking approval", "Reported progress": "100%"},
        {"Task": "Business requirement sign-off", "Owner": "Product Owner", "Planned completion": "Oct 22", "Actual completion": "Oct 23", "Current status": "Completed", "Dependency": "Business review", "Reported progress": "100%"},
        {"Task": "Defect resolution", "Owner": "Development Team", "Planned completion": "Oct 25", "Actual completion": "", "Current status": "In progress", "Dependency": "Defect triage", "Reported progress": "70%"},
        {"Task": "UAT preparation", "Owner": "BA Lead", "Planned completion": "Oct 29", "Actual completion": "", "Current status": "In progress", "Dependency": "Business sign-off", "Reported progress": "60%"},
        {"Task": "Production readiness", "Owner": "Release Manager", "Planned completion": "Nov 10", "Actual completion": "", "Current status": "Not started", "Dependency": "QA and UAT completion", "Reported progress": "10%"},
    ]
    pd.DataFrame(tracker_data_s2).to_excel(snap2_dir / "project_tracker.xlsx", sheet_name="Tasks", index=False)

    # B. Defect register.xlsx (Updated - DEF-101 Resolved!)
    defect_data_s2 = [
        {"Defect ID": "DEF-101", "Severity": "Critical", "Status": "Resolved", "Owner": "API Team", "Impact": "Payment transfer failure", "Reported Date": "Oct 18", "Resolution Target": "Oct 22"},
        {"Defect ID": "DEF-102", "Severity": "High", "Status": "In progress", "Owner": "Authentication Team", "Impact": "Login session issue", "Reported Date": "Oct 17", "Resolution Target": "Oct 24"},
        {"Defect ID": "DEF-103", "Severity": "High", "Status": "Resolved", "Owner": "API Team", "Impact": "Incorrect beneficiary validation", "Reported Date": "Oct 18", "Resolution Target": "Oct 23"},
        {"Defect ID": "DEF-104", "Severity": "Medium", "Status": "In progress", "Owner": "UI Team", "Impact": "Transaction history display", "Reported Date": "Oct 19", "Resolution Target": "Oct 26"},
        {"Defect ID": "DEF-105", "Severity": "Medium", "Status": "Resolved", "Owner": "UI Team", "Impact": "Notification formatting", "Reported Date": "Oct 16", "Resolution Target": "Oct 19"},
    ]
    pd.DataFrame(defect_data_s2).to_excel(snap2_dir / "defect_register.xlsx", sheet_name="Defects", index=False)

    # C. Test execution report.xlsx (Updated - 410 executed, pass rate 87.8%)
    test_data_s2 = [
        {"Metric": "Total planned test cases", "Value": 500},
        {"Metric": "Executed test cases", "Value": 410},
        {"Metric": "Passed", "Value": 360},
        {"Metric": "Failed", "Value": 40},
        {"Metric": "Blocked", "Value": 10},
        {"Metric": "Not executed", "Value": 90},
    ]
    pd.DataFrame(test_data_s2).to_excel(snap2_dir / "test_execution_report.xlsx", sheet_name="Execution Metrics", index=False)

    # D. Dependency tracker.xlsx (Updated)
    dep_data_s2 = [
        {"Dependency ID": "DEP-001", "Dependency Name": "Data masking approval", "Required for Task": "Test data preparation", "Owner": "Information Security / Data Governance", "Due Date": "Oct 19", "Status": "Resolved", "Critical Path": "Yes"},
        {"Dependency ID": "DEP-002", "Dependency Name": "Digital onboarding requirement approval", "Required for Task": "Business requirement sign-off", "Owner": "Retail Banking Head", "Due Date": "Oct 22", "Status": "Resolved", "Critical Path": "Yes"},
        {"Dependency ID": "DEP-003", "Dependency Name": "Beneficiary limit approval", "Required for Task": "Business requirement sign-off", "Owner": "Risk Compliance Lead", "Due Date": "Oct 22", "Status": "Resolved", "Critical Path": "No"},
        {"Dependency ID": "DEP-004", "Dependency Name": "Core Banking API sandbox uptime", "Required for Task": "System testing", "Owner": "Enterprise Architecture", "Due Date": "Oct 15", "Status": "Active", "Critical Path": "Yes"},
    ]
    pd.DataFrame(dep_data_s2).to_excel(snap2_dir / "dependency_tracker.xlsx", sheet_name="Dependencies", index=False)

    # E. Meeting minutes.docx (Updated)
    doc_s2 = Document()
    doc_s2.add_heading("Digital Banking Feature Release - Follow-up Status Meeting Minutes", level=1)
    doc_s2.add_paragraph("Date: October 23, 2026 | Project ID: BANK-APP-2026 | Planned Release: November 15, 2026")
    doc_s2.add_paragraph("Attendees: Project Manager, QA Lead, Development Lead, Product Owner, BA Lead, Data Team Lead, Release Manager")
    doc_s2.add_heading("1. Action Follow-up Results", level=2)
    doc_s2.add_paragraph("• DEF-101 Payment transfer failure was patched by the API Team and successfully passed re-test.")
    doc_s2.add_paragraph("• Information Security approved the data masking request on Oct 22; Data Team completed test data staging.")
    doc_s2.add_paragraph("• Retail Banking and Risk Compliance heads provided sign-off for digital onboarding and beneficiary transfer rules.")
    doc_s2.add_paragraph("• Test execution increased from 64% to 82% (410 / 500 cases executed).")
    doc_s2.add_paragraph("• Blocked tests decreased from 20 to 10.")
    doc_s2.save(snap2_dir / "meeting_minutes.docx")

    return {
        "snapshot_1_dir": str(snap1_dir),
        "snapshot_2_dir": str(snap2_dir),
        "files_s1": [str(f) for f in snap1_dir.glob("*")],
        "files_s2": [str(f) for f in snap2_dir.glob("*")],
    }


if __name__ == "__main__":
    base = Path(__file__).resolve().parents[3]
    result = generate_sample_banking_files(base)
    print(f"Generated {len(result['files_s1'])} files in Snapshot 1: {result['snapshot_1_dir']}")
    print(f"Generated {len(result['files_s2'])} files in Snapshot 2: {result['snapshot_2_dir']}")
