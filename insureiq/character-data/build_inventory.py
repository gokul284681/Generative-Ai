"""Build and audit the complete InsureIQ nine-universe character registry.

Generates:
- character_inventory.json
- character_inventory.csv
- character_mapping.json
- animation_registry.json
- licensing_registry.json
- talismans_catalogue.json
- ../documentation/character-completeness/character_completeness_report.md
"""

from __future__ import annotations

import csv
import json
from collections import Counter
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "character-data"
DOC_DIR = ROOT / "documentation" / "character-completeness"
ASSETS_DIR = ROOT / "shared-assets" / "licensed-characters"

FRANCHISE_SLUGS = {
    "Tom & Jerry": "tom-jerry",
    "Ben 10": "ben10",
    "Jackie Chan Adventures": "jackie-chan-adventures",
    "Marvel": "marvel",
    "Mickey Mouse and Friends": "mickey-mouse",
    "Pink Panther": "pink-panther",
    "Pokémon": "pokemon",
    "Aladdin": "aladdin",
    "Sinbad: Legend of the Seven Seas": "sinbad",
}

ANIMATION_STATES = [
    {"id": "idle", "label": "Idle", "loop": True, "priority": 1, "description": "Subtle ambient enterprise presence."},
    {"id": "welcome", "label": "Welcome", "loop": False, "priority": 4, "description": "Greeting animation on login or onboarding."},
    {"id": "thinking", "label": "Thinking", "loop": True, "priority": 3, "description": "Active reasoning during AI analysis or RAG retrieval."},
    {"id": "searching", "label": "Searching", "loop": True, "priority": 3, "description": "Scanning documents, evidence, or knowledge bases."},
    {"id": "processing", "label": "Processing", "loop": True, "priority": 3, "description": "OCR, batch ingestion, or agent workflow execution."},
    {"id": "discovering", "label": "Discovering", "loop": False, "priority": 4, "description": "Highlighting newly found evidence or anomalies."},
    {"id": "success", "label": "Success", "loop": False, "priority": 5, "description": "Confirmed validation, verification, or milestone completion."},
    {"id": "warning", "label": "Warning", "loop": False, "priority": 6, "description": "Discrepancy, missing field, or SLA threshold warning."},
    {"id": "error", "label": "Error", "loop": False, "priority": 7, "description": "Failed validation, pipeline exception, or agent error."},
    {"id": "assistance", "label": "Assistance", "loop": True, "priority": 2, "description": "Contextual help, tooltip, or guided walkthrough."},
    {"id": "celebration", "label": "Celebration", "loop": False, "priority": 5, "description": "Badge earned, mission complete, or submission bound by human."},
    {"id": "inactive", "label": "Inactive", "loop": False, "priority": 0, "description": "Minimized or reduced-motion standby state."},
]

SCREEN_MAPPINGS = [
    {"screen_id": "login", "route": "/login", "title": "Login", "franchise": "Mickey Mouse and Friends", "primary_characters": ["Mickey Mouse"], "placement": "onboarding_hero", "accent": "#2563eb"},
    {"screen_id": "welcome", "route": "/dashboard?welcome=1", "title": "Welcome", "franchise": "Mickey Mouse and Friends", "primary_characters": ["Mickey Mouse", "Minnie Mouse"], "placement": "floating_companion", "accent": "#2563eb"},
    {"screen_id": "dashboard", "route": "/dashboard", "title": "Overview Dashboard", "franchise": "Mickey Mouse and Friends", "primary_characters": ["Mickey Mouse"], "placement": "floating_companion", "accent": "#2563eb"},
    {"screen_id": "notifications", "route": "/communications", "title": "Notifications & Communications", "franchise": "Mickey Mouse and Friends", "primary_characters": ["Donald Duck"], "placement": "notification_drawer", "accent": "#0284c7"},
    {"screen_id": "profile", "route": "/profile", "title": "User Profile", "franchise": "Mickey Mouse and Friends", "primary_characters": ["Minnie Mouse"], "placement": "header_companion", "accent": "#db2777"},
    {"screen_id": "submissions", "route": "/submissions", "title": "Submission Management", "franchise": "Sinbad: Legend of the Seven Seas", "primary_characters": ["Sinbad"], "placement": "journey_header", "accent": "#0ea5e9"},
    {"screen_id": "submissions_create", "route": "/submissions/create", "title": "Create Submission", "franchise": "Sinbad: Legend of the Seven Seas", "primary_characters": ["Sinbad"], "placement": "wizard_guide", "accent": "#0ea5e9"},
    {"screen_id": "submission_journey", "route": "/submissions", "title": "Submission Journey", "franchise": "Sinbad: Legend of the Seven Seas", "primary_characters": ["Sinbad", "Marina"], "placement": "milestone_rail", "accent": "#0ea5e9"},
    {"screen_id": "broker_info", "route": "/submissions/create?step=broker", "title": "Broker Information", "franchise": "Mickey Mouse and Friends", "primary_characters": ["Goofy"], "placement": "form_helper", "accent": "#2563eb"},
    {"screen_id": "insured_info", "route": "/submissions/create?step=insured", "title": "Insured Information", "franchise": "Mickey Mouse and Friends", "primary_characters": ["Mickey Mouse"], "placement": "form_helper", "accent": "#2563eb"},
    {"screen_id": "document_intake", "route": "/documents/intake", "title": "Document Intake", "franchise": "Tom & Jerry", "primary_characters": ["Tom Cat", "Jerry Mouse"], "placement": "upload_assistant", "accent": "#f59e0b"},
    {"screen_id": "individual_upload", "route": "/documents/intake?mode=single", "title": "Individual Upload", "franchise": "Tom & Jerry", "primary_characters": ["Jerry Mouse"], "placement": "upload_assistant", "accent": "#f59e0b"},
    {"screen_id": "batch_upload", "route": "/documents/batch", "title": "Batch Upload", "franchise": "Tom & Jerry", "primary_characters": ["Tom Cat"], "placement": "upload_assistant", "accent": "#f59e0b"},
    {"screen_id": "document_classification", "route": "/documents/classification", "title": "Document Classification", "franchise": "Tom & Jerry", "primary_characters": ["Tom Cat", "Jerry Mouse"], "placement": "side_assistant", "accent": "#f59e0b"},
    {"screen_id": "ocr", "route": "/documents/processing?tab=ocr", "title": "OCR", "franchise": "Tom & Jerry", "primary_characters": ["Jerry Mouse"], "placement": "side_assistant", "accent": "#f59e0b"},
    {"screen_id": "data_extraction", "route": "/documents/extraction", "title": "Data Extraction", "franchise": "Tom & Jerry", "primary_characters": ["Jerry Mouse"], "placement": "side_assistant", "accent": "#f59e0b"},
    {"screen_id": "document_verification", "route": "/documents/processing", "title": "Document Processing & Verification", "franchise": "Tom & Jerry", "primary_characters": ["Tom Cat"], "placement": "side_assistant", "accent": "#f59e0b"},
    {"screen_id": "duplicate_detection", "route": "/documents/processing?tab=duplicates", "title": "Duplicate Detection", "franchise": "Tom & Jerry", "primary_characters": ["Tom Cat", "Jerry Mouse"], "placement": "side_assistant", "accent": "#f59e0b"},
    {"screen_id": "repository", "route": "/repository", "title": "Document Repository", "franchise": "Tom & Jerry", "primary_characters": ["Spike Bulldog", "Tyke Bulldog"], "placement": "vault_guardian", "accent": "#b45309"},
    {"screen_id": "quality_control", "route": "/quality-control", "title": "Quality Control", "franchise": "Jackie Chan Adventures", "primary_characters": ["Jackie Chan"], "placement": "investigation_assistant", "accent": "#dc2626"},
    {"screen_id": "exceptions", "route": "/exceptions", "title": "Exception Management", "franchise": "Jackie Chan Adventures", "primary_characters": ["Jade Chan"], "placement": "investigation_assistant", "accent": "#dc2626"},
    {"screen_id": "investigation", "route": "/quality-control?tab=investigation", "title": "Investigation", "franchise": "Jackie Chan Adventures", "primary_characters": ["Jackie Chan", "Jade Chan"], "placement": "investigation_assistant", "accent": "#dc2626"},
    {"screen_id": "evidence_verification", "route": "/quality-control?tab=evidence", "title": "Evidence Verification", "franchise": "Jackie Chan Adventures", "primary_characters": ["Uncle"], "placement": "compliance_panel", "accent": "#b91c1c"},
    {"screen_id": "audit_investigation", "route": "/audit?mode=investigation", "title": "Audit Investigation", "franchise": "Jackie Chan Adventures", "primary_characters": ["Captain Black"], "placement": "investigation_assistant", "accent": "#991b1b"},
    {"screen_id": "underwriting", "route": "/underwriting", "title": "Underwriting Workspace", "franchise": "Marvel", "primary_characters": ["Iron Man"], "placement": "intelligence_panel", "accent": "#4f46e5"},
    {"screen_id": "risk_assessment", "route": "/underwriting?tab=risk", "title": "Risk Assessment", "franchise": "Marvel", "primary_characters": ["Doctor Strange"], "placement": "intelligence_panel", "accent": "#7c3aed"},
    {"screen_id": "risk_intelligence", "route": "/underwriting?tab=intelligence", "title": "Risk Intelligence", "franchise": "Marvel", "primary_characters": ["Black Panther"], "placement": "intelligence_panel", "accent": "#6366f1"},
    {"screen_id": "submission_review", "route": "/approvals", "title": "Approval Centre & Submission Review", "franchise": "Marvel", "primary_characters": ["Captain America"], "placement": "governance_panel", "accent": "#1d4ed8"},
    {"screen_id": "evidence_exploration", "route": "/underwriting?tab=evidence", "title": "Evidence Exploration", "franchise": "Marvel", "primary_characters": ["Spider-Man"], "placement": "intelligence_panel", "accent": "#e11d48"},
    {"screen_id": "complex_risk_analysis", "route": "/underwriting?tab=exposure", "title": "Complex Risk Analysis", "franchise": "Marvel", "primary_characters": ["Hulk"], "placement": "intelligence_panel", "accent": "#16a34a"},
    {"screen_id": "executive_insights", "route": "/underwriting?tab=executive", "title": "Executive Insights", "franchise": "Marvel", "primary_characters": ["Thor"], "placement": "intelligence_panel", "accent": "#0284c7"},
    {"screen_id": "ai_agents", "route": "/ai-agents", "title": "AI Agent Command Centre", "franchise": "Ben 10", "primary_characters": ["Ben Tennyson"], "placement": "central_intelligence", "accent": "#10b981"},
    {"screen_id": "agent_orchestration", "route": "/ai-agents?tab=orchestration", "title": "Agent Orchestration", "franchise": "Ben 10", "primary_characters": ["Ben Tennyson"], "placement": "central_intelligence", "accent": "#10b981"},
    {"screen_id": "agent_configuration", "route": "/ai-agents?tab=config", "title": "Agent Configuration", "franchise": "Ben 10", "primary_characters": ["Gwen Tennyson"], "placement": "central_intelligence", "accent": "#ec4899"},
    {"screen_id": "workflows", "route": "/workflows", "title": "Workflow Designer", "franchise": "Ben 10", "primary_characters": ["Kevin Levin"], "placement": "workflow_canvas", "accent": "#10b981"},
    {"screen_id": "agent_monitoring", "route": "/ai-agents?tab=monitoring", "title": "Agent Monitoring", "franchise": "Ben 10", "primary_characters": ["Grandpa Max"], "placement": "telemetry_bar", "accent": "#059669"},
    {"screen_id": "agent_execution", "route": "/ai-agents?tab=execution", "title": "Agent Execution", "franchise": "Ben 10", "primary_characters": ["Heatblast", "Grey Matter", "XLR8", "Upgrade", "Brainstorm", "Clockwork"], "placement": "agent_cards", "accent": "#10b981"},
    {"screen_id": "assistant", "route": "/assistant", "title": "InsureIQ AI Assistant", "franchise": "Aladdin", "primary_characters": ["Genie"], "placement": "conversational_companion", "accent": "#06b6d4"},
    {"screen_id": "rag_search", "route": "/assistant?tab=rag", "title": "RAG Search", "franchise": "Aladdin", "primary_characters": ["Genie"], "placement": "conversational_companion", "accent": "#06b6d4"},
    {"screen_id": "evidence_retrieval", "route": "/assistant?tab=evidence", "title": "Evidence Retrieval", "franchise": "Aladdin", "primary_characters": ["Carpet"], "placement": "evidence_tray", "accent": "#8b5cf6"},
    {"screen_id": "ai_explanations", "route": "/assistant?tab=explain", "title": "AI Explanations", "franchise": "Aladdin", "primary_characters": ["Aladdin"], "placement": "conversational_companion", "accent": "#0ea5e9"},
    {"screen_id": "knowledge_governance", "route": "/assistant?tab=governance", "title": "Knowledge Governance", "franchise": "Aladdin", "primary_characters": ["Princess Jasmine"], "placement": "governance_header", "accent": "#14b8a6"},
    {"screen_id": "analytics", "route": "/analytics", "title": "Analytics & Reports", "franchise": "Pink Panther", "primary_characters": ["Pink Panther"], "placement": "insight_companion", "accent": "#f43f5e"},
    {"screen_id": "kpi_dashboard", "route": "/analytics?tab=kpi", "title": "KPI Dashboard", "franchise": "Pink Panther", "primary_characters": ["Pink Panther"], "placement": "insight_companion", "accent": "#f43f5e"},
    {"screen_id": "management_reports", "route": "/analytics?tab=reports", "title": "Management Reports", "franchise": "Pink Panther", "primary_characters": ["Pink Panther", "The Inspector"], "placement": "insight_companion", "accent": "#f43f5e"},
    {"screen_id": "gamification", "route": "/gamification", "title": "Gamification & Learning", "franchise": "Pokémon", "primary_characters": ["Pikachu"], "placement": "collection_stage", "accent": "#eab308"},
    {"screen_id": "learning_missions", "route": "/gamification?tab=missions", "title": "Learning Missions", "franchise": "Pokémon", "primary_characters": ["Eevee"], "placement": "collection_stage", "accent": "#eab308"},
    {"screen_id": "achievements", "route": "/gamification?tab=achievements", "title": "Achievements", "franchise": "Pokémon", "primary_characters": ["Charizard"], "placement": "collection_stage", "accent": "#f97316"},
    {"screen_id": "training", "route": "/gamification?tab=training", "title": "Beginner & Interactive Training", "franchise": "Pokémon", "primary_characters": ["Bulbasaur", "Squirtle"], "placement": "collection_stage", "accent": "#22c55e"},
    {"screen_id": "team_collaboration", "route": "/gamification?tab=team", "title": "Team Collaboration", "franchise": "Pokémon", "primary_characters": ["Lucario"], "placement": "collection_stage", "accent": "#3b82f6"},
    {"screen_id": "workflow_tracking", "route": "/workflows?tab=tracking", "title": "Workflow Tracking", "franchise": "Sinbad: Legend of the Seven Seas", "primary_characters": ["Marina"], "placement": "milestone_rail", "accent": "#0ea5e9"},
    {"screen_id": "sla_monitoring", "route": "/workflows?tab=sla", "title": "SLA Monitoring", "franchise": "Sinbad: Legend of the Seven Seas", "primary_characters": ["Proteus"], "placement": "milestone_rail", "accent": "#0284c7"},
    {"screen_id": "administration", "route": "/administration", "title": "Administration", "franchise": "Mickey Mouse and Friends", "primary_characters": ["Mickey Mouse"], "placement": "floating_companion", "accent": "#475569"},
    {"screen_id": "audit", "route": "/audit", "title": "Audit Trail", "franchise": "Jackie Chan Adventures", "primary_characters": ["Uncle"], "placement": "compliance_panel", "accent": "#991b1b"},
    {"screen_id": "help_centre", "route": "/profile?tab=help", "title": "Help Centre", "franchise": "Mickey Mouse and Friends", "primary_characters": ["Goofy"], "placement": "floating_companion", "accent": "#2563eb"},
    {"screen_id": "characters", "route": "/characters", "title": "Character Gallery", "franchise": "Ben 10", "primary_characters": ["Ben Tennyson", "Tom Cat", "Jackie Chan", "Mickey Mouse"], "placement": "gallery_stage", "accent": "#6366f1"},
]

