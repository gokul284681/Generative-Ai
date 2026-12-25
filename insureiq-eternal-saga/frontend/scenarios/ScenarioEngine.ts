"use client";

import { FacialExpression, ScenarioState } from "@/stores/useSagaStore";

export type CharacterId =
  | "rama"
  | "sita"
  | "hanuman"
  | "lakshmana"
  | "bharata"
  | "vibhishana"
  | "sugriva"
  | "ravana"
  | "jatayu"
  | "jambavan"
  | "vanara_sena";

export interface DestinationScenario {
  id: number;
  route: string;
  title: string;
  professionalTitle: string;
  kingdom: string;
  environmentId: string;
  character: CharacterId;
  characterName: string;
  description: string;
  category: "Entrance" | "Command" | "Navigation" | "Intake" | "Intelligence" | "Verification" | "Quality" | "Governance" | "Orchestration" | "Insights";
  welcomeLine: string;
  accessibleSummary: string;
}

export const SCENARIO_REGISTRY: DestinationScenario[] = [
  { id: 1, route: "/", title: "Cosmic Opening", professionalTitle: "Platform Portal", kingdom: "Celestial Void", environmentId: "cosmic_void", character: "rama", characterName: "Rama", description: "Aerial emergence of the Eternal Kingdom from cosmic stillness.", category: "Entrance", welcomeLine: "Welcome to INSUREIQ – The Eternal Saga.", accessibleSummary: "Entry portal to the INSUREIQ commercial insurance platform." },
  { id: 2, route: "/login", title: "Royal Archery Gateway", professionalTitle: "Enterprise Sign In", kingdom: "Ayodhya Gate", environmentId: "royal_gateway", character: "rama", characterName: "Rama", description: "Authenticated gateway verified strictly by backend security.", category: "Entrance", welcomeLine: "Present verified credentials to open the Royal Gateway.", accessibleSummary: "Secure sign-in form with MFA and recovery." },
  { id: 3, route: "/dashboard", title: "Ayodhya Command Chamber", professionalTitle: "Operations Dashboard", kingdom: "Ayodhya Citadel", environmentId: "ayodhya_chamber", character: "rama", characterName: "Rama", description: "Live submission, processing, QC, and exception command center.", category: "Command", welcomeLine: "Every pillar reflects verified database truth.", accessibleSummary: "Operational KPIs, recent submissions, and work queues." },
  { id: 4, route: "/world-map", title: "Seven Kingdoms Map", professionalTitle: "Module Directory", kingdom: "Seven Kingdoms", environmentId: "world_map", character: "rama", characterName: "Rama", description: "Interactive portal map across all 24 destinations.", category: "Navigation", welcomeLine: "Select a kingdom sanctuary to navigate directly.", accessibleSummary: "Searchable directory of all 24 INSUREIQ modules." },
  { id: 5, route: "/upload", title: "Individual Upload", professionalTitle: "Single Document Upload", kingdom: "Hanuman's Sanctuary", environmentId: "hanuman_sanctuary", character: "hanuman", characterName: "Hanuman", description: "Single-document reception, format validation, and pipeline trigger.", category: "Intake", welcomeLine: "Place your policy, ACORD, or schedule into the sanctuary.", accessibleSummary: "Upload PDF, image, or text insurance documents." },
  { id: 6, route: "/bulk-upload", title: "Bulk Upload Grounds", professionalTitle: "Batch Processing", kingdom: "Vanara Sena Grounds", environmentId: "vanara_grounds", character: "vanara_sena", characterName: "Vanara Sena", description: "Parallel batch ingestion with per-file job stations and retry.", category: "Intake", welcomeLine: "Each Vanara station tracks an individual backend ingestion job.", accessibleSummary: "Multi-file upload queue with partial-success reporting." },
  { id: 7, route: "/repository", title: "Document Repository & Workspace", professionalTitle: "Document Repository", kingdom: "Jambavan's Royal Archive", environmentId: "jambavan_archive", character: "jambavan", characterName: "Jambavan", description: "Searchable archive and flagship three-panel evidence workspace.", category: "Intake", welcomeLine: "Inspect pages, extracted coordinates, and version provenance.", accessibleSummary: "Filterable document table and three-panel PDF/field inspector." },
  { id: 8, route: "/classification", title: "Classification Forest", professionalTitle: "Document Classification", kingdom: "Dandakaranya Forest", environmentId: "dandakaranya_forest", character: "hanuman", characterName: "Hanuman", description: "12-category commercial insurance taxonomy & confidence routing.", category: "Intelligence", welcomeLine: "Review predicted taxonomy classes and override with audit.", accessibleSummary: "Document classification queue and category distribution." },
  { id: 9, route: "/ocr", title: "Celestial Script Scanner", professionalTitle: "OCR Text Inspector", kingdom: "Hanuman's Sanctuary", environmentId: "script_scanner", character: "hanuman", characterName: "Hanuman", description: "Page-by-page text extraction, confidence, and quality alerts.", category: "Intelligence", welcomeLine: "Inspect extracted page text and search across pages.", accessibleSummary: "OCR page inspector, search, and retry controls." },
  { id: 10, route: "/extraction", title: "Data Extraction Chamber", professionalTitle: "Structured Extraction", kingdom: "Hanuman Intelligence Chamber", environmentId: "extraction_chamber", character: "hanuman", characterName: "Hanuman", description: "17 structured insurance fields with page & coordinate grounding.", category: "Intelligence", welcomeLine: "Every extracted value links back to its exact source text.", accessibleSummary: "Structured field table with source page and confidence." },
  { id: 11, route: "/comparison", title: "Twin Scroll Comparison", professionalTitle: "Cross-Doc Comparison", kingdom: "Lakshmana's Twin Scroll Chamber", environmentId: "twin_scroll", character: "lakshmana", characterName: "Lakshmana", description: "Cross-document alignment highlighting matches and conflicts.", category: "Verification", welcomeLine: "Comparing insured names, dates, and limits across submission packets.", accessibleSummary: "Side-by-side field comparison across documents." },
  { id: 12, route: "/validation", title: "Fortress of Truth", professionalTitle: "Validation Rules", kingdom: "Lakshmana's Fortress", environmentId: "lakshmana_fortress", character: "lakshmana", characterName: "Lakshmana", description: "Deterministic format, date logic, and cross-field rule checks.", category: "Verification", welcomeLine: "Validation shields illuminate only when rules pass.", accessibleSummary: "Submission validation rules and corrective actions." },
  { id: 13, route: "/completeness", title: "Seven Gates of Completeness", professionalTitle: "Completeness Checks", kingdom: "Lakshmana's Fortress", environmentId: "seven_gates", character: "lakshmana", characterName: "Lakshmana", description: "Seven configurable underwriting readiness gates.", category: "Verification", welcomeLine: "Each gate opens solely upon backend verification.", accessibleSummary: "Completeness checklist across seven submission gates." },
  { id: 14, route: "/duplicates", title: "Mirror Watchtower", professionalTitle: "Duplicate Detection", kingdom: "Jatayu's Observatory", environmentId: "mirror_watchtower", character: "jatayu", characterName: "Jatayu", description: "SHA-256 and near-duplicate inspection with human resolution.", category: "Quality", welcomeLine: "Suspected duplicates await human verification; none are auto-deleted.", accessibleSummary: "Duplicate candidates list with confirm/false-positive actions." },
  { id: 15, route: "/quality-control", title: "Quality Observatory", professionalTitle: "Quality Control", kingdom: "Jatayu's Observatory", environmentId: "jatayu_observatory", character: "jatayu", characterName: "Jatayu", description: "QC sampling, discrepancy checklists, and analyst sign-off.", category: "Quality", welcomeLine: "Watchful oversight across sampled policies and declarations.", accessibleSummary: "Quality control review queue and checklist sign-off." },
  { id: 16, route: "/underwriting", title: "Royal Council of Decisions", professionalTitle: "Underwriting Console", kingdom: "Ayodhya Council", environmentId: "royal_council", character: "rama", characterName: "Rama", description: "Advisory AI insights with strictly human-controlled bind/decline.", category: "Governance", welcomeLine: "AI advises with evidence; authorized humans hold binding authority.", accessibleSummary: "Underwriting summary, risk indicators, and human decision panel." },
  { id: 17, route: "/exceptions", title: "Exception Management", professionalTitle: "Exception Queue", kingdom: "Lanka, City of Challenges", environmentId: "lanka_city", character: "jatayu", characterName: "Jatayu", description: "Exception queue, SLA tracking, escalation, and stage retry.", category: "Quality", welcomeLine: "Investigate root causes and reprocess affected stages.", accessibleSummary: "Open exceptions table with assignment and resolution workflow." },
  { id: 18, route: "/human-review", title: "Royal Court of Verification", professionalTitle: "Human Review Queue", kingdom: "Royal Court", environmentId: "royal_court", character: "lakshmana", characterName: "Lakshmana", description: "Human-in-the-loop review queue with audited reasons.", category: "Governance", welcomeLine: "Approve, request information, or correct extracted fields.", accessibleSummary: "Human review queue with field verification controls." },
  { id: 19, route: "/agents", title: "AI Agent Command Centre", professionalTitle: "AI Agent Controls", kingdom: "Vanara Sena Command", environmentId: "agent_command", character: "vanara_sena", characterName: "Vanara Sena", description: "13 specialized agents with bounded depth, logs, and execution.", category: "Orchestration", welcomeLine: "Invoke, inspect, or cancel typed agents with full traceability.", accessibleSummary: "Agent registry, execution logs, and trigger controls." },
  { id: 20, route: "/workflows", title: "Workflow Orchestration", professionalTitle: "Workflow Builder", kingdom: "Ram Setu Bridge", environmentId: "ram_setu", character: "rama", characterName: "Rama", description: "Visual 13-stage bridge builder, versioning, rollback, and execution.", category: "Orchestration", welcomeLine: "Each bridge stone illuminates as its backend stage completes.", accessibleSummary: "13-stage workflow pipeline editor, versions, and runs." },
  { id: 21, route: "/knowledge", title: "Knowledge Assistant (RAG)", professionalTitle: "Knowledge Retrieval", kingdom: "Jambavan's Infinite Library", environmentId: "jambavan_library", character: "jambavan", characterName: "Jambavan", description: "Permission-aware RAG assistant with verified page citations.", category: "Intelligence", welcomeLine: "Ask questions grounded strictly in authorized archive pages.", accessibleSummary: "RAG chat interface with source citations and diagnostics." },
  { id: 22, route: "/analytics", title: "Analytics Observatory", professionalTitle: "Analytics & Exports", kingdom: "Celestial Observatory", environmentId: "celestial_observatory", character: "rama", characterName: "Rama", description: "Live vs evaluation metrics, throughput, and CSV export.", category: "Insights", welcomeLine: "Distinguish live database metrics from evaluation benchmarks.", accessibleSummary: "Analytics charts, agent latency, and CSV export." },
  { id: 23, route: "/audit", title: "Audit Trail", professionalTitle: "Audit Ledger", kingdom: "Akashic Records Archive", environmentId: "akashic_archive", character: "jambavan", characterName: "Jambavan", description: "Immutable append-only ledger of every user and AI event.", category: "Insights", welcomeLine: "Every decision, correction, and login is etched without erasure.", accessibleSummary: "Filterable append-only audit log table." },
  { id: 24, route: "/admin", title: "Administration", professionalTitle: "System Administration", kingdom: "Royal Governance Chamber", environmentId: "governance_chamber", character: "rama", characterName: "Rama", description: "Users, roles, rules, Ollama/LLM model config, and demo reset.", category: "Governance", welcomeLine: "Configure providers, rules, and governance safely.", accessibleSummary: "Admin panel for users, taxonomy, rules, AI models, and demo reset." },
];