EVENT_MAPPINGS = [
    {"event": "user_logged_in", "character": "Mickey Mouse", "state": "welcome", "message": "Welcome to InsureIQ! Your workspace and priority submissions are ready."},
    {"event": "document_uploaded", "character": "Jerry Mouse", "state": "discovering", "message": "Document received and queued for intelligent intake inspection."},
    {"event": "batch_upload_started", "character": "Tom Cat", "state": "processing", "message": "Monitoring batch upload archive and verifying file integrity."},
    {"event": "classification_started", "character": "Tom Cat", "state": "searching", "message": "Scanning document layout to classify ACORD forms, loss runs, and SOVs."},
    {"event": "extraction_completed", "character": "Jerry Mouse", "state": "celebration", "message": "Field extraction completed with source bounding boxes linked."},
    {"event": "validation_failed", "character": "Tom Cat", "state": "warning", "message": "Discrepancy or missing required commercial field detected."},
    {"event": "qc_exception_detected", "character": "Jackie Chan", "state": "searching", "message": "Investigating extracted value mismatch against source document evidence."},
    {"event": "evidence_verified", "character": "Uncle", "state": "success", "message": "One more thing—evidence verified and logged to the compliance trail."},
    {"event": "agent_activated", "character": "Ben Tennyson", "state": "processing", "message": "Activating specialized Omnitrix AI agent for autonomous pipeline execution."},
    {"event": "agent_configured", "character": "Gwen Tennyson", "state": "assistance", "message": "Agent thresholds, model routing, and governance policies updated."},
    {"event": "workflow_integration_started", "character": "Kevin Levin", "state": "processing", "message": "Connecting pipeline nodes and synchronizing orchestration state."},
    {"event": "risk_analysis_started", "character": "Iron Man", "state": "thinking", "message": "Synthesizing loss history, TIV exposure, and underwriting signals for human review."},
    {"event": "ai_question_submitted", "character": "Genie", "state": "thinking", "message": "Searching indexed submission documents to assemble an evidence-grounded answer."},
    {"event": "evidence_retrieved", "character": "Carpet", "state": "discovering", "message": "Retrieved supporting source passages and page citations."},
    {"event": "learning_mission_completed", "character": "Pikachu", "state": "celebration", "message": "Quality learning mission completed! Accuracy XP awarded."},
    {"event": "submission_milestone_reached", "character": "Sinbad", "state": "celebration", "message": "Submission charted cleanly past its SLA milestone."},
]


def make_char(
    cid: str,
    name: str,
    franchise: str,
    series: str,
    appearances: str,
    category: str,
    ctype: str,
    relationships: str,
    is_main: bool,
    is_recurring: bool,
    is_antagonist: bool,
    base_char: str,
    alt_form: str | None,
    desc: str,
    modules: list[str],
    screens: list[str],
    events: list[str],
    sources: list[str],
    extra: dict[str, Any] | None = None,
) -> dict[str, Any]:
    slug = FRANCHISE_SLUGS[franchise]
    safe_id = cid.lower()
    record: dict[str, Any] = {
        "character_id": cid,
        "character_name": name,
        "franchise": franchise,
        "series": series,
        "season_or_film_appearance": appearances,
        "category": category,
        "character_type": ctype,
        "relationships": relationships,
        "is_main_character": is_main,
        "is_recurring": is_recurring,
        "is_antagonist": is_antagonist,
        "base_character": base_char,
        "alternate_form": alt_form,
        "description": desc,
        "asset_reference": f"/shared-assets/licensed-characters/{slug}/{safe_id}/",
        "animation_profile": f"{safe_id}_animation",
        "supported_animation_states": [s["id"] for s in ANIMATION_STATES],
        "assigned_modules": modules,
        "assigned_screens": screens,
        "event_mappings": events,
        "licence_status": "requires_authorized_asset",
        "availability": "pending_asset",
        "asset_formats_supported": ["rive", "lottie", "sprite", "2d_illustration", "3d_gltf"],
        "source_references": sources,
    }
    if extra:
        record.update(extra)
    return record


def build_tom_and_jerry() -> list[dict[str, Any]]:
    src_wiki = ["Wikipedia: List of Tom and Jerry characters", "MGM Theatrical Shorts Catalogue (1940-1967)"]
    src_tv = ["Tom and Jerry Wiki (Fandom)", "Warner Bros. Television Animation Series Guides"]
    items = [
        # Core Main Characters
        ("tj_001", "Tom Cat", "Theatrical Shorts (Hanna-Barbera / Deitch / Jones) & All Series", "1940 Puss Gets the Boot onward", "Main Character", "Anthropomorphic House Cat", "Rival/frenemy to Jerry; owned by Mammy Two Shoes, George & Joan, Rick & Ginger", True, True, False, "Tom Cat", None, "Resourceful blue-grey domestic cat monitoring batch document intake, classification, verification, and exception alerts.", ["documents", "repository"], ["Document intake", "Batch upload", "Classification", "Verification", "Duplicate detection", "Processing exceptions"], ["batch_upload_started", "classification_started", "validation_failed"], src_wiki),
        ("tj_002", "Jerry Mouse", "Theatrical Shorts & All Series", "1940 Puss Gets the Boot onward", "Main Character", "Anthropomorphic House Mouse", "Clever counterpart to Tom; uncle/guardian to Tuffy/Nibbles; cousin to Muscles & George", True, True, False, "Jerry Mouse", None, "Quick-witted brown mouse leading individual document upload, OCR scanning, field extraction, and document assistance.", ["documents"], ["Document intake", "Individual upload", "Classification", "OCR", "Data extraction", "Duplicate detection", "Document assistance"], ["document_uploaded", "extraction_completed"], src_wiki),
        ("tj_003", "Spike Bulldog", "Theatrical Shorts & All Series", "1942 Dog Trouble onward", "Main Character", "American Bulldog", "Father of Tyke; fiercely protective guardian", True, True, False, "Spike Bulldog", None, "Stern, dependable bulldog supervising document repository governance and retention vaults.", ["repository"], ["Document repository"], [], src_wiki),
        ("tj_004", "Tyke Bulldog", "Theatrical Shorts & All Series", "1949 Love That Pup onward", "Main Character", "Bulldog Puppy", "Son of Spike", True, True, False, "Tyke Bulldog", None, "Friendly bulldog puppy providing approachable guidance inside the document repository.", ["repository"], ["Document repository"], [], src_wiki),
        # Classic Theatrical Shorts Supporting & Recurring
        ("tj_005", "Butch", "Theatrical Shorts, Tales, Show, NY", "1943 Baby Puss onward", "Supporting / Rival", "Alley Cat", "Leader of the alley cat gang; rival/friend to Tom", False, True, True, "Butch", None, "Streetwise black-and-white alley cat featured in duplicate-check edge scenarios and learning exercises.", ["documents", "gamification"], ["Learning activities"], [], src_wiki),
        ("tj_006", "Toodles Galore", "Theatrical Shorts, Tales, Show, NY", "1946 Springtime for Thomas onward", "Supporting Character", "White Domestic Cat", "Tom's primary love interest", False, True, False, "Toodles Galore", None, "Elegant white feline with a bow appearing in document discovery and user-assist tips.", ["documents"], ["Document discovery"], [], src_wiki),
        ("tj_007", "Tuffy / Nibbles", "Theatrical Shorts, Tales, Show, Films", "1946 The Milky Waif onward", "Supporting Character", "Grey Diaper-Wearing Mouse", "Orphan mouse / Jerry's nephew", False, True, False, "Tuffy / Nibbles", "Nibbles (Theatrical alias)", "Curious little grey mouse dedicated to document discovery and rapid search navigation.", ["documents"], ["Document discovery"], [], src_wiki),
        ("tj_008", "Quacker", "Theatrical Shorts & Tom and Jerry Tales", "1950 Little Quacker onward", "Supporting Character", "Yellow Duckling", "Close friend of Jerry; son of Mama Duck & Henry", False, True, False, "Quacker", "Little Quacker", "Friendly duckling assisting with lightweight OCR verification hints.", ["documents"], ["Learning activities"], [], src_wiki),
        ("tj_009", "Lightning", "Theatrical Shorts", "1945 Trap Happy onward", "Supporting / Rival", "Orange Alley Cat", "Fast-moving alley cat in Butch's crew; rival to Tom", False, True, True, "Lightning", None, "High-speed orange alley cat symbolizing rapid document throughput checks.", ["documents"], ["Learning activities"], [], src_wiki),
        ("tj_010", "Meathead", "Theatrical Shorts", "1943 Sufferin' Cats! onward", "Supporting / Rival", "Brown Alley Cat", "Dim-witted alley cat; member of Butch's gang", False, True, True, "Meathead", None, "Gruff alley cat appearing in exception-handling training modules.", ["documents", "gamification"], ["Learning activities"], [], src_wiki),
        ("tj_011", "Topsy", "Theatrical Shorts", "1943 Baby Puss onward", "Supporting Character", "Young Alley Kitten", "Youngest member of Butch's alley cat trio", False, True, False, "Topsy", None, "Naive kitten featured in beginner document intake onboarding scenarios.", ["documents", "gamification"], ["Learning activities"], [], src_wiki),
        ("tj_012", "Mammy Two Shoes", "Theatrical Shorts (Hanna-Barbera)", "1940 Puss Gets the Boot to 1952 Push-Button Kitty", "Supporting Character", "Human Housekeeper", "Tom's original human owner/housekeeper", False, True, False, "Mammy Two Shoes", None, "Classic era homeowner character catalogued for historical franchise completeness.", ["characters"], [], [], src_wiki),
        ("tj_013", "George", "Theatrical Shorts (Hanna-Barbera)", "1950 Life with Tom / 1954 Pet Peeve onward", "Supporting Character", "Human Owner", "Husband of Joan; owner of Tom, Jerry, and Spike", False, True, False, "George", None, "Suburban homeowner from classic mid-1950s shorts.", ["characters"], [], [], src_wiki),
        ("tj_014", "Joan", "Theatrical Shorts (Hanna-Barbera)", "1954 Pet Peeve onward", "Supporting Character", "Human Owner", "Wife of George; owner of Tom and Jerry", False, True, False, "Joan", None, "Suburban homeowner from classic mid-1950s shorts.", ["characters"], [], [], src_wiki),
        ("tj_015", "Jeannie", "Theatrical Shorts (Hanna-Barbera)", "1956 Busy Buddies / 1957 Tot Watchers", "Supporting Character", "Human Babysitter", "Teenage babysitter looking after Baby", False, True, False, "Jeannie", None, "Phone-chatting babysitter in classic Hanna-Barbera shorts.", ["characters"], [], [], src_wiki),
        ("tj_016", "Uncle Pecos", "Theatrical Shorts (Hanna-Barbera)", "1955 Pecos Pest", "Supporting Character", "Country Mouse Musician", "Jerry's guitar-playing uncle", False, False, False, "Uncle Pecos", None, "Banjo/guitar-strumming mouse from Pecos Pest.", ["characters"], [], [], src_wiki),
        ("tj_017", "Cousin George", "Theatrical Shorts (Hanna-Barbera)", "1957 Timid Tabby", "Supporting Character", "Cat (Tom's Lookalike Cousin)", "Tom's cousin who is terrified of mice", False, False, False, "Cousin George", None, "Tom's anxious lookalike cousin from Timid Tabby.", ["characters"], [], [], src_wiki),
        ("tj_018", "Cousin Muscles", "Theatrical Shorts (Hanna-Barbera)", "1951 Jerry's Cousin", "Supporting Character", "Strongman Mouse", "Jerry's immensely strong cousin", False, False, False, "Cousin Muscles", "Muscles Mouse", "Powerhouse cousin of Jerry who protects mice from bullies.", ["characters"], [], [], src_wiki),
        ("tj_019", "The Little Duck", "Theatrical Shorts (Hanna-Barbera)", "1950s shorts (The Duck Doctor / Happy Go Ducky)", "Supporting Character", "Duckling", "Recurring duckling variant in classic MGM shorts", False, True, False, "Quacker", "The Little Duck", "Classic MGM duckling character entry.", ["characters"], [], [], src_wiki),
        ("tj_020", "The Little Orphan", "Theatrical Shorts (Hanna-Barbera)", "1949 The Little Orphan", "Supporting Character", "Orphan Mouse", "Early appearance of Nibbles/Tuffy as an orphan mouse", False, False, False, "Tuffy / Nibbles", "The Little Orphan", "Academy Award-winning short appearance of the hungry orphan mouse.", ["characters"], [], [], src_wiki),
        ("tj_021", "The Mouse Scouts", "Theatrical Shorts", "Classic scout troop appearances", "Supporting Group", "Mouse Scout Troop", "Young scout mice trained under Jerry", False, False, False, "The Mouse Scouts", None, "Scout mice appearing in classic scouting episodes.", ["characters"], [], [], src_tv),
        ("tj_022", "Goldie", "Theatrical Shorts", "Goldfish character in classic shorts", "Supporting Character", "Pet Goldfish", "Household goldfish often rescued by Jerry from Tom", False, True, False, "Goldie", None, "Household pet goldfish protected by Jerry.", ["characters"], [], [], src_tv),
        ("tj_023", "Red", "Theatrical Shorts / Tex Avery MGM", "1943 Red Hot Riding Hood & T&J crossovers", "Supporting / Crossover", "Showgirl", "Iconic MGM animated character in Droopy/T&J crossover lineage", False, False, False, "Red", None, "MGM classic crossover figure alongside Droopy.", ["characters"], [], [], src_tv),
        ("tj_024", "Toots", "Theatrical Shorts (Hanna-Barbera)", "1942 Puss n' Toots / 1945 The Mouse Comes to Dinner", "Supporting Character", "Yellow/White Cat", "Tom's early glamorous feline crush", False, True, False, "Toots", None, "Early theatrical love interest of Tom before Toodles Galore.", ["characters"], [], [], src_wiki),
        ("tj_025", "Fifi", "Theatrical Shorts / TV Series", "Recurring poodle / French cat", "Supporting Character", "Poodle / Cat", "Pampered French pet character", False, False, False, "Fifi", None, "Pampered pet appearing in household episodes.", ["characters"], [], [], src_tv),
        ("tj_026", "Pugsy", "Theatrical Shorts (Hanna-Barbera)", "1948 The Truce Hurts", "Supporting Character", "Stray Dog", "Companion of Stinker in The Truce Hurts", False, False, False, "Pugsy", None, "Alley dog from The Truce Hurts.", ["characters"], [], [], src_wiki),
        ("tj_027", "Stinker", "Theatrical Shorts (Hanna-Barbera)", "1948 The Truce Hurts", "Supporting Character", "Stray Dog", "Companion dog referenced in the truce treaty", False, False, False, "Stinker", None, "Stray dog character from The Truce Hurts.", ["characters"], [], [], src_wiki),
        ("tj_028", "Napoleon", "Theatrical Shorts & Tom & Jerry Kids", "1954 Pet Peeve / T&J Kids", "Supporting Character", "Small Dog / Puppy", "Small dog rival in Pet Peeve and puppy in T&J Kids", False, True, False, "Napoleon", None, "Small canine character across classic shorts and Tom & Jerry Kids.", ["characters"], [], [], src_tv),
        ("tj_029", "The Witch", "Theatrical Shorts (Hanna-Barbera)", "1957 The Flying Sorceress", "Supporting / Antagonist", "Human Witch", "Witch whose flying broom Tom accidentally rides", False, False, True, "The Witch", None, "Witch from The Flying Sorceress (1956).", ["characters"], [], [], src_wiki),
        ("tj_030", "Clint Clobber", "Theatrical Shorts (Gene Deitch)", "1961 Down and Outing to 1962 High Steaks", "Antagonist / Owner", "Human Owner", "Hot-tempered bald owner of Tom in the Gene Deitch shorts", False, True, True, "Clint Clobber", None, "Primary human owner in the 1961-1962 Gene Deitch Prague shorts.", ["characters"], [], [], src_wiki),
        ("tj_031", "The White Mouse", "Theatrical Shorts (Hanna-Barbera)", "1952 The Missing Mouse", "Supporting Character", "Explosive Laboratory Mouse", "Escaped lab mouse painted/resembling Jerry", False, False, False, "The White Mouse", None, "Explosive white lab mouse from The Missing Mouse.", ["characters"], [], [], src_wiki),
        ("tj_032", "Baby (The Infant)", "Theatrical Shorts (Hanna-Barbera)", "1956 Busy Buddies / 1957 Tot Watchers", "Supporting Character", "Human Baby", "Crawling baby watched over by Tom and Jerry", False, True, False, "Baby", None, "Curious toddler guarded by Tom and Jerry while Jeannie is distracted.", ["characters"], [], [], src_wiki),
        ("tj_033", "Eagle", "Theatrical Shorts", "1945 Flirty Birdy", "Supporting / Antagonist", "Bald Eagle", "Eagle who falls for Tom disguised as a female bird", False, False, True, "Eagle", None, "Infatuated eagle from Flirty Birdy.", ["characters"], [], [], src_wiki),
        ("tj_034", "Mama Duck", "Theatrical Shorts", "Classic duckling shorts", "Supporting Character", "Mother Duck", "Mother of Quacker", False, True, False, "Mama Duck", None, "Protective mother of Little Quacker.", ["characters"], [], [], src_tv),
        ("tj_035", "Henry Duck", "Theatrical Shorts", "1950s Quacker shorts", "Supporting Character", "Father Duck", "Father of Quacker", False, False, False, "Henry Duck", None, "Father duck in Quacker episodes.", ["characters"], [], [], src_tv),
        ("tj_036", "Cuckoo", "Theatrical Shorts", "1953 Johann Mouse / Cuckoo Clock", "Supporting Character", "Clock Cuckoo / Canary", "Bird living in household clock", False, False, False, "Cuckoo", None, "Small household bird appearing in classic shorts.", ["characters"], [], [], src_tv),
        ("tj_037", "Mech-Cat / Mechano", "Theatrical Shorts (Hanna-Barbera)", "1952 Push-Button Kitty", "Supporting / Rival", "Robotic Cat", "Automated mouse-catching robot cat", False, False, False, "Mechano", None, "Robotic cat from Push-Button Kitty.", ["characters"], [], [], src_wiki),
        # Crossovers (Droopy & Barney Bear)
        ("tj_038", "Droopy", "MGM Crossovers & Tom & Jerry Kids / Films", "1943 Dumb-Hounded onward; T&J Kids (1990)", "Crossover Main Character", "Basset Hound", "Father of Dripple; deadpan MGM detective/star", True, True, False, "Droopy", None, "Deadpan basset hound appearing in Tom & Jerry Kids segments and direct-to-video crossover films.", ["characters"], [], [], src_wiki),
        ("tj_039", "Dripple", "Tom & Jerry Kids", "1990-1993 Tom & Jerry Kids", "Crossover / Supporting", "Basset Hound Puppy", "Son of Droopy", False, True, False, "Dripple", None, "Droopy's calm-voiced puppy son from Tom & Jerry Kids.", ["characters"], [], [], src_wiki),
        ("tj_040", "Barney Bear", "MGM Theatrical Shorts & Crossovers", "1939 The Bear That Couldn't Sleep onward", "Crossover Character", "Anthropomorphic Bear", "MGM classic ensemble colleague", False, False, False, "Barney Bear", None, "Classic MGM bear character identified in crossover & archival MGM material.", ["characters"], [], [], src_wiki),
        # Tom & Jerry Kids (1990-1993)
        ("tj_041", "Tom (Kid Version)", "Tom & Jerry Kids", "1990-1993", "Alternate Version", "Kitten", "Younger version of Tom Cat", False, True, False, "Tom Cat", "Tom (Kid)", "Young kitten version of Tom wearing a red cap in Tom & Jerry Kids.", ["characters"], [], [], src_tv),
        ("tj_042", "Jerry (Kid Version)", "Tom & Jerry Kids", "1990-1993", "Alternate Version", "Young Mouse", "Younger version of Jerry Mouse", False, True, False, "Jerry Mouse", "Jerry (Kid)", "Young mouse version of Jerry wearing a red bow tie in Tom & Jerry Kids.", ["characters"], [], [], src_tv),
        ("tj_043", "Urfo", "Tom & Jerry Kids", "1990-1993", "Supporting Character", "Alien Dog", "Befriends young Tom and Jerry", False, True, False, "Urfo", None, "Playful alien dog from Tom & Jerry Kids.", ["characters"], [], [], src_tv),
        ("tj_044", "Calaboose Cal", "Tom & Jerry Kids", "1990-1993", "Supporting Character", "Dog / Western Marshal", "Sheriff rival/foil to Droopy", False, True, True, "Calaboose Cal", None, "Recurring western/city foil in Droopy segments of Tom & Jerry Kids.", ["characters"], [], [], src_wiki),
        ("tj_045", "Miss Vavoom", "Tom & Jerry Kids", "1990-1993", "Supporting Character", "Human Showgirl", "Droopy's love interest", False, True, False, "Miss Vavoom", None, "Recurring glamour star in Droopy & Dripple segments.", ["characters"], [], [], src_wiki),
        ("tj_046", "McWolf", "Tom & Jerry Kids", "1990-1993", "Antagonist", "Anthropomorphic Wolf", "Arch-rival to Droopy and Dripple", False, True, True, "McWolf", None, "Main wolf villain in Droopy & Dripple segments.", ["characters"], [], [], src_tv),
        ("tj_047", "Wild Mouse", "Tom & Jerry Kids", "1990-1993", "Supporting Character", "Feral Mouse", "Wild cousin/counterpart to Jerry", False, True, False, "Wild Mouse", None, "Energetic, wild-behaving mouse from Tom & Jerry Kids.", ["characters"], [], [], src_tv),
        ("tj_048", "Bernie", "Tom & Jerry Kids", "1990-1993", "Supporting Character", "Bluebird", "Friend of Wild Mouse", False, True, False, "Bernie", None, "Small bird companion in Tom & Jerry Kids.", ["characters"], [], [], src_tv),
        ("tj_049", "Clyde", "Tom & Jerry Kids", "1990-1993", "Antagonist", "Cat", "Tough rival cat in Tom & Jerry Kids", False, True, True, "Clyde", None, "Recurring bully cat in Tom & Jerry Kids.", ["characters"], [], [], src_tv),
        ("tj_050", "Kyle", "Tom & Jerry Kids", "1990-1993", "Supporting / Antagonist", "Alley Cat", "Partner of Clyde", False, True, True, "Kyle", None, "Alley cat sidekick in Tom & Jerry Kids.", ["characters"], [], [], src_tv),
        # Tom and Jerry Tales (2006-2008) & The Tom and Jerry Show (2014-2021) & NY (2021)
        ("tj_051", "Mrs. Two-Shoes", "Tom and Jerry Tales", "2006-2008", "Supporting Character", "Human Owner", "Modern reimagining of Tom's owner", False, True, False, "Mrs. Two-Shoes", "Modern Mammy Two Shoes", "Homeowner in Tom and Jerry Tales.", ["characters"], [], [], src_tv),
        ("tj_052", "Rick", "The Tom and Jerry Show (2014)", "2014-2021", "Supporting Character", "Human Owner", "Husband of Ginger; favors Spike", False, True, False, "Rick", None, "Homeowner in The Tom and Jerry Show.", ["characters"], [], [], src_tv),
        ("tj_053", "Ginger", "The Tom and Jerry Show (2014)", "2014-2021", "Supporting Character", "Human Owner", "Wife of Rick; favors Tom", False, True, False, "Ginger", None, "Homeowner in The Tom and Jerry Show.", ["characters"], [], [], src_tv),
        ("tj_054", "Hildie", "The Tom and Jerry Show (2014)", "2014-2021", "Supporting Character", "Witch", "Sister of Beatie; owner of Tom and Jerry in witch segments", False, True, False, "Hildie", None, "Friendly witch sister in The Tom and Jerry Show.", ["characters"], [], [], src_tv),
        ("tj_055", "Beatie", "The Tom and Jerry Show (2014)", "2014-2021", "Supporting Character", "Witch", "Sister of Hildie", False, True, False, "Beatie", None, "Quirky witch sister in The Tom and Jerry Show.", ["characters"], [], [], src_tv),
        ("tj_056", "Newt", "The Tom and Jerry Show (2014)", "2014-2021", "Supporting Character", "Amphibian Familiar", "Eye-patched newt living with Hildie and Beatie", False, True, False, "Newt", None, "Sarcastic newt in the witches' cottage.", ["characters"], [], [], src_tv),
        ("tj_057", "Napoleon (The Rat)", "The Tom and Jerry Show (2014)", "2014-2021", "Supporting Character", "Lab Rat", "Smart lab rat friend of Jerry in Bigby's lab", False, True, False, "Napoleon (Lab Rat)", None, "Scientific lab rat in Dr. Bigby segments.", ["characters"], [], [], src_tv),
        ("tj_058", "Hamster (Dr. Bigby's)", "The Tom and Jerry Show (2014)", "2014-2021", "Supporting Character", "Lab Hamster", "Lab companion of Napoleon and Jerry", False, True, False, "Bigby's Hamster", None, "Silent expressive lab hamster in Dr. Bigby segments.", ["characters"], [], [], src_tv),
        ("tj_059", "Dr. Bigby", "The Tom and Jerry Show (2014)", "2014-2021", "Supporting Character", "Human Scientist", "Inventor employing Jerry & Napoleon in his lab", False, True, False, "Dr. Bigby", None, "Eccentric scientist from The Tom and Jerry Show.", ["characters"], [], [], src_tv),
        ("tj_060", "Cates", "The Tom and Jerry Show (2014)", "2014-2021", "Supporting Character", "Human Butler", "Aristocratic butler of Lady and Lord", False, True, False, "Cates", None, "Butler in the Downton-inspired estate segments.", ["characters"], [], [], src_tv),
        ("tj_061", "Winston", "The Tom and Jerry Show (2014)", "2014-2021", "Supporting Character", "Bulldog / Estate Dog", "Estate dog in Cates segments", False, True, False, "Winston", None, "Estate canine character in The Tom and Jerry Show.", ["characters"], [], [], src_tv),
        ("tj_062", "Misty", "The Tom and Jerry Show (2014)", "2014-2021", "Supporting Character", "Cat", "Neighborhood cat character", False, True, False, "Misty", None, "Recurring feline acquaintance in The Tom and Jerry Show.", ["characters"], [], [], src_tv),
        ("tj_063", "Polly", "Tom and Jerry in New York", "2021", "Supporting Character", "Hotel Concierge", "Royal Gate Hotel staff member", False, True, False, "Polly", None, "Hotel staff member at the Royal Gate Hotel in New York.", ["characters"], [], [], src_tv),
        ("tj_064", "Chef (Royal Gate)", "Tom and Jerry in New York", "2021", "Supporting Character", "Hotel Chef", "Royal Gate Hotel head chef", False, True, False, "Royal Gate Chef", None, "Temperamental hotel chef chasing Tom and Jerry.", ["characters"], [], [], src_tv),
        # Theatrical & Direct-to-Video Films
        ("tj_065", "Robyn Starling", "Tom and Jerry: The Movie (1992)", "1992 Theatrical Film", "Film Protagonist", "Human Girl", "Befriends Tom and Jerry while searching for her father", False, False, False, "Robyn Starling", None, "Co-protagonist of the 1992 theatrical musical feature.", ["characters"], [], [], src_wiki),
        ("tj_066", "Aunt Figg", "Tom and Jerry: The Movie (1992)", "1992 Theatrical Film", "Film Antagonist", "Human Guardian", "Robyn's greedy guardian; owner of Ferdinand", False, False, True, "Aunt Figg", None, "Primary antagonist of Tom and Jerry: The Movie (1992).", ["characters"], [], [], src_wiki),
        ("tj_067", "Lickboot", "Tom and Jerry: The Movie (1992)", "1992 Theatrical Film", "Film Antagonist", "Human Lawyer", "Aunt Figg's scheming lawyer", False, False, True, "Lickboot", None, "Corrupt attorney in Tom and Jerry: The Movie.", ["characters"], [], [], src_wiki),
        ("tj_068", "Puggsy", "Tom and Jerry: The Movie (1992)", "1992 Theatrical Film", "Film Supporting", "Stray Dog", "Streetwise mentor dog to Tom and Jerry alongside Frankie da Flea", False, False, False, "Puggsy", None, "Kindhearted alley dog in the 1992 film.", ["characters"], [], [], src_wiki),
        ("tj_069", "Frankie da Flea", "Tom and Jerry: The Movie (1992)", "1992 Theatrical Film", "Film Supporting", "Flea", "Best friend of Puggsy", False, False, False, "Frankie da Flea", None, "Fast-talking flea companion in the 1992 film.", ["characters"], [], [], src_wiki),
        ("tj_070", "Dr. Applecheek", "Tom and Jerry: The Movie (1992)", "1992 Theatrical Film", "Film Antagonist", "Human Animal Catcher", "Owner of the crooked pet shelter", False, False, True, "Dr. Applecheek", None, "Villainous pound owner in the 1992 film.", ["characters"], [], [], src_wiki),
        ("tj_071", "Ferdinand", "Tom and Jerry: The Movie (1992)", "1992 Theatrical Film", "Film Antagonist", "Dachshund", "Aunt Figg's spoiled, obese dog", False, False, True, "Ferdinand", None, "Skateboard-riding dachshund in the 1992 film.", ["characters"], [], [], src_wiki),
        ("tj_072", "Captain Kiddie", "Tom and Jerry: The Movie (1992)", "1992 Theatrical Film", "Film Supporting", "Amusement Park Owner", "Runs Kiddie's Carnival with Squawk", False, False, False, "Captain Kiddie", None, "Eccentric carnival owner in the 1992 film.", ["characters"], [], [], src_wiki),
        ("tj_073", "Chip (The Wizard Boy)", "Tom and Jerry: The Magic Ring (2002)", "2002 Direct-to-Video Film", "Film Supporting", "Young Wizard", "Leaves his magical ring in Tom's care", False, False, False, "Chip", None, "Young wizard from Tom and Jerry: The Magic Ring.", ["characters"], [], [], src_tv),
        ("tj_074", "Peep", "Tom and Jerry: Blast Off to Mars (2005)", "2005 Direct-to-Video Film", "Film Supporting", "Martian Girl", "Helps Tom and Jerry stop the Martian invasion", False, False, False, "Peep", None, "Friendly Martian character from Blast Off to Mars.", ["characters"], [], [], src_tv),
        ("tj_075", "Biff Buzzard", "Tom and Jerry: Blast Off to Mars (2005)", "2005 Direct-to-Video Film", "Film Supporting", "Astronaut", "Commander of the Mars mission", False, False, False, "Biff Buzzard", None, "Space mission commander in Blast Off to Mars.", ["characters"], [], [], src_tv),
        ("tj_076", "Nelly", "Tom and Jerry: A Nutcracker Tale (2007)", "2007 Direct-to-Video Film", "Film Supporting", "Toy Pony", "Animated toy pony aiding Jerry in the Toy Kingdom", False, False, False, "Nelly", None, "Brave toy pony from A Nutcracker Tale.", ["characters"], [], [], src_tv),
        ("tj_077", "Paulie", "Tom and Jerry: A Nutcracker Tale (2007)", "2007 Direct-to-Video Film", "Film Supporting", "Toy Ornament", "Companion in the Toy Kingdom", False, False, False, "Paulie", None, "Animated ornament companion in A Nutcracker Tale.", ["characters"], [], [], src_tv),
        ("tj_078", "King of the Cats", "Tom and Jerry: A Nutcracker Tale (2007)", "2007 Direct-to-Video Film", "Film Antagonist", "Alley Cat Monarch", "Rules the Toy Kingdom's usurping alley cats", False, False, True, "King of the Cats", None, "Main antagonist of A Nutcracker Tale.", ["characters"], [], [], src_tv),
        ("tj_079", "Red (Sherlock Holmes)", "Tom and Jerry Meet Sherlock Holmes (2010)", "2010 Direct-to-Video Film", "Film Supporting", "Singer", "Falsely accused London singer (MGM Red crossover)", False, False, False, "Red", "Red (Sherlock Holmes)", "Crossover appearance of Red in Sherlock Holmes.", ["characters"], [], [], src_tv),
        ("tj_080", "Kayla Forester", "Tom & Jerry (2021 Film)", "2021 Theatrical Hybrid Film", "Film Protagonist", "Human Event Planner", "Hires Tom at the Royal Gate Hotel", False, False, False, "Kayla Forester", None, "Human lead from the 2021 live-action/animated feature.", ["characters"], [], [], src_wiki),
        ("tj_081", "Terence Mendoza", "Tom & Jerry (2021 Film)", "2021 Theatrical Hybrid Film", "Film Antagonist", "Human Event Manager", "Rival to Kayla at the Royal Gate Hotel", False, False, True, "Terence Mendoza", None, "Antagonist event manager from the 2021 feature.", ["characters"], [], [], src_wiki),
        ("tj_082", "Preeta Mehta", "Tom & Jerry (2021 Film)", "2021 Theatrical Hybrid Film", "Film Supporting", "Human Bride", "Bride whose wedding takes place at the Royal Gate Hotel", False, False, False, "Preeta Mehta", None, "Co-star of the 2021 film wedding storyline.", ["characters"], [], [], src_wiki),
    ]
    return [make_char(*row[:15], "Tom & Jerry", *row[1:]) for row in []] + [
        make_char(
            cid, name, "Tom & Jerry", series, app, cat, ctype, rel, main, rec, ant, base, alt, desc, mods, scrs, evs, src
        )
        for (cid, name, series, app, cat, ctype, rel, main, rec, ant, base, alt, desc, mods, scrs, evs, src) in items
    ]