export function findScenarioByPath(pathname: string): DestinationScenario {
  if (pathname.startsWith("/workspace/")) {
    return SCENARIO_REGISTRY[6];
  }
  if (pathname === "/command-centre") {
    return {
      ...SCENARIO_REGISTRY[18],
      route: "/command-centre",
      title: "AI Command Centre — Live Monitoring",
      professionalTitle: "Agent Telemetry Monitor",
    };
  }
  if (pathname === "/storyboard") {
    return {
      id: 4,
      route: "/storyboard",
      title: "Sacred Journey Storyboard",
      professionalTitle: "Architecture Storyboard",
      kingdom: "7 Kandas & 15 Sacred Places",
      environmentId: "world_map",
      character: "rama",
      characterName: "Rama",
      description: "Explore all 7 Kandas, 10 Character Arcs, and 15 Sacred Locations plotted with coordinates.",
      category: "Navigation",
      welcomeLine: "Trace the 7 Kandas and 15 Sacred Places across the INSUREIQ universe.",
      accessibleSummary: "Interactive storyboard of Kandas, character arcs, and geographic route.",
    };
  }
  if (pathname === "/reports") {
    return {
      id: 22,
      route: "/reports",
      title: "Return to Ayodhya — Reports & Certificates",
      professionalTitle: "Executive Reports & Certificates",
      kingdom: "Uttara Kanda Royal Archive",
      environmentId: "ayodhya_chamber",
      character: "bharata",
      characterName: "Bharata",
      description: "Final Deepavali completion certificates, portfolio intelligence briefs, and governance reports.",
      category: "Insights",
      welcomeLine: "Review verified submission completion certificates and royal portfolio reports.",
      accessibleSummary: "Executive reporting and completion certificates.",
    };
  }
  return SCENARIO_REGISTRY.find((s) => s.route === pathname) || SCENARIO_REGISTRY[2];
}

export function expressionForState(state: ScenarioState): FacialExpression {
  switch (state) {
    case "WELCOME":
      return "happy";
    case "ACTION_STARTED":
      return "curious";
    case "PROCESSING":
      return "focused";
    case "SUCCESS":
    case "COMPLETED":
      return "celebrating";
    case "PARTIAL_SUCCESS":
    case "WARNING":
      return "concerned";
    case "FAILURE":
      return "frustrated";
    case "RETRY":
      return "confident";
    default:
      return "neutral";
  }
}