def build_ben10() -> list[dict[str, Any]]:
    chars: list[dict[str, Any]] = []
    src_b10 = ["Ben 10 Wiki (Fandom)", "Wikipedia: List of Ben 10 characters"]

    # Main Characters, Allies & Plumbers
    allies = [
        ("ben_char_001", "Ben Tennyson", "All Series (OS, AF, UA, OV, Reboot)", "2005 Pilot onward", "Main Protagonist", "Human / Omnitrix Wielder", "Grandson of Max; cousin of Gwen; partner of Rook", True, True, False, "Ben Tennyson", None, "Primary Omnitrix wielder orchestrating the InsureIQ AI Agent Command Centre and multi-agent pipelines.", ["ai-agents", "workflows"], ["AI Agent Command Centre", "Agent orchestration", "Agent failure management"], ["agent_activated"], src_b10),
        ("ben_char_002", "Gwen Tennyson", "All Series (OS, AF, UA, OV, Reboot)", "2005 Pilot onward", "Main Protagonist", "Human / Anodite Hybrid", "Cousin of Ben; granddaughter of Max & Verdona; partner of Kevin", True, True, False, "Gwen Tennyson", "Lucky Girl / Anodite Form", "Anodite prodigy governing AI intelligence, prompt governance, and agent configuration.", ["ai-agents"], ["Agent configuration", "AI intelligence", "Agent failure management"], ["agent_configured"], src_b10),
        ("ben_char_003", "Grandpa Max (Max Tennyson)", "All Series (OS, AF, UA, OV, Reboot)", "2005 Pilot onward", "Main Protagonist", "Human / Senior Plumber Magister", "Grandfather of Ben and Gwen; legendary Plumber", True, True, False, "Max Tennyson", None, "Veteran Plumber providing AI telemetry monitoring, latency oversight, and safety governance.", ["ai-agents", "audit"], ["AI monitoring", "Agent monitoring"], [], src_b10),
        ("ben_char_004", "Kevin Levin", "All Series (OS, AF, UA, OV, Reboot)", "2005 Kevin 11 onward", "Main Protagonist / Former Antagonist", "Osmosian / Human Hybrid", "Ally of Ben; partner of Gwen", True, True, False, "Kevin Levin", "Kevin 11 (Mutated Amalgam)", "Osmosian mechanic designing workflow nodes, integrations, and tool connectors.", ["workflows", "ai-agents"], ["Workflow designer"], ["workflow_integration_started"], src_b10),
        ("ben_char_005", "Rook Blonko", "Ben 10: Omniverse", "2012 The More Things Change onward", "Main Protagonist", "Revonnahgander / Plumber", "Ben's official Plumber partner in Omniverse", True, True, False, "Rook Blonko", None, "Disciplined Revonnahgander Plumber overseeing operational execution and Proto-Tool diagnostics.", ["ai-agents"], ["Operational monitoring"], [], src_b10),
        ("ben_char_006", "Julie Yamamoto", "Alien Force / Ultimate Alien / Omniverse", "2008 Ben 10 Returns onward", "Ally", "Human / Ship Partner", "Partner of Ship; former girlfriend of Ben", False, True, False, "Julie Yamamoto", None, "Skilled tennis champion and Ship partner assisting Galactic operations.", ["characters"], [], [], src_b10),
        ("ben_char_007", "Cooper Daniels", "OS / Alien Force / Ultimate Alien / Omniverse", "2007 Ben 10 vs. Negative 10 onward", "Ally", "Technopath Human", "Plumber ally able to control machines mentally", False, True, False, "Cooper Daniels", None, "Technopath ally aiding agent infrastructure diagnostics.", ["characters"], [], [], src_b10),
        ("ben_char_008", "Kai Green", "OS / Omniverse", "2006 Benwolf onward", "Ally", "Human", "Granddaughter of Wes Green; Ben's future wife", False, True, False, "Kai Green", None, "Artifact researcher and future ally in Omniverse.", ["characters"], [], [], src_b10),
        ("ben_char_009", "Ben 10,000", "OS / Ultimate Alien / Omniverse", "2006 Ben 10,000 onward", "Alternate Future Version", "Human / Master Omnitrix Wielder", "Future version of Ben Tennyson", False, True, False, "Ben Tennyson", "Ben 10,000 / Ultimate Ben / Biomnitrix", "Master-control future Ben directing advanced multi-agent AI operations.", ["ai-agents"], ["Advanced AI operations"], [], src_b10),
        ("ben_char_010", "Ken Tennyson", "OS / Omniverse", "2007 Ken 10 onward", "Future Ally", "Human / Spanner", "Son of Ben 10,000 and Kai Green", False, True, False, "Ken Tennyson", "Spanner", "Future Omnitrix wielder and time-traveling hero Spanner.", ["characters"], [], [], src_b10),
        ("ben_char_011", "Azmuth", "OS / AF / UA / Omniverse / Reboot", "2007 Secret of the Omnitrix onward", "Major Ally", "Galvan (First Thinker)", "Creator of the Omnitrix", False, True, False, "Azmuth", None, "First Thinker of Galvan Prime; architect of the Omnitrix model registry.", ["ai-agents", "characters"], [], [], src_b10),
        ("ben_char_012", "Professor Paradox", "Alien Force / Ultimate Alien / Omniverse", "2008 Paradox onward", "Major Ally", "Ageless Time Walker", "Mentor and guardian of the timestream", False, True, False, "Professor Paradox", None, "Chronological navigator overseeing timeline and audit consistency.", ["characters"], [], [], src_b10),
        ("ben_char_013", "Verdona", "Alien Force / Ultimate Alien", "2008 What Are Little Girls Made Of? onward", "Ally", "Anodite", "Grandmother of Ben and Gwen; wife of Max", False, True, False, "Verdona", None, "Free-spirited Anodite matriarch.", ["characters"], [], [], src_b10),
        ("ben_char_014", "Magister Labrid", "Alien Force", "2008 Ben 10 Returns", "Plumber Ally", "Plumber Magister", "Recruited Ben, Gwen, and Kevin to fight the Highbreed", False, False, False, "Magister Labrid", None, "Honorable Plumber Magister who catalyzed the Alien Force team.", ["characters"], [], [], src_b10),
        ("ben_char_015", "Magister Prior Gilhil", "Alien Force / Ultimate Alien", "2009 War of the Worlds onward", "Plumber Ally", "Plumber Magister", "High-ranking Earth sector Plumber commander", False, True, False, "Magister Prior Gilhil", None, "Plumber sector commander overseeing Earth compliance.", ["characters"], [], [], src_b10),
        ("ben_char_016", "Tetrax Shard", "OS / Alien Force / Omniverse", "2006 Hunted onward", "Ally", "Petrosapien", "Bounty hunter turned noble mentor to Ben", False, True, False, "Tetrax Shard", None, "Last noble guardian of Petropia and ally to Azmuth.", ["characters"], [], [], src_b10),
        ("ben_char_017", "Blukic", "Omniverse", "2012 onward", "Plumber Ally", "Galvan Technician", "Partner of Driba at Undertown Plumber HQ", False, True, False, "Blukic", None, "Galvan Plumber researcher maintaining backend tech.", ["characters"], [], [], src_b10),
        ("ben_char_018", "Driba", "Omniverse", "2012 onward", "Plumber Ally", "Galvan Technician", "Partner of Blukic at Undertown Plumber HQ", False, True, False, "Driba", None, "Galvan Plumber engineer paired with Blukic.", ["characters"], [], [], src_b10),
        ("ben_char_019", "Magister Patelliday", "Ultimate Alien / Omniverse", "2011 onward", "Plumber Ally", "Piscciss Volann", "Plumber Magister stationed at Earth HQ", False, True, False, "Magister Patelliday", None, "Aquatic Plumber Magister commanding Earth operations.", ["characters"], [], [], src_b10),
        ("ben_char_020", "Gluto", "OS", "2007 Secret of the Omnitrix", "Ally", "Protost", "Pilot of Tetrax's ship", False, False, False, "Gluto", None, "Loyal Protost co-pilot.", ["characters"], [], [], src_b10),
        ("ben_char_021", "Ester", "Omniverse", "2012 Hot Stretch onward", "Ally", "Kraaho / Human Hybrid", "Leader of Undertown Kraaho; Ben's ally", False, True, False, "Ester", None, "Stretchable Kraaho leader and ally.", ["characters"], [], [], src_b10),
        ("ben_char_022", "Ship", "Alien Force / Ultimate Alien / Omniverse", "2008 Pier Pressure onward", "Ally", "Galvanic Mechamorph", "Julie's techno-organic pet/battleship", False, True, False, "Ship", None, "Mechamorph companion created from Baz-El.", ["characters"], [], [], src_b10),
        ("ben_char_023", "Skurd", "Omniverse", "2015 Stickiest Situation onward", "Ally", "Slimebiote", "Symbiote attaching to the Omnitrix", False, True, False, "Skurd", None, "DNA-manipulating Slimebiote.", ["characters"], [], [], src_b10),
        ("ben_char_024", "Helen Wheels", "Alien Force / Ultimate Alien / Omniverse", "2008 Plumbed Helpers onward", "Plumber Ally", "Kineceleran-Human Hybrid", "Plumber Helper; brother Pierce", False, True, False, "Helen Wheels", None, "High-speed Plumber Helper.", ["characters"], [], [], src_b10),
        ("ben_char_025", "Manny Armstrong", "Alien Force / Ultimate Alien / Omniverse", "2008 Plumbed Helpers onward", "Plumber Ally", "Tetramand-Human Hybrid", "Plumber Helper", False, True, False, "Manny Armstrong", None, "Four-armed Plumber Helper.", ["characters"], [], [], src_b10),
        ("ben_char_026", "Alan Albright", "Alien Force / Ultimate Alien / Omniverse", "2008 Everybody Talks About the Weather onward", "Plumber Ally", "Pyronite-Human Hybrid", "Plumber Helper", False, True, False, "Alan Albright", None, "Pyrokinetic Plumber Helper.", ["characters"], [], [], src_b10),
        ("ben_char_027", "Pierce Wheels", "Alien Force / Ultimate Alien", "2008 Plumbed Helpers onward", "Plumber Ally", "Porcupine-like Alien-Human Hybrid", "Brother of Helen Wheels", False, True, False, "Pierce Wheels", None, "Quill-projecting Plumber Helper.", ["characters"], [], [], src_b10),
        ("ben_char_028", "Rad Dudesman", "Omniverse", "2013 Rad onward", "Ally", "Duck-like Alien Smuggler", "Smuggler hired by Plumbers", False, True, False, "Rad Dudesman", None, "Resourceful interstellar pilot.", ["characters"], [], [], src_b10),
        ("ben_char_029", "Argit", "Alien Force / Ultimate Alien / Omniverse", "2008 Kevin's Big Score onward", "Supporting / Opportunist", "Porcupine-like Alien", "Informant and later President of Earth", False, True, False, "Argit", None, "Shrewd interstellar broker and informant.", ["characters"], [], [], src_b10),
        ("ben_char_030", "Sandra Tennyson", "All Series", "2005 onward", "Supporting", "Human", "Ben's mother", False, True, False, "Sandra Tennyson", None, "Ben's caring mother.", ["characters"], [], [], src_b10),
        ("ben_char_031", "Carl Tennyson", "All Series", "2005 onward", "Supporting", "Human", "Ben's father", False, True, False, "Carl Tennyson", None, "Ben's father; son of Max.", ["characters"], [], [], src_b10),
        ("ben_char_032", "Phil Billings", "OS / Omniverse / Reboot", "2005 Truth onward", "Supporting / Former Plumber", "Human / Terroranchula Hybrid", "Max's former Plumber partner; reboot mechanic", False, True, False, "Phil Billings", None, "Former Plumber and later tech specialist.", ["characters"], [], [], src_b10),
        ("ben_char_033", "Sir George", "Ultimate Alien", "2011 The Creature from Beyond onward", "Ally", "Immortal Human Knight", "Founder of the original Forever Knights", False, True, False, "Sir George", None, "Wielder of Ascalon who fought Dagon.", ["characters"], [], [], src_b10),
    ]
    for row in allies:
        chars.append(make_char(*row[:15], "Ben 10", *row[1:]) if False else make_char(
            row[0], row[1], "Ben 10", row[2], row[3], row[4], row[5], row[6],
            row[7], row[8], row[9], row[10], row[11], row[12], row[13], row[14], row[15], row[16]
        ))

    # Omnitrix Aliens (Original, AF, UA, Omniverse, Reboot) + Ultimate Forms + Antitrix
    # Tuple: (num, name, species, series, is_ultimate, base_name, abilities, suggested_agent, screen_assign)
    aliens = [
        # Original Series (22)
        (1, "Heatblast", "Pyronite", "Original Series", False, "Heatblast", "Pyrokinesis, thermal scanning, flame propulsion", "Thermal Anomaly & Hot-Risk Agent", "Agent execution"),
        (2, "Wildmutt", "Vulpimancer", "Original Series", False, "Wildmutt", "Enhanced sensory tracking without sight, agility", "Pattern & Anomaly Hunter Agent", "Agent execution"),
        (3, "Diamondhead", "Petrosapien", "Original Series", False, "Diamondhead", "Crystallokinesis, refractive shielding, structural resilience", "Policy Integrity & Schema Shield Agent", "Agent execution"),
        (4, "XLR8", "Kineceleran", "Original Series", False, "XLR8", "Superhuman velocity, accelerated batch execution", "High-Speed Batch Processing Agent", "Agent execution"),
        (5, "Grey Matter", "Galvan", "Original Series", False, "Grey Matter", "Genius intellect, micro-level precision diagnostics", "Precision Extraction & Schema Agent", "Agent execution"),
        (6, "Four Arms", "Tetramand", "Original Series", False, "Four Arms", "Multi-task heavy lifting, high-throughput force", "Heavy Workload Parallel Agent", "Agent execution"),
        (7, "Stinkfly", "Lepidopterran", "Original Series", False, "Stinkfly", "Aerial reconnaissance, adhesive containment", "Document Triage & Routing Agent", "Agent execution"),
        (8, "Ripjaws", "Piscciss Volann", "Original Series", False, "Ripjaws", "Deep-water navigation, steel-crushing bite", "Deep Archive Retrieval Agent", "Agent execution"),
        (9, "Upgrade", "Galvanic Mechamorph", "Original Series", False, "Upgrade", "Technology integration, system enhancement", "API & Workflow Integration Agent", "Agent execution"),
        (10, "Ghostfreak", "Ectonurite", "Original Series", False, "Ghostfreak", "Intangibility, invisibility, deep inspection", "Hidden Discrepancy Scanner Agent", "Agent execution"),
        (11, "Cannonbolt", "Arburian Pelarota", "Original Series", False, "Cannonbolt", "Armored rolling impact, defensive ricochet", "Validation Sweep & Stress Agent", "Agent execution"),
        (12, "Wildvine", "Florauna", "Original Series", False, "Wildvine", "Botanical regeneration, vine-network branching", "Branching Dependency Graph Agent", "Agent execution"),
        (13, "Spitter", "Spheroid", "Original Series", False, "Spitter", "Pressurized slime projection, containment", "Queue Flushing & Sanitization Agent", "Agent execution"),
        (14, "Buzzshock", "Naltisian", "Original Series", False, "Buzzshock", "Electrokinesis, power multiplication", "Event Bus & Signal Amplification Agent", "Agent execution"),
        (15, "Arctiguana", "Polar Manzardill", "Original Series", False, "Arctiguana", "Cryokinetic freeze breath, thermal stabilization", "Rate-Limit & Freeze Quarantine Agent", "Agent execution"),
        (16, "Upchuck", "Gourmand (Perk / Murk)", "Original Series", False, "Upchuck", "Matter ingestion and energy conversion", "Multi-Format Ingestion & Normalization Agent", "Agent execution"),
        (17, "Blitzwolfer", "Loboan", "Original Series", False, "Blitzwolfer", "Ultrasonic howl, heightened tracking", "OCR Audio/Signal Verification Agent", "Agent execution"),
        (18, "Snare-oh", "Thep Khufian", "Original Series", False, "Snare-oh", "Bandage wrapping, shape reconstruction", "Document Unwrapping & Archival Agent", "Agent execution"),
        (19, "Frankenstrike", "Transylian", "Original Series", False, "Frankenstrike", "Electromagnetism, high intellect, durability", "Cross-System Connector Agent", "Agent execution"),
        (20, "Ditto", "Splixson", "Original Series", False, "Ditto", "Self-duplication, parallel sensory link", "Parallel Map-Reduce Worker Agent", "Agent execution"),
        (21, "Eye Guy", "Opticoid", "Original Series", False, "Eye Guy", "360-degree vision, multi-spectrum beams", "360-Degree Visual OCR Inspection Agent", "Agent execution"),
        (22, "Way Big", "To'kustar", "Original Series", False, "Way Big", "Colossal scale, cosmic ray projection", "Enterprise Macro-Portfolio Aggregation Agent", "Agent execution"),
        # Alien Force (13)
        (23, "Swampfire", "Methanosian", "Alien Force", False, "Swampfire", "Pyrokinesis, chlorokinesis, regeneration", "Self-Healing Pipeline Recovery Agent", "Agent execution"),
        (24, "Echo Echo", "Sonorosian", "Alien Force", False, "Echo Echo", "Acoustic duplication, sonic wall amplification", "Multi-Channel Notification Broadcast Agent", "Agent execution"),
        (25, "Humungousaur", "Vaxasaurian", "Alien Force", False, "Humungousaur", "Size alteration, immense strength", "Scalable Bulk Ingestion Agent", "Agent execution"),
        (26, "Jetray", "Aerophibian", "Alien Force", False, "Jetray", "Hypersonic flight, neuroshock blasts", "Low-Latency Streaming Router Agent", "Agent execution"),
        (27, "Big Chill", "Necrofriggian", "Alien Force", False, "Big Chill", "Cryokinesis, intangibility, flight", "Cold-Storage & Immutability Audit Agent", "Agent execution"),
        (28, "Chromastone", "Crystalsapien", "Alien Force", False, "Chromastone", "Energy absorption and ultraviolet channeling", "Token & Load-Balancing Absorber Agent", "Agent execution"),
        (29, "Brainstorm", "Cerebrocrustacean", "Alien Force", False, "Brainstorm", "Hyper-calculation, electrokinesis, strategic modeling", "RAG Reasoning & Risk Scoring Agent", "Agent execution"),
        (30, "Spidermonkey", "Arachnichimp", "Alien Force", False, "Spidermonkey", "Agility, multi-limbed webbing, wall-crawling", "Cross-Document Evidence Linking Agent", "Agent execution"),
        (31, "Goop", "Polymorph", "Alien Force", False, "Goop", "Shapeshifting slime body, anti-gravity projector", "Unstructured Payload Adapter Agent", "Agent execution"),
        (32, "Alien X", "Celestialsapien", "Alien Force", False, "Alien X", "Omnipotence subject to consensus of Serena & Bellicus", "Human-in-the-Loop Consensus Governance Agent", "Agent execution"),
        (33, "Nanomech", "Human / Nanochip Hybrid", "Alien Force", False, "Nanomech", "Microscopic shrinking, bio-electric flight", "Micro-Field Token Inspection Agent", "Agent execution"),
        (34, "Lodestar", "Biosovortian", "Alien Force", False, "Lodestar", "Electromagnetism, metallic attraction", "Metadata Alignment & Deduplication Agent", "Agent execution"),
        (35, "Rath", "Appoplexian", "Alien Force", False, "Rath", "Unstoppable durability, combat instincts", "Aggressive Exception Escalation Agent", "Agent execution"),
        # Ultimate Alien (10)
        (36, "Water Hazard", "Orishan", "Ultimate Alien", False, "Water Hazard", "Hydrokinesis, armored exoskeleton", "Data Pipeline Cleansing Agent", "Agent execution"),
        (37, "AmpFibian", "Amperi", "Ultimate Alien", False, "AmpFibian", "Electrokinesis, mind/signal reading, phasing", "Telemetry Stream Listener Agent", "Agent execution"),
        (38, "Armodrillo", "Talpaedan", "Ultimate Alien", False, "Armodrillo", "Jackhammer excavation, seismic drilling", "Deep Legacy PDF Mining Agent", "Agent execution"),
        (39, "Terraspin", "Geochelone Aerio", "Ultimate Alien", False, "Terraspin", "Aerokinesis, mana immunity", "Prompt-Injection & Guardrail Shield Agent", "Agent execution"),
        (40, "NRG", "Prypiatosian-B", "Ultimate Alien", False, "NRG", "Radiation energy projection, containment suit", "Sandboxed High-Risk Compute Agent", "Agent execution"),
        (41, "Fasttrack", "Citrakayah", "Ultimate Alien", False, "Fasttrack", "Super speed, agility", "Rapid SLA Dispatch Agent", "Agent execution"),
        (42, "ChamAlien", "Merlinisapien", "Ultimate Alien", False, "ChamAlien", "Optical camouflage, stealth", "PII Redaction & Privacy Masking Agent", "Agent execution"),
        (43, "Eatle", "Oryctini", "Ultimate Alien", False, "Eatle", "Matter consumption converted to laser horn blast", "Log Compression & Digest Agent", "Agent execution"),
        (44, "Jury Rigg", "Planchaküle", "Ultimate Alien", False, "Jury Rigg", "Hyper-fast mechanical disassembly and rebuild", "Rapid Schema Repair & Transform Agent", "Agent execution"),
        (45, "Clockwork", "Chronosapien", "Ultimate Alien", False, "Clockwork", "Chronokinesis, timeline projection, reversal", "Temporal Audit Replay & SLA Timer Agent", "Agent execution"),
        # Omniverse (17)
        (46, "Shocksquatch", "Gimlinopithecus", "Omniverse", False, "Shocksquatch", "Electrokinesis, immense strength", "Distributed Worker Surge Agent", "Agent execution"),
        (47, "Feedback", "Conductoid", "Omniverse", False, "Feedback", "Energy absorption and redirection through antennae", "Feedback Loop & Model Calibration Agent", "Agent execution"),
        (48, "Bloxx", "Segmentasapien", "Omniverse", False, "Bloxx", "Modular brick shapeshifting and construction", "Modular Workflow Block Builder Agent", "Agent execution"),
        (49, "Gravattack", "Galilean", "Omniverse", False, "Gravattack", "Gravitational field manipulation", "Priority Queue Gravity Scheduler Agent", "Agent execution"),
        (50, "Crashhopper", "Orthopterran", "Omniverse", False, "Crashhopper", "Explosive kinetic leaping", "Queue Jump & Burst Triage Agent", "Agent execution"),
        (51, "Ball Weevil", "Insectoid (Unknown species)", "Omniverse", False, "Ball Weevil", "Plasma-matter rolling absorption", "Batch Bundle Compactor Agent", "Agent execution"),
        (52, "Walkatrout", "Ickthyperambuloid", "Omniverse", False, "Walkatrout", "Slippery agility, amphibious movement", "Lightweight Edge-Case Probe Agent", "Agent execution"),
        (53, "Pesky Dust", "Nemuina", "Omniverse", False, "Pesky Dust", "Sleep dust, dream inspection", "Idle-State Diagnostic & Summary Agent", "Agent execution"),
        (54, "Mole-Stache", "Unknown Rodent Species", "Omniverse", False, "Mole-Stache", "Prehensile mustache manipulation", "Fine-Grained Field Formatter Agent", "Agent execution"),
        (55, "The Worst", "Atrocian", "Omniverse", False, "The Worst", "Near-total indestructibility", "Fault-Tolerant Dead-Letter Resilience Agent", "Agent execution"),
        (56, "Kickin Hawk", "Unknown Avian Species", "Omniverse", False, "Kickin Hawk", "Precision martial strikes", "Rule-Engine Precision Validator Agent", "Agent execution"),
        (57, "Toepick", "Unknown Species", "Omniverse", False, "Toepick", "Containment helmet sealing fear-inducing face", "Critical Fraud & Anomaly Quarantine Agent", "Agent execution"),
        (58, "Astrodactyl", "Unknown Species", "Omniverse", False, "Astrodactyl", "Star-energy propulsion, energy whips", "Cross-Region Sync Courier Agent", "Agent execution"),
        (59, "Bullfrag", "Incursean", "Omniverse", False, "Bullfrag", "Agile combat, prehensile tongue", "External Broker Portal Connector Agent", "Agent execution"),
        (60, "Atomix", "Unknown Species", "Omniverse", False, "Atomix", "Nucleokinesis, immense atomic energy", "Heavy Multi-Document Synthesis Agent", "Agent execution"),
        (61, "Gutrot", "Unknown Species", "Omniverse", False, "Gutrot", "Internal chemical gas synthesis", "Environmental & Hazmat Risk Classifier Agent", "Agent execution"),
        (62, "Whampire", "Vladat", "Omniverse", False, "Whampire", "Corruptura control, sonic bursts, flight", "Legacy Dependency Auditor Agent", "Agent execution"),
        # 2016 Reboot (including Omni-enhanced & special unlocks)
        (63, "Overflow", "Cascan", "Ben 10 (2016 Reboot)", False, "Overflow", "High-pressure hydrokinesis, water jet propulsion", "Stream Cleaning & Ingestion Agent", "Agent execution"),
        (64, "Shock Rock", "Fulmini", "Ben 10 (2016 Reboot)", False, "Shock Rock", "Plasma energy constructs, Omni-Enhancement", "Agent Boost & Tool-Use Enhancer Agent", "Agent execution"),
        (65, "Slapback", "Ekoplekto", "Ben 10 (2016 Reboot)", False, "Slapback", "Kinetic-triggered cloning with increased density", "Auto-Scaling Worker Replica Agent", "Agent execution"),
        (66, "Gax", "Chimera Sui Generis", "Ben 10 (2016 Reboot)", False, "Gax", "Immense strength, optic laser beams, tentacles", "High-Capacity Batch Override Agent", "Agent execution"),
        (67, "Surge", "Xerge", "Ben 10 (2016 Reboot - Ben 10,010)", False, "Surge", "Hive-mind swarm linkage", "Swarm Coordination Agent", "Agent execution"),
        # Ultimate Forms (Separate Records! Never merged with base forms)
        (68, "Ultimate Swampfire", "Evolved Methanosian", "Ultimate Alien", True, "Swampfire", "Blue napalm firebombs, petrified bark armor", "Advanced Self-Healing Recovery Agent", "Agent execution"),
        (69, "Ultimate Echo Echo", "Evolved Sonorosian", "Ultimate Alien", True, "Echo Echo", "Autonomous sonic disks, flight, concentrated sonic doom", "Multi-Node Alert Escalation Agent", "Agent execution"),
        (70, "Ultimate Humungousaur", "Evolved Vaxasaurian", "Ultimate Alien", True, "Humungousaur", "Bio-gatling kinetic missiles, armored shell", "High-Volume Stress-Test Ingestion Agent", "Agent execution"),
        (71, "Ultimate Spidermonkey", "Evolved Arachnichimp", "Ultimate Alien", True, "Spidermonkey", "Gorilla-like strength, mandible webbing", "Complex Exposure Graph Weaver Agent", "Agent execution"),
        (72, "Ultimate Big Chill", "Evolved Necrofriggian", "Ultimate Alien", True, "Big Chill", "Plasma-ice flames that consume heat", "Zero-Tolerance Audit Freeze Agent", "Agent execution"),
        (73, "Ultimate Cannonbolt", "Evolved Arburian Pelarota", "Ultimate Alien", True, "Cannonbolt", "Metallic spiked armor plating", "Hardened Schema Validation Agent", "Agent execution"),
        (74, "Ultimate Wildmutt", "Evolved Vulpimancer", "Ultimate Alien", True, "Wildmutt", "Speech capability, heightened tracking, tail stinger", "Vocalized Exception Hunter Agent", "Agent execution"),
        (75, "Ultimate Way Big", "Evolved To'kustar", "Ultimate Alien", True, "Way Big", "Massive size, cosmic energy blades & discs", "Enterprise Portfolio Mega-Compute Agent", "Agent execution"),
        (76, "Ultimate Rath", "Evolved Appoplexian", "Omniverse (Albedo)", True, "Rath", "Feral armor, extended wrist claws", "Escalated Critical Exception Agent", "Agent execution"),
        (77, "Ultimate Gravattack", "Evolved Galilean", "Omniverse (Albedo)", True, "Gravattack", "Orbiting satellite rocks, gravity wells", "Heavy Orchestration Load Balancer Agent", "Agent execution"),
        (78, "Ultimate Arctiguana", "Evolved Polar Manzardill", "Omniverse (Albedo)", True, "Arctiguana", "Dual dorsal cryo-cannons, armored body", "Enterprise Rate-Limit Lockdown Agent", "Agent execution"),
        (79, "Ultimate Albedo (Galvan)", "Evolved Galvan", "Omniverse (Albedo)", True, "Grey Matter", "Expanded cranium, hyper-telekinesis, floating hover", "Deep Diagnostic Meta-Reasoner Agent", "Agent execution"),
        (80, "Ultimate Ben (Human Form)", "Evolved Human", "Ultimate Alien", True, "Ben Tennyson", "Accesses alien abilities without full physical shift", "Unified Multi-Capability Supervisor Agent", "Agent execution"),
    ]

    for num, name, species, series, is_ult, base_name, abilities, agent_rep, scr in aliens:
        cid = f"ben_alien_{num:03d}"
        cat = "Ultimate Alien Form" if is_ult else "Alien Transformation"
        ctype = "Ultimatrix / Evolved Alien" if is_ult else "Omnitrix Alien"
        alt = name if is_ult else None
        chars.append(
            make_char(
                cid,
                name,
                "Ben 10",
                series,
                f"{series} transformations",
                cat,
                ctype,
                f"Base form: {base_name}" if is_ult else "Omnitrix DNA sample wielded by Ben Tennyson",
                False,
                True,
                False,
                base_name,
                alt,
                f"{abilities}. Mapped to {agent_rep}.",
                ["ai-agents", "workflows", "analytics"],
                [scr, "Agent character gallery"],
                ["agent_activated"],
                src_b10,
                extra={
                    "species": species,
                    "base_or_ultimate": "Ultimate" if is_ult else "Base",
                    "official_abilities": abilities,
                    "suggested_agent_representation": agent_rep,
                },
            )
        )

    # Villains & Antagonists (Including Antitrix counterparts & major franchise villains)
    villains = [
        ("ben_vil_001", "Vilgax", "OS / AF / UA / OV / Reboot", "2005 And Then There Were 10 onward", "Major Antagonist", "Chimera Sui Generis Warlord", "Arch-nemesis of Ben Tennyson", "Vilgax", None, "Conquering warlord modeled in simulated adversarial red-team scenarios."),
        ("ben_vil_002", "Aggregor", "Ultimate Alien", "2010 Fame onward", "Major Antagonist", "Osmosian", "Absorbed five Andromeda aliens", "Aggregor", "Ultimate Aggregor", "Power-absorbing antagonist simulated in data-exfiltration security drills."),
        ("ben_vil_003", "Albedo", "Alien Force / Ultimate Alien / Omniverse", "2008 Good Copy, Bad Copy onward", "Major Antagonist", "Galvan (Trapped as Ben Clone)", "Former assistant to Azmuth", "Albedo", "Negative Ben / Ultimate Albedo", "Rogue Galvan scientist modeled in model-poisoning awareness scenarios."),
        ("ben_vil_004", "Zs'Skayr", "OS / Alien Force / Omniverse", "2006 Ghostfreaked Out onward", "Major Antagonist", "Ectonurite High Ecto-Lord", "Escaped Omnitrix Ghostfreak consciousness", "Ghostfreak", "Zs'Skayr", "Ectonurite lord represented in unauthorized-access detection simulations."),
        ("ben_vil_005", "Charmcaster", "OS / AF / UA / Omniverse / Reboot", "2006 A Change of Face onward", "Major Antagonist", "Ledgerdomain Sorceress", "Niece of Hex; rival to Gwen", "Charmcaster", None, "Mana sorceress featured in anomalous rule-override test scenarios."),
        ("ben_vil_006", "Hex", "OS / AF / UA / Omniverse / Reboot", "2006 Tough Luck onward", "Antagonist", "Ledgerdomain Sorcerer", "Uncle of Charmcaster", "Hex", None, "Master of mystical charms used in simulated compliance challenges."),
        ("ben_vil_007", "Dr. Animo", "All Series", "2005 Washington B.C. onward", "Recurring Antagonist", "Human Mad Scientist", "Genetic mutant creator", "Dr. Animo", "D'Void", "Mutant-creating scientist modeled in schema-corruption simulations."),
        ("ben_vil_008", "Kevin 11", "Original Series / Reboot", "2005 Kevin 11", "Antagonist Form", "Mutated Osmosian / Antitrix Wielder", "Mutated amalgam form of Kevin Levin", "Kevin Levin", "Kevin 11", "Early antagonistic form of Kevin Levin."),
        ("ben_vil_009", "Forever King (Driscoll / Enoch / Patrick)", "OS / AF / UA / Omniverse", "2005 Small Problem onward", "Antagonist Organization", "Forever Knights Leadership", "Xenophobic secret knight faction", "Forever Knight", None, "Secretive knight order represented in access-control simulations."),
        ("ben_vil_010", "Eon", "Race Against Time / UA / Omniverse", "2007 Race Against Time onward", "Major Antagonist", "Alternate Evil Ben Tennyson / Chronian", "Evil alternate timeline Ben", "Ben Tennyson", "Eon", "Time-manipulating alternate Ben featured in temporal audit drills."),
        ("ben_vil_011", "Malware", "Omniverse", "2012 The More Things Change onward", "Major Antagonist", "Corrupted Galvanic Mechamorph", "Obsessed with destroying Azmuth's tech", "Malware", None, "Corrupted Mechamorph modeled in cybersecurity awareness scenarios."),
        ("ben_vil_012", "Khyber", "Omniverse", "2012 The More Things Change onward", "Major Antagonist", "Huntsman", "Partner of Dr. Psychobos & Malware; Nemetrix owner", "Khyber", None, "Galactic hunter paired with the Nemetrix predator simulation."),
        ("ben_vil_013", "Dr. Psychobos", "Omniverse", "2012 Of Predators and Prey onward", "Major Antagonist", "Cerebrocrustacean", "Rival to Azmuth; creator of the Nemetrix", "Dr. Psychobos", None, "Arrogant Cerebrocrustacean scientist."),
        ("ben_vil_014", "Psyphon", "Alien Force / Ultimate Alien / Omniverse", "2009 Vengeance of Vilgax onward", "Antagonist", "Alien Herald", "Devoted lieutenant of Vilgax", "Psyphon", None, "Vilgax's loyal second-in-command."),
        ("ben_vil_015", "Dagon", "Ultimate Alien", "2011 A Knight to Remember onward", "Cosmic Antagonist", "Extradimensional Entity", "Worshipped by the Flame Keepers' Circle", "Dagon", None, "Extradimensional threat sealed by Ascalon."),
        ("ben_vil_016", "The Highbreed (Reinrassig III / Commanders)", "Alien Force / Omniverse", "2008 Ben 10 Returns onward", "Major Antagonist Faction", "Highbreed", "Purist alien empire later reformed by Ben", "Highbreed", None, "Season 1-2 Alien Force antagonistic empire."),
        ("ben_vil_017", "High Override", "Ben 10 (2016 Reboot)", "2018 Innervasion", "Major Antagonist", "Fulmini Ruler", "Leader of the Fulmini invasion", "High Override", None, "Fulmini leader from the 2016 reboot."),
        ("ben_vil_018", "Maltruant", "Omniverse", "2014 The Ballad of Mr. Baumann onward", "Major Antagonist", "Rogue Chronosapien", "Time-loop master villain of Omniverse", "Maltruant", None, "Rogue Chronosapien manipulating time."),
        ("ben_vil_019", "Servantis & The Rooters", "Omniverse", "2014 Weapon XI", "Antagonist Faction", "Cerebrocrustacean-Human Hybrid & Rogue Plumbers", "Leader of black-ops Plumber faction", "Servantis", None, "Clandestine Plumber splinter faction."),
        ("ben_vil_020", "Emperor Milleous & Princess Attea", "Alien Force / Ultimate Alien / Omniverse", "2008 X = Ben + 2 onward", "Antagonist Royalty", "Incursean", "Rulers of the Incursean Empire", "Attea", None, "Expansionist Incursean empire leaders."),
        ("ben_vil_021", "Kraab", "OS / Alien Force / Omniverse", "2006 Hunted onward", "Antagonist", "Piscciss Premann Bounty Hunter", "Cyborg crab bounty hunter", "Kraab", None, "Mercenary bounty hunter hired by Vilgax."),
        ("ben_vil_022", "SixSix / SevenSeven / EightEight", "OS / AF / UA / Omniverse", "2006 Hunted onward", "Antagonists", "Sotoraggian Bounty Hunters", "Sibling armored mercenaries", "SixSix", None, "Armored mercenary sibling trio."),
        ("ben_vil_023", "Rojo", "OS / Ultimate Alien / Omniverse", "2005 The Alliance onward", "Antagonist", "Human Cyborg Criminal", "Gang leader fused with Vilgax drone tech", "Rojo", None, "Cybernetic criminal gang leader."),
        ("ben_vil_024", "Vulkanus", "OS / Alien Force / Ultimate Alien / Omniverse", "2006 Galactic Enforcers onward", "Antagonist", "Detrovite", "Tiny alien inside giant power armor", "Vulkanus", None, "Weapons dealer and Detrovite criminal."),
        ("ben_vil_025", "Darkstar (Michael Morningstar)", "Alien Force / Ultimate Alien / Omniverse", "2008 All That Glitters onward", "Antagonist", "Energy-Draining Mutant", "Vampiric energy thief", "Darkstar", None, "Former ally turned energy-draining villain."),
        ("ben_vil_026", "Zombozo", "OS / Ultimate Alien / Omniverse / Reboot", "2005 Last Laugh onward", "Antagonist", "Mutant Clown", "Fear-feeding circus villain", "Zombozo", None, "Circus Freaks leader."),
        ("ben_vil_027", "Clancy", "OS / Omniverse", "2005 Side Effects onward", "Antagonist", "Human / Insectoid Mutant", "Controls insects", "Clancy", None, "Insect-controlling villain."),
        ("ben_vil_028", "Elena Validus", "Alien Force: Alien Swarm / Ultimate Alien", "2009 Alien Swarm", "Antagonist / Ally", "Human / Nanochip Queen", "Childhood friend overtaken by Nanochips", "Elena Validus", "Nanochip Queen", "Nanochip hive controller."),
        ("ben_vil_029", "Captain Nemesis", "Ultimate Alien / Omniverse", "2010 Hero Time onward", "Antagonist", "Human Armored Vigilante", "Jealous rival hero turned villain", "Captain Nemesis", "Overlord", "Corrupt armored celebrity hero."),
        ("ben_vil_030", "Ma Vreedle & Vreedle Brothers", "Alien Force / Ultimate Alien / Omniverse", "2009 Vreedle, Vreedle onward", "Antagonists", "Cloning Space Outlaws", "Octagon, Rhomboid, and Ma Vreedle", "Vreedles", None, "Chaotic outlaw family."),
        ("ben_vil_031", "Looma Red Wind", "Omniverse", "2012 Many Happy Returns onward", "Rival / Antagonist", "Tetramand Princess", "Daughter of Warlord Gar Red Wind", "Looma Red Wind", None, "Tetramand warrior princess."),
        ("ben_vil_032", "Steam Smythe", "Ben 10 (2016 Reboot)", "2017 Clocktopus onward", "Antagonist", "Steampunk Inventor", "Victorian-themed villain in the 2016 reboot", "Steam Smythe", None, "Clockwork-obsessed reboot villain."),
        ("ben_vil_033", "Lord Decibel", "Ben 10 (2016 Reboot)", "2017 Don't Let the Bass Drop onward", "Antagonist", "Sound-Powered Villain", "Acoustic DJ villain in the 2016 reboot", "Lord Decibel", None, "Soundwave-weaponizing reboot antagonist."),
        ("ben_vil_034", "LaGrange", "Ben 10 (2016 Reboot)", "2017 Need for Speed onward", "Antagonist", "High-Speed Driver", "Speed-obsessed thief in the 2016 reboot", "LaGrange", None, "Street-racing villain."),
        ("ben_vil_035", "Antitrix Kevin (Hot Shot / Bashmouth / Crystalfist / Rush / Bootleg / Dark Matter / Quad Smack / Skunkmoth / Wreckingbolt / Thornblade / Undertow)", "Ben 10 (2016 Reboot)", "2019 Omni-Tricked onward", "Antagonist Transformations", "Antitrix Mutant Aliens", "Kevin's counterfeit Antitrix alien forms", "Kevin Levin", "Antitrix Roster", "Kevin's hybrid Antitrix alien roster in the 2016 reboot."),
    ]
    for cid, name, series, app, cat, ctype, rel, base, alt, desc in villains:
        chars.append(
            make_char(
                cid, name, "Ben 10", series, app, cat, ctype, rel,
                False, True, True, base, alt,
                f"{desc} Appears only in simulated security awareness & exception drills (never as real operational threats).",
                ["ai-agents", "characters"], ["Agent character gallery"], [], src_b10,
            )
        )
    return chars


def build_jackie_chan_adventures() -> list[dict[str, Any]]:
    src = ["Wikipedia: List of Jackie Chan Adventures characters", "Jackie Chan Adventures Wiki (Fandom)"]
    rows = [
        # Main Protagonists
        ("jca_001", "Jackie Chan", "Jackie Chan Adventures (Seasons 1-5)", "2000 The Dark Hand onward", "Main Protagonist", "Archaeologist / Martial Artist", "Nephew of Uncle; uncle of Jade; ally of Section 13", True, True, False, "Jackie Chan", None, "Reluctant archaeologist and agile martial artist leading InsureIQ Quality Control and investigation workflows.", ["quality-control", "audit"], ["Quality control", "Investigation"], ["qc_exception_detected"], src),
        ("jca_002", "Jade Chan", "Jackie Chan Adventures (Seasons 1-5)", "2000 The Dark Hand onward", "Main Protagonist", "Young Adventurer / Future Section 13 Head", "Niece of Jackie; honorary J-Team leader", True, True, False, "Jade Chan", "Future Jade / Shadowkhan Queen", "Sharp-eyed, fearless investigator spotting exceptions and document discrepancies.", ["exceptions", "quality-control"], ["Exception management", "Investigation"], [], src),
        ("jca_003", "Uncle", "Jackie Chan Adventures (Seasons 1-5)", "2000 The Dark Hand onward", "Main Protagonist", "Chi Wizard / Antique Shop Owner", "Uncle of Jackie; mentor of Tohru", True, True, False, "Uncle", None, "Master Chi Wizard explaining evidence verification, compliance rules, and audit trails ('One more thing!').", ["quality-control", "audit"], ["Evidence verification", "Compliance review", "Compliance learning", "Audit trail"], ["evidence_verified"], src),
        ("jca_004", "Tohru", "Jackie Chan Adventures (Seasons 1-5)", "2000 The Dark Hand onward", "Main Protagonist / Reformed Enforcer", "Chi Apprentice / Former Enforcer", "Son of Tohru's mother; apprentice to Uncle", True, True, False, "Tohru", None, "Former Dark Hand heavyweight turned gentle Chi apprentice providing human review assistance.", ["quality-control"], ["Human review assistance"], [], src),
        # Allies & Supporting Characters
        ("jca_005", "Captain Black (Augustus Black)", "Seasons 1-5", "2000 onward", "Major Ally", "Head of Section 13", "Longtime friend of Jackie", False, True, False, "Captain Black", None, "Director of Section 13 overseeing formal audit investigations and regulatory escalation.", ["audit"], ["Audit investigation"], [], src),
        ("jca_006", "El Toro Fuerte", "Seasons 1-5", "2000 The Mask of El Toro Fuerte onward", "J-Team Ally", "Champion Luchador", "Hero/mentor to Paco; J-Team member", False, True, False, "El Toro Fuerte", None, "Honorable luchador powering achievement challenges and quality milestones.", ["gamification", "quality-control"], ["Achievement challenges"], [], src),
        ("jca_007", "Paco", "Seasons 1-5", "2000 onward", "J-Team Ally", "Young Fan / Apprentice", "Sidekick of El Toro Fuerte; J-Team member", False, True, False, "Paco", None, "Enthusiastic young sidekick to El Toro Fuerte.", ["characters"], [], [], src),
        ("jca_008", "Viper", "Seasons 1-5", "2001 The Viper Strikes onward", "J-Team Ally", "Reformed Master Thief", "J-Team member", False, True, False, "Viper", None, "Agile reformed thief assisting with hidden document discovery.", ["documents", "quality-control"], ["Document discovery"], [], src),
        ("jca_009", "Tohru's Mother", "Seasons 2-5", "2001 onward", "Supporting Character", "Japanese Matriarch", "Mother of Tohru; friendly rival to Uncle", False, True, False, "Tohru's Mother", None, "Protective, outspoken mother of Tohru who frequently spars verbally with Uncle.", ["characters"], [], [], src),
        ("jca_010", "Super Moose", "Season 2 & 3", "2002 Super Moose onward", "Supporting / Mascot", "Animated Superhero Toy", "Jade's favorite moose plush brought to life", False, False, False, "Super Moose", None, "Heroic moose figure powered briefly by talisman/chi magic.", ["characters"], [], [], src),
        ("jca_011", "Chi Master Fong", "Season 2", "2001 Chi of the Vampire onward", "Supporting / Historical", "Ancient Chi Wizard", "Historical master referenced in chi lore", False, False, False, "Chi Master Fong", None, "Legendary Chi master in franchise lore.", ["characters"], [], [], src),
        ("jca_012", "Lo Pei", "Season 1", "2000 The Legend Continues", "Supporting / Historical", "Ancient Chinese Warrior", "Turned Shendu to stone and scattered the 12 Talismans", False, False, False, "Lo Pei", None, "Ancient warrior who originally sealed Shendu's powers into the 12 Talismans.", ["characters"], [], [], src),
        ("jca_013", "Drew", "Season 2-5", "2001 onward", "Supporting Character", "Jade's Schoolmate", "Classmate of Jade", False, True, False, "Drew", None, "Jade's school peer who doubts/discovers magical exploits.", ["characters"], [], [], src),
        ("jca_014", "Miss Hardman", "Season 2", "2001 onward", "Supporting Character", "Schoolteacher", "Jade's strict elementary school teacher", False, True, False, "Miss Hardman", None, "Jade's schoolteacher in San Francisco.", ["characters"], [], [], src),
        ("jca_015", "Farmer MacDonald", "Season 1", "2000 Bullies / Sheep Talisman episode", "Supporting Character", "Farmer", "Rural farmer encountered during talisman search", False, False, False, "Farmer MacDonald", None, "Scottish/rural farmer appearing in early talisman adventures.", ["characters"], [], [], src),
        ("jca_016", "Vanessa Barone", "Season 4-5", "2003 onward", "Supporting Character", "Reporter", "TV journalist covering strange events", False, True, False, "Vanessa Barone", None, "Investigative reporter across San Francisco events.", ["characters"], [], [], src),
        ("jca_017", "Peter Bailey", "Season 2", "2001 onward", "Supporting Character", "Archaeologist / Museum Curator", "Colleague in museum/artifact episodes", False, False, False, "Peter Bailey", None, "Academic/museum colleague of Jackie.", ["characters"], [], [], src),
        ("jca_018", "Angus McCutcheon", "Season 2", "2001 Loch Ness episode", "Supporting Character", "Scottish Caretaker", "Friend encountered in Scotland", False, False, False, "Angus McCutcheon", None, "Scottish character tied to supernatural sightings.", ["characters"], [], [], src),
        ("jca_019", "Haggis", "Season 2", "2001", "Supporting Character", "Scottish Character", "Companion in Scottish adventure", False, False, False, "Haggis", None, "Scottish supporting character.", ["characters"], [], [], src),
        ("jca_020", "Bartholomew Chang", "Season 2", "2001", "Antagonist / Crime Boss", "Head of the Chang Gang", "Rival crime syndicate leader", False, True, True, "Bartholomew Chang", None, "Sophisticated rival syndicate boss.", ["characters"], [], [], src),
        ("jca_021", "Yip", "Season 2", "2001", "Supporting / Minor Antagonist", "Syndicate Operative", "Associate of Bartholomew Chang", False, False, True, "Yip", None, "Criminal operative in the Chang Gang arc.", ["characters"], [], [], src),
        ("jca_022", "The Chang Gang", "Season 2", "2001", "Antagonist Group", "Crime Syndicate", "Bartholomew Chang's operatives", False, True, True, "The Chang Gang", None, "Rival criminal organization in San Francisco.", ["characters"], [], [], src),
        ("jca_023", "Larry", "Season 1-3", "2001 onward", "Supporting Character", "Section 13 Agent", "Operative under Captain Black", False, True, False, "Larry", None, "Section 13 field agent.", ["characters"], [], [], src),
        ("jca_024", "Agent Tag", "Season 1-5", "2001 onward", "Supporting Character", "Section 13 Agent", "Operative under Captain Black", False, True, False, "Agent Tag", None, "Section 13 field agent.", ["characters"], [], [], src),
        # Major Antagonists & Dark Hand
        ("jca_025", "Shendu", "Seasons 1, 2, 3, 5", "2000 The Dark Hand onward", "Major Antagonist", "Fire Demon Sorcerer", "Father of Drago; brother of the 7 Demon Sorcerers", False, True, True, "Shendu", "Statue Form / Dragon Form", "Fire Demon Sorcerer whose essence powered the 12 Zodiac Talismans.", ["characters"], [], [], src),
        ("jca_026", "Valmont", "Seasons 1-4", "2000 The Dark Hand onward", "Major Antagonist", "Leader of the Dark Hand", "Boss of Finn, Ratso, Chow; reluctant host of Shendu", False, True, True, "Valmont", None, "Greedy leader of the Dark Hand crime syndicate.", ["characters"], [], [], src),
        ("jca_027", "Finn", "Seasons 1-5", "2000 onward", "Antagonist", "Dark Hand Enforcer", "70s-loving enforcer with Ratso & Chow", False, True, True, "Finn", None, "Talkative 1970s-obsessed Dark Hand enforcer.", ["characters"], [], [], src),
        ("jca_028", "Ratso", "Seasons 1-5", "2000 onward", "Antagonist", "Dark Hand Enforcer", "Burly enforcer with secret physics interest", False, True, True, "Ratso", None, "Kindhearted muscle of the Enforcers trio.", ["characters"], [], [], src),
        ("jca_029", "Chow", "Seasons 1-5", "2000 onward", "Antagonist", "Dark Hand Enforcer", "Sunglasses-wearing enforcer", False, True, True, "Chow", None, "Short, sharp-dressed Dark Hand enforcer.", ["characters"], [], [], src),
        ("jca_030", "Hak Foo", "Seasons 1-5", "2001 The Jade Monkey onward", "Antagonist", "Master Martial Artist", "Dark Hand / Daolon Wong enforcer speaking in idioms", False, True, True, "Hak Foo", None, "Towering martial artist famous for dramatic attack names.", ["characters"], [], [], src),
        ("jca_031", "Daolon Wong", "Seasons 2-4", "2002 The Chi Vampire onward", "Major Antagonist", "Dark Chi Wizard", "Summoner of the Dark Chi Warriors", False, True, True, "Daolon Wong", None, "Sinister Dark Chi wizard seeking the noble animal powers.", ["characters"], [], [], src),
        ("jca_032", "Tarakudo", "Season 4", "2003 The Masks of the Shadowkhan onward", "Major Antagonist", "King of the Shadowkhan / Oni Lord", "Master of the 9 Oni Generals", False, True, True, "Tarakudo", None, "Floating spectral King of the Shadowkhan in Season 4.", ["characters"], [], [], src),
        ("jca_033", "Drago", "Season 5", "2004 Black Magic onward", "Major Antagonist", "Half-Dragon Demon Sorcerer", "Future son of Shendu; leader of Ice Crew", False, True, True, "Drago", None, "Rebellious son of Shendu hunting the 8 Demon Chi.", ["characters"], [], [], src),
        # Remaining 7 Demon Sorcerers
        ("jca_034", "Po Kong", "Seasons 2 & 5", "2001 The Mountain Demon", "Demon Sorcerer", "Mountain Demon", "Sister of Shendu", False, True, True, "Po Kong", None, "Enormous Mountain Demon Sorcerer.", ["characters"], [], [], src),
        ("jca_035", "Xiao Fung", "Seasons 2 & 5", "2001 The Wind Demon", "Demon Sorcerer", "Wind Demon", "Brother of Shendu", False, True, True, "Xiao Fung", None, "Toad-like Wind Demon Sorcerer.", ["characters"], [], [], src),
        ("jca_036", "Tchang Zu", "Seasons 2 & 5", "2001 The Thunder Demon", "Demon Sorcerer", "Thunder Demon", "Brother of Shendu", False, True, True, "Tchang Zu", None, "Lightning-wielding Thunder Demon Sorcerer.", ["characters"], [], [], src),
        ("jca_037", "Tso Lan", "Seasons 2 & 5", "2001 The Moon Demon", "Demon Sorcerer", "Moon Demon", "Brother of Shendu", False, True, True, "Tso Lan", None, "Gravity-manipulating Moon Demon Sorcerer.", ["characters"], [], [], src),
        ("jca_038", "Dai Gui", "Seasons 2 & 5", "2001 The Earth Demon", "Demon Sorcerer", "Earth Demon", "Brother of Shendu", False, True, True, "Dai Gui", None, "Minotaur-like Earth Demon Sorcerer.", ["characters"], [], [], src),
        ("jca_039", "Hsi Wu", "Seasons 2 & 5", "2001 The Sky Demon", "Demon Sorcerer", "Sky Demon", "Brother of Shendu", False, True, True, "Hsi Wu", None, "Gargoyle-winged Sky Demon Sorcerer.", ["characters"], [], [], src),
        ("jca_040", "Bai Tza", "Seasons 2 & 5", "2001 The Water Demon", "Demon Sorcerer", "Water Demon", "Sister of Shendu", False, True, True, "Bai Tza", None, "Serpentine Water Demon Sorcerer.", ["characters"], [], [], src),
        # Eight Immortals (including Cao Guojiu & Han Xiangzi explicitly requested)
        ("jca_041", "Lü Dongbin", "Season 2 & Lore", "Eight Immortals", "Mythic Immortal", "Immortal (Sword)", "One of the Eight Immortals who sealed the Demon Sorcerers", False, False, False, "Lü Dongbin", None, "Immortal associated with the Wind Demon's sealing.", ["characters"], [], [], src),
        ("jca_042", "Han Xiangzi", "Season 2 & Lore", "Eight Immortals", "Mythic Immortal", "Immortal (Flute)", "One of the Eight Immortals", False, False, False, "Han Xiangzi", None, "Immortal flutist who sealed Hsi Wu.", ["characters"], [], [], src),
        ("jca_043", "Cao Guojiu", "Season 2 & Lore", "Eight Immortals", "Mythic Immortal", "Immortal (Castanets)", "One of the Eight Immortals", False, False, False, "Cao Guojiu", None, "Immortal royal uncle who sealed Bai Tza.", ["characters"], [], [], src),
        ("jca_044", "Lan Caihe", "Season 2 & Lore", "Eight Immortals", "Mythic Immortal", "Immortal (Flower Basket)", "One of the Eight Immortals", False, False, False, "Lan Caihe", None, "Immortal who sealed Dai Gui.", ["characters"], [], [], src),
        ("jca_045", "He Xiangu", "Season 2 & Lore", "Eight Immortals", "Mythic Immortal", "Immortal (Lotus)", "One of the Eight Immortals", False, False, False, "He Xiangu", None, "Immortal maiden who sealed Tso Lan.", ["characters"], [], [], src),
        ("jca_046", "Li Tieguai", "Season 2 & Lore", "Eight Immortals", "Mythic Immortal", "Immortal (Gourd)", "One of the Eight Immortals", False, False, False, "Li Tieguai", None, "Immortal who sealed Shendu.", ["characters"], [], [], src),
        ("jca_047", "Zhongli Quan", "Season 2 & Lore", "Eight Immortals", "Mythic Immortal", "Immortal (Fan)", "One of the Eight Immortals", False, False, False, "Zhongli Quan", None, "Immortal who sealed Tchang Zu.", ["characters"], [], [], src),
        ("jca_048", "Zhang Guolao", "Season 2 & Lore", "Eight Immortals", "Mythic Immortal", "Immortal (Drum)", "One of the Eight Immortals", False, False, False, "Zhang Guolao", None, "Immortal who sealed Po Kong.", ["characters"], [], [], src),
        # Nine Oni Generals / Shadowkhan Leaders
        ("jca_049", "Ikazuki", "Season 4", "2003 Samurai Khan Mask", "Oni General / Shadowkhan Leader", "Oni General (Samuraikhan)", "Second-in-command to Tarakudo", False, True, True, "Ikazuki", None, "Only Oni General explicitly named on-screen; commands the Samuraikhan.", ["characters"], [], [], src),
        ("jca_050", "Rairakku (Ninjakhan General)", "Season 4", "2003", "Oni General / Shadowkhan Leader", "Oni General (Ninjakhan)", "Servant of Tarakudo (wiki-designated name)", False, False, True, "Rairakku", None, "Leader of the Ninjakhan tribe.", ["characters"], [], [], src),
        ("jca_051", "Murasaki (Razorkhan General)", "Season 4", "2003", "Oni General / Shadowkhan Leader", "Oni General (Razorkhan)", "Servant of Tarakudo", False, False, True, "Murasaki", None, "Leader of the Razorkhan tribe.", ["characters"], [], [], src),
        ("jca_052", "Kiiro (Batkhan General)", "Season 4", "2003", "Oni General / Shadowkhan Leader", "Oni General (Batkhan)", "Servant of Tarakudo", False, False, True, "Kiiro", None, "Leader of the winged Batkhan tribe.", ["characters"], [], [], src),
        ("jca_053", "Midori (Sumokhan General)", "Season 4", "2003", "Oni General / Shadowkhan Leader", "Oni General (Sumokhan)", "Servant of Tarakudo", False, False, True, "Midori", None, "Leader of the giant Sumokhan tribe.", ["characters"], [], [], src),
        ("jca_054", "Orenji (Squidkhan General)", "Season 4", "2003", "Oni General / Shadowkhan Leader", "Oni General (Squidkhan)", "Servant of Tarakudo", False, False, True, "Orenji", None, "Leader of the Squidkhan tribe.", ["characters"], [], [], src),
        ("jca_055", "Kuro (Minikhan General)", "Season 4", "2003", "Oni General / Shadowkhan Leader", "Oni General (Minikhan)", "Servant of Tarakudo", False, False, True, "Kuro", None, "Leader of the swarming Minikhan tribe.", ["characters"], [], [], src),
        ("jca_056", "Mosugurīn (Crabkhan General)", "Season 4", "2003", "Oni General / Shadowkhan Leader", "Oni General (Crabkhan)", "Servant of Tarakudo", False, False, True, "Mosugurīn", None, "Leader of the Crabkhan tribe.", ["characters"], [], [], src),
        ("jca_057", "Aka (Mantiskhan General)", "Season 4", "2003", "Oni General / Shadowkhan Leader", "Oni General (Mantiskhan)", "Servant of Tarakudo", False, False, True, "Aka", None, "Leader of the Mantiskhan tribe.", ["characters"], [], [], src),
        # Special Supernatural, Mythic, & Minor Villains
        ("jca_058", "Quetzalcoatl", "Season 2", "2001", "Mythic / Supernatural", "Aztec Plumed Serpent Deity", "Encountered in Mayan/Aztec episode", False, False, False, "Quetzalcoatl", None, "Mythical serpent entity appearing in Season 2.", ["characters"], [], [], src),
        ("jca_059", "Simon Magus", "Season 2", "2001", "Antagonist / Dark Wizard", "Ancient Sorcerer", "Seeker of magical relics", False, False, True, "Simon Magus", None, "Ancient sorcerer antagonist.", ["characters"], [], [], src),
        ("jca_060", "Monkey King", "Seasons 2 & 4", "2001 The Amazing T-Troop / Monkey King", "Supernatural Trickster", "Mythical Trickster Deity", "Mischievous shapeshifting trickster", False, True, True, "Monkey King", None, "Mischievous Monkey King turning Jade and others into monkeys.", ["characters"], [], [], src),
        ("jca_061", "Kiang-Shi", "Season 2", "2001 Chi of the Vampire", "Supernatural Antagonist", "Chinese Hopping Vampire", "Drains chi from living hosts", False, False, True, "Kiang-Shi", None, "Chi-draining supernatural vampire.", ["characters"], [], [], src),
        ("jca_062", "Spring-heeled Jack", "Season 2", "2001", "Supernatural Antagonist", "Victorian Phantom", "Supernatural jumping entity in London", False, False, True, "Spring-heeled Jack", None, "Urban-legend entity fought in London.", ["characters"], [], [], src),
        ("jca_063", "Gnome Kop", "Season 2", "2001", "Supernatural Character", "Stone Gnome", "Tiny enchanted stone gnome", False, False, False, "Gnome Kop", None, "Miniature magical creature.", ["characters"], [], [], src),
        ("jca_064", "Origami", "Season 2", "2001 Origami", "Antagonist", "Paper-Folding Thief", "Art thief who folds himself like origami", False, False, True, "Origami", None, "Contortionist art thief.", ["characters"], [], [], src),
        ("jca_065", "Mirror Spirits", "Season 2", "2001", "Supernatural Antagonists", "Mirror Entities", "Trap reflections inside mirrors", False, False, True, "Mirror Spirits", None, "Supernatural beings trapped in enchanted mirrors.", ["characters"], [], [], src),
        ("jca_066", "Ice Crew (Strikemaster Ice, MC Cobra, DJ Fist)", "Season 5", "2004", "Antagonist Trio", "Drago's Henchmen", "Recruited by Drago", False, True, True, "Strikemaster Ice", None, "Hip-hop trio turned dark-chi henchmen for Drago.", ["characters"], [], [], src),
        ("jca_067", "Chameleon", "Season 5", "2004", "Antagonist", "Shapeshifting Thief", "Mimics anyone she photographs", False, False, True, "Chameleon", None, "Master of disguise thief.", ["characters"], [], [], src),
        ("jca_068", "Dark Chi Warriors (Gan, Chow-Mei, etc.)", "Season 3", "2002", "Antagonists", "Summoned Dark Chi Servitors", "Summoned by Daolon Wong", False, True, True, "Dark Chi Warriors", None, "Magical warriors conjured by Daolon Wong.", ["characters"], [], [], src),
    ]
    return [
        make_char(r[0], r[1], "Jackie Chan Adventures", r[2], r[3], r[4], r[5], r[6], r[7], r[8], r[9], r[10], r[11], r[12], r[13], r[14], r[15], r[16])
        for r in rows
    ]


def build_remaining_six_franchises() -> list[dict[str, Any]]:
    chars: list[dict[str, Any]] = []

    # D: Marvel
    marvel_src = ["Marvel Comics & Marvel Studios Official Character Guides"]
    marvel = [
        ("mrv_001", "Iron Man (Tony Stark)", "Marvel", "Avengers / Iron Man", "Tales of Suspense #39 / MCU", "Main Hero", "Armored Genius Technologist", "Avengers member", True, True, False, "Iron Man", None, "Data-driven analytics and underwriting intelligence advisor (assists human underwriters; never auto-binds).", ["underwriting", "analytics"], ["Underwriting workspace"], ["risk_analysis_started"], marvel_src),
        ("mrv_002", "Doctor Strange (Stephen Strange)", "Marvel", "Doctor Strange / Avengers", "Strange Tales #110 / MCU", "Main Hero", "Sorcerer Supreme", "Mystic Arts protector", True, True, False, "Doctor Strange", None, "Explores multi-dimensional risk permutations and edge-case scenarios.", ["underwriting"], ["Risk assessment"], [], marvel_src),
        ("mrv_003", "Black Panther (T'Challa)", "Marvel", "Black Panther / Avengers", "Fantastic Four #52 / MCU", "Main Hero", "King of Wakanda", "Strategic Wakandan leader", True, True, False, "Black Panther", None, "Strategic risk intelligence and emerging industry hazard synthesis.", ["underwriting"], ["Risk intelligence"], [], marvel_src),
        ("mrv_004", "Captain America (Steve Rogers)", "Marvel", "Captain America / Avengers", "Captain America Comics #1 / MCU", "Main Hero", "Super Soldier / Leader", "Leader of the Avengers", True, True, False, "Captain America", None, "Represents disciplined, responsible human governance and final approval review.", ["approvals", "underwriting"], ["Submission review"], [], marvel_src),
        ("mrv_005", "Spider-Man (Peter Parker)", "Marvel", "Spider-Man / Avengers", "Amazing Fantasy #15 / MCU", "Main Hero", "Acrobatic Scientist Hero", "Mentored by Tony Stark", True, True, False, "Spider-Man", None, "Connects subtle evidence threads across loss runs, inspections, and schedules.", ["underwriting"], ["Evidence exploration"], [], marvel_src),
        ("mrv_006", "Hulk (Bruce Banner)", "Marvel", "Hulk / Avengers", "The Incredible Hulk #1 / MCU", "Main Hero", "Gamma Scientist / Titan", "Founding Avenger", True, True, False, "Hulk", None, "Stress-tests catastrophic exposure and heavy TIV accumulation scenarios.", ["underwriting"], ["Complex risk analysis"], [], marvel_src),
        ("mrv_007", "Thor", "Marvel", "Thor / Avengers", "Journey into Mystery #83 / MCU", "Main Hero", "God of Thunder", "Asgardian Avenger", True, True, False, "Thor", None, "Delivers high-level executive underwriting insights and portfolio briefings.", ["underwriting", "analytics"], ["Executive insights"], [], marvel_src),
    ]

    # E: Mickey Mouse and Friends
    mickey_src = ["Disney Mickey Mouse & Friends Official Character Archive"]
    mickey = [
        ("mmf_001", "Mickey Mouse", "Mickey Mouse and Friends", "Sensational Six", "1928 Steamboat Willie onward", "Main Hero", "Anthropomorphic Mouse", "Partner of Minnie; owner of Pluto", True, True, False, "Mickey Mouse", None, "Primary InsureIQ host welcoming users on login, dashboard, insured info, and administration.", ["auth", "dashboard", "administration"], ["Login", "Welcome", "Dashboard", "Insured information", "Administration"], ["user_logged_in"], mickey_src),
        ("mmf_002", "Minnie Mouse", "Mickey Mouse and Friends", "Sensational Six", "1928 Steamboat Willie onward", "Main Hero", "Anthropomorphic Mouse", "Partner of Mickey", True, True, False, "Minnie Mouse", None, "Guides user onboarding, profile preferences, and accessibility settings.", ["dashboard", "profile"], ["Welcome", "User profile"], [], mickey_src),
        ("mmf_003", "Donald Duck", "Mickey Mouse and Friends", "Sensational Six", "1934 The Wise Little Hen onward", "Main Hero", "Anthropomorphic Duck", "Friend of Mickey; uncle of Huey, Dewey, Louie", True, True, False, "Donald Duck", None, "Delivers energetic real-time notifications and communication alerts.", ["communications"], ["Notifications"], [], mickey_src),
        ("mmf_004", "Goofy", "Mickey Mouse and Friends", "Sensational Six", "1932 Mickey's Revue onward", "Main Hero", "Anthropomorphic Dog", "Best friend of Mickey", True, True, False, "Goofy", None, "Provides friendly help-centre navigation and broker registration tips.", ["help", "submissions"], ["Broker information", "Help centre"], [], mickey_src),
        ("mmf_005", "Pluto", "Mickey Mouse and Friends", "Sensational Six", "1930 The Chain Gang onward", "Main Companion", "Bloodhound Dog", "Mickey's loyal pet dog", True, True, False, "Pluto", None, "Supports subtle loading spinners and background sync feedback.", ["dashboard"], ["Loading", "Session success"], [], mickey_src),
    ]

    # F: Pink Panther
    pp_src = ["MGM / DePatie-Freleng Pink Panther Official Archive"]
    pink = [
        ("pp_001", "Pink Panther", "Pink Panther", "The Pink Panther Show & Films", "1964 The Pink Phink onward", "Main Protagonist", "Suave Anthropomorphic Panther", "Rival/foil to The Inspector", True, True, False, "Pink Panther", None, "Suave, minimalist enterprise analytics companion guiding KPI dashboards, management reports, and trend analysis.", ["analytics"], ["Analytics dashboard", "KPI dashboard", "Management reports", "Trend analysis"], [], pp_src),
        ("pp_002", "The Inspector (Inspector Clouseau)", "Pink Panther", "DePatie-Freleng / Films", "1965 The Great De Gaulle Stone Operation onward", "Main Character", "French Detective", "Assisted by Deux-Deux", True, True, False, "The Inspector", None, "Methodical detective assisting with deep report drill-downs and variance checks.", ["analytics"], ["Reporting assistance"], [], pp_src),
        ("pp_003", "The Little Man", "Pink Panther", "DePatie-Freleng Classic Shorts", "1964 The Pink Phink onward", "Supporting Character", "Mustachioed Foil", "Frequent foil to the Pink Panther", False, True, False, "The Little Man", None, "Classic minimalist character where appropriate and authorized.", ["analytics"], ["Reporting assistance"], [], pp_src),
    ]

    # G: Pokémon
    poke_src = ["The Pokémon Company Official Pokédex & Animated Series"]
    pokemon = [
        ("pkm_001", "Pikachu", "Pokémon", "Kanto (#0025)", "Pokémon Red/Blue & Animated Series", "Main Mascot", "Electric-type Mouse Pokémon", "Partner of Ash", True, True, False, "Pikachu", None, "Energetic face of InsureIQ Gamification celebrating accuracy milestones and learning streaks.", ["gamification"], ["Gamification dashboard", "Learning celebrations"], ["learning_mission_completed"], poke_src),
        ("pkm_002", "Eevee", "Pokémon", "Kanto (#0133)", "Pokémon Red/Blue & Animated Series", "Main Character", "Evolution Pokémon", "Multiple evolutionary paths", True, True, False, "Eevee", None, "Represents adaptive learning missions and skill path specialization.", ["gamification"], ["Learning missions"], [], poke_src),
        ("pkm_003", "Charizard", "Pokémon", "Kanto (#0006)", "Pokémon Red/Blue & Animated Series", "Main Character", "Flame Pokémon", "Evolved from Charmander", True, True, False, "Charizard", None, "Embodies top-tier quality and compliance mastery achievements.", ["gamification"], ["Achievements"], [], poke_src),
        ("pkm_004", "Bulbasaur", "Pokémon", "Kanto (#0001)", "Pokémon Red/Blue & Animated Series", "Main Character", "Seed Pokémon", "Starter Pokémon", True, True, False, "Bulbasaur", None, "Guides foundational commercial insurance and evidence-first onboarding training.", ["gamification"], ["Beginner training", "Training"], [], poke_src),
        ("pkm_005", "Squirtle", "Pokémon", "Kanto (#0007)", "Pokémon Red/Blue & Animated Series", "Main Character", "Tiny Turtle Pokémon", "Starter Pokémon", True, True, False, "Squirtle", None, "Supports interactive scenario labs and QC calibration drills.", ["gamification"], ["Interactive learning", "Training"], [], poke_src),
        ("pkm_006", "Jigglypuff", "Pokémon", "Kanto (#0039)", "Pokémon Red/Blue & Animated Series", "Supporting Character", "Balloon Pokémon", "Known for cheerful song", False, True, False, "Jigglypuff", None, "Joins Pikachu for milestone celebration feedback.", ["gamification"], ["Learning celebrations"], [], poke_src),
        ("pkm_007", "Lucario", "Pokémon", "Sinnoh (#0448)", "Pokémon Diamond/Pearl & Films", "Main Character", "Aura Pokémon", "Senses aura & teamwork", True, True, False, "Lucario", None, "Represents peer review, cross-team collaboration, and shared quality goals.", ["gamification"], ["Team collaboration"], [], poke_src),
        ("pkm_008", "Snorlax", "Pokémon", "Kanto (#0143)", "Pokémon Red/Blue & Animated Series", "Supporting Character", "Sleeping Pokémon", "Encourages healthy pacing", False, True, False, "Snorlax", None, "Reminds analysts to take healthy wellness breaks—reinforcing quality over rushed speed.", ["gamification"], ["Wellness breaks"], [], poke_src),
    ]

    # H: Aladdin
    aladdin_src = ["Disney Aladdin (1992) & Animated Series Official Guides"]
    aladdin = [
        ("ald_001", "Genie", "Aladdin", "Aladdin (1992) & Series", "1992 Feature Film onward", "Main Character", "Cosmic Genie of the Lamp", "Freed friend of Aladdin", True, True, False, "Genie", None, "Leads InsureIQ AI Assistant and RAG knowledge search—always grounding responses in retrieved evidence.", ["assistant"], ["InsureIQ AI Assistant", "RAG search"], ["ai_question_submitted"], aladdin_src),
        ("ald_002", "Aladdin", "Aladdin", "Aladdin (1992) & Series", "1992 Feature Film onward", "Main Protagonist", "Resourceful Hero of Agrabah", "Partner of Jasmine; friend of Genie & Abu", True, True, False, "Aladdin", None, "Guides step-by-step AI explanations and uncertainty breakdowns.", ["assistant"], ["AI explanations", "Conversational AI"], [], aladdin_src),
        ("ald_003", "Princess Jasmine", "Aladdin", "Aladdin (1992) & Series", "1992 Feature Film onward", "Main Protagonist", "Princess / Sultan of Agrabah", "Partner of Aladdin", True, True, False, "Princess Jasmine", None, "Governs RAG knowledge sources, citation policies, and approved underwriting playbooks.", ["assistant"], ["Knowledge governance", "Knowledge administration"], [], aladdin_src),
        ("ald_004", "Abu", "Aladdin", "Aladdin (1992) & Series", "1992 Feature Film onward", "Main Companion", "Capuchin Monkey", "Aladdin's loyal companion", True, True, False, "Abu", None, "Assists with quick prompt templates and assistant onboarding.", ["assistant"], ["Assistant onboarding"], [], aladdin_src),
        ("ald_005", "Carpet", "Aladdin", "Aladdin (1992) & Series", "1992 Feature Film onward", "Main Companion", "Sentient Magic Carpet", "Loyal magical transport", True, True, False, "Carpet", None, "Navigates document indexes swiftly to retrieve exact source passages and page citations.", ["assistant"], ["Evidence retrieval"], ["evidence_retrieved"], aladdin_src),
    ]

    # I: Sinbad: Legend of the Seven Seas
    sinbad_src = ["DreamWorks Sinbad: Legend of the Seven Seas (2003) Official Guide"]
    sinbad = [
        ("sbd_001", "Sinbad", "Sinbad: Legend of the Seven Seas", "2003 Feature Film", "2003 Theatrical Release", "Main Protagonist", "Daring Captain of the Chimera", "Ally of Proteus; partner of Marina", True, True, False, "Sinbad", None, "Captains the commercial insurance submission lifecycle from intake through bound completion.", ["submissions", "workflows"], ["Submission management", "Create submission", "Submission journey", "Milestones"], ["submission_milestone_reached"], sinbad_src),
        ("sbd_002", "Marina", "Sinbad: Legend of the Seven Seas", "2003 Feature Film", "2003 Theatrical Release", "Main Protagonist", "Ambassador of Thrace", "Partner of Sinbad", True, True, False, "Marina", None, "Navigates workflow tracking, cross-team handoffs, and exception resolution.", ["workflows", "submissions"], ["Workflow tracking", "Submission journey", "Workflow exceptions"], [], sinbad_src),
        ("sbd_003", "Proteus", "Sinbad: Legend of the Seven Seas", "2003 Feature Film", "2003 Theatrical Release", "Main Character", "Prince of Syracuse", "Childhood friend of Sinbad", True, True, False, "Proteus", None, "Upholds structured process oversight, SLA compliance clocks, and governance commitments.", ["workflows"], ["SLA monitoring"], [], sinbad_src),
        ("sbd_004", "Eris", "Sinbad: Legend of the Seven Seas", "2003 Feature Film", "2003 Theatrical Release", "Main Antagonist", "Goddess of Chaos", "Stealer of the Book of Peace", True, False, True, "Eris", None, "Appears only in fictional workflow disruption & SLA stress-test exception drills.", ["workflows", "exceptions"], ["Workflow exceptions"], [], sinbad_src),
        ("sbd_005", "Spike (Sinbad's Dog)", "Sinbad: Legend of the Seven Seas", "2003 Feature Film", "2003 Theatrical Release", "Main Companion", "Chimera Mastiff", "Sinbad's loyal dog", True, True, False, "Spike (Sinbad's Dog)", None, "Supports subtle journey progress indicators and crew readiness cues.", ["submissions"], ["Submission management"], [], sinbad_src),
    ]

    for lst in (marvel, mickey, pink, pokemon, aladdin, sinbad):
        for r in lst:
            chars.append(make_char(
                r[0], r[1], r[2], r[3], r[4], r[5], r[6], r[7],
                r[8], r[9], r[10], r[11], r[12], r[13], r[14], r[15], r[16], r[17]
            ))
    return chars


def build_talismans() -> list[dict[str, Any]]:
    """Separate mystical artifacts catalogue per Section 6 requirement."""
    talismans = [
        (1, "Rat", "Animation / Motion to the Still", "Gives inanimate objects life and motion", "Lo Pei / Jade / Shendu"),
        (2, "Ox", "Superhuman Strength", "Grants immense physical strength and durability", "El Toro Fuerte / Shendu"),
        (3, "Tiger", "Balance (Yin & Yang)", "Splits or harmonizes conflicting spiritual halves", "Jackie Chan / Shendu"),
        (4, "Rabbit", "Super Speed", "Grants supersonic velocity", "Jackie Chan / Jade / Shendu"),
        (5, "Dragon", "Combustion", "Fires explosive plasma blasts", "Shendu / Valmont"),
        (6, "Snake", "Invisibility", "Grants complete optical invisibility", "Viper / Jade / Shendu"),
        (7, "Horse", "Healing / Renewal", "Expels ailments, curses, and repairs damage", "Uncle / Jackie / Shendu"),
        (8, "Sheep", "Astral Projection", "Separates spirit/soul from physical body", "Jade / Jackie / Shendu"),
        (9, "Monkey", "Shapeshifting", "Transforms the holder or targets into animals", "Jade / Monkey King / Shendu"),
        (10, "Rooster", "Levitation & Telekinesis", "Grants flight and telekinetic object control", "Jackie / Jade / Shendu"),
        (11, "Dog", "Immortality & Youthful Vitality", "Prevents aging and grants fatal-wound resilience", "Uncle / Shendu"),
        (12, "Pig", "Thermal Vision", "Projects intense heat beams from the eyes", "Tohru / Jackie / Shendu"),
    ]
    return [
        {
            "talisman_id": f"jca_talisman_{n:02d}",
            "name": f"{animal} Talisman",
            "zodiac_animal": animal,
            "power": power,
            "description": desc,
            "associated_characters": holder,
            "classification": "Mystical Artifact (Not a Character)",
            "franchise": "Jackie Chan Adventures",
            "insureiq_metaphor": f"Quality/Evidence Badge — {power}",
        }
        for n, animal, power, desc, holder in talismans
    ]


def main() -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    DOC_DIR.mkdir(parents=True, exist_ok=True)

    inventory: list[dict[str, Any]] = []
    inventory.extend(build_tom_and_jerry())
    inventory.extend(build_ben10())
    inventory.extend(build_jackie_chan_adventures())
    inventory.extend(build_remaining_six_franchises())

    talismans = build_talismans()

    # Write JSON
    (DATA_DIR / "character_inventory.json").write_text(
        json.dumps(inventory, indent=2, ensure_ascii=False), encoding="utf-8"
    )
    (DATA_DIR / "talismans_catalogue.json").write_text(
        json.dumps(talismans, indent=2, ensure_ascii=False), encoding="utf-8"
    )

    # Write CSV
    csv_fields = [
        "character_id",
        "character_name",
        "franchise",
        "series",
        "season_or_film_appearance",
        "category",
        "character_type",
        "relationships",
        "is_main_character",
        "is_recurring",
        "is_antagonist",
        "base_character",
        "alternate_form",
        "asset_reference",
        "animation_profile",
        "assigned_modules",
        "assigned_screens",
        "licence_status",
        "availability",
        "source_references",
    ]
    with (DATA_DIR / "character_inventory.csv").open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=csv_fields)
        writer.writeheader()
        for row in inventory:
            flat = {k: row.get(k, "") for k in csv_fields}
            for list_col in ("assigned_modules", "assigned_screens", "source_references"):
                if isinstance(flat[list_col], list):
                    flat[list_col] = "; ".join(flat[list_col])
            writer.writerow(flat)

    # Write Screen & Event Mapping
    mapping_doc = {
        "version": "1.0.0",
        "configurable": True,
        "screens": SCREEN_MAPPINGS,
        "events": EVENT_MAPPINGS,
    }
    (DATA_DIR / "character_mapping.json").write_text(
        json.dumps(mapping_doc, indent=2, ensure_ascii=False), encoding="utf-8"
    )

    # Write Animation Registry
    anim_reg = {
        "version": "1.0.0",
        "supported_runtimes": ["rive", "lottie", "framer_motion", "three_js_r3f", "svg_placeholder"],
        "reduced_motion_fallback": "static_accessible_badge",
        "states": ANIMATION_STATES,
        "profiles": [
            {
                "animation_profile": c["animation_profile"],
                "character_id": c["character_id"],
                "character_name": c["character_name"],
                "franchise": c["franchise"],
                "preferred_runtime": "rive" if c["is_main_character"] else "lottie",
                "3d_featured": c["character_name"] in {"Mickey Mouse", "Ben Tennyson", "Iron Man (Tony Stark)", "Genie", "Pikachu", "Sinbad"},
                "asset_availability": c["availability"],
            }
            for c in inventory
        ],
    }
    (DATA_DIR / "animation_registry.json").write_text(
        json.dumps(anim_reg, indent=2, ensure_ascii=False), encoding="utf-8"
    )

    # Write Licensing Registry
    lic_reg = {
        "version": "1.0.0",
        "policy": "No unauthorized third-party copyrighted artwork is bundled. All slots use explicit placeholder integration points until licensed assets are supplied.",
        "summary": {
            "total_characters": len(inventory),
            "requires_authorized_asset": sum(1 for c in inventory if c["licence_status"] == "requires_authorized_asset"),
            "licensed_ready": 0,
            "pending_asset": sum(1 for c in inventory if c["availability"] == "pending_asset"),
        },
        "entries": [
            {
                "character_id": c["character_id"],
                "character_name": c["character_name"],
                "franchise": c["franchise"],
                "licence_status": c["licence_status"],
                "availability": c["availability"],
                "drop_in_path": c["asset_reference"],
            }
            for c in inventory
        ],
    }
    (DATA_DIR / "licensing_registry.json").write_text(
        json.dumps(lic_reg, indent=2, ensure_ascii=False), encoding="utf-8"
    )

    # Create asset drop-in manifests for all 9 franchises
    for franchise_name, slug in FRANCHISE_SLUGS.items():
        fdir = ASSETS_DIR / slug
        fdir.mkdir(parents=True, exist_ok=True)
        fchars = [c for c in inventory if c["franchise"] == franchise_name]
        manifest = {
            "franchise": franchise_name,
            "slug": slug,
            "total_registered_characters": len(fchars),
            "licensing_status": "requires_authorized_asset",
            "expected_asset_structure": "<character_id>/{idle.riv, animation.lottie.json, portrait.png, model.glb}",
            "note": "Place commercially licensed Rive, Lottie, 2D illustration, or glTF 3D files here and update licensing_registry.json.",
        }
        (fdir / "README.md").write_text(
            f"# {franchise_name} — Authorized Asset Drop-In Directory\n\n"
            f"- **Registered characters**: {len(fchars)}\n"
            f"- **Current status**: `requires_authorized_asset` / `pending_asset`\n"
            f"- **Expected per-character path**: `shared-assets/licensed-characters/{slug}/<character_id>/`\n"
            f"- **Supported formats**: `.riv` (Rive state machine), `.json` (Lottie), `.png`/`.svg` (2D illustration), `.glb`/`.gltf` (Three.js)\n",
            encoding="utf-8",
        )
        (fdir / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")

    # Build Completeness Report
    by_franchise = Counter(c["franchise"] for c in inventory)
    ben_aliens = [c for c in inventory if c["franchise"] == "Ben 10" and c.get("base_or_ultimate") == "Base"]
    ben_ultimates = [c for c in inventory if c["franchise"] == "Ben 10" and c.get("base_or_ultimate") == "Ultimate"]

    report_lines = [
        "# InsureIQ Character Completeness & Licensing Audit Report",
        "",
        "> **Audit Integrity Notice**: All counts below reflect verified entries in `character-data/character_inventory.json`. Every entry currently carries `licence_status = requires_authorized_asset` and `availability = pending_asset`. Placeholder state-machine components and integration points are implemented; authorized third-party franchise artwork is **awaiting commercial licensing**.",
        "",
        "## Summary Table (Nine Franchises)",
        "",
        "| Franchise | Scope Category | Identified & Catalogued | Registry Implemented | Authorized Assets Ready | Audit Status |",
        "|---|---|---:|---:|---:|---|",
    ]
    for fr in FRANCHISE_SLUGS:
        cnt = by_franchise[fr]
        scope = "All named characters & series/film eras"
        if fr == "Ben 10":
            scope = f"Allies, Villains, {len(ben_aliens)} Base Aliens & {len(ben_ultimates)} Ultimate Forms"
        elif fr == "Jackie Chan Adventures":
            scope = f"Allies, Villains, Immortals, Oni + {len(talismans)} Talismans (artifact catalogue)"
        report_lines.append(f"| {fr} | {scope} | {cnt} | {cnt} | 0 (Awaiting License) | Catalogued / Asset Pending |")

    report_lines.extend([
        "",
        f"**Total Catalogued Characters**: **{len(inventory)}** (plus **{len(talismans)}** separately classified Jackie Chan Adventures Zodiac Talismans in `talismans_catalogue.json`).",
        "",
        "## Deep-Coverage Franchise Breakdown",
        "",
        f"- **Tom & Jerry ({by_franchise['Tom & Jerry']} characters)**: Covers Hanna-Barbera theatrical shorts, Gene Deitch era, Chuck Jones era, *Tom & Jerry Kids* (including MGM crossovers Droopy, Dripple, Barney Bear), *Tom and Jerry Tales*, *The Tom and Jerry Show (2014)*, *Tom and Jerry in New York*, *Tom and Jerry: The Movie (1992)*, direct-to-video features, and the 2021 feature.",
        f"- **Ben 10 ({by_franchise['Ben 10']} characters)**: Covers core Plumbers/allies, {len(ben_aliens)} named base Omnitrix transformations across Original Series, *Alien Force*, *Ultimate Alien*, *Omniverse*, and 2016 Reboot, **{len(ben_ultimates)} separate Ultimate form records** (never merged with base aliens), and major villains/antagonists including Kevin's Antitrix roster.",
        f"- **Jackie Chan Adventures ({by_franchise['Jackie Chan Adventures']} characters + {len(talismans)} Talismans)**: Covers Chan Clan, Section 13, J-Team, all 8 Demon Sorcerers, all 8 Immortals, Tarakudo & all 9 Oni Generals/Shadowkhan tribes, Dark Hand, Daolon Wong, Drago & Ice Crew, and recurring/mythic characters. The 12 Chinese Zodiac Talismans are catalogued separately as mystical artifacts.",
        "",
        "## Honest Asset & Licensing Status",
        "",
        "- **Registry, Schema, Screen Mapping & State Machine**: Fully implemented.",
        "- **Interactive SVG/Canvas/Three.js Placeholder Renderers & Rive/Lottie Drop-In Adapters**: Fully implemented.",
        "- **Official Franchise Artwork / Rive / Lottie / 3D Models**: **Awaiting Licensed Assets** (`pending_asset`).",
    ])

    (DOC_DIR / "character_completeness_report.md").write_text("\n".join(report_lines) + "\n", encoding="utf-8")
    print(f"Generated {len(inventory)} characters and {len(talismans)} talismans.")
    for fr, cnt in by_franchise.items():
        print(f"  - {fr}: {cnt}")


if __name__ == "__main__":
    main()
