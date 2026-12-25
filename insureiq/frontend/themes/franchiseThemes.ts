export interface FranchiseTheme {
  name: string;
  accentHex: string;
  badgeBg: string;
  badgeText: string;
  ringClass: string;
  domainLabel: string;
  initials: string;
}

export const FRANCHISE_THEMES: Record<string, FranchiseTheme> = {
  "Tom & Jerry": {
    name: "Tom & Jerry",
    accentHex: "#f59e0b",
    badgeBg: "bg-amber-500/15",
    badgeText: "text-amber-500",
    ringClass: "ring-amber-500/40",
    domainLabel: "Document Intelligence & OCR",
    initials: "TJ",
  },
  "Ben 10": {
    name: "Ben 10",
    accentHex: "#10b981",
    badgeBg: "bg-emerald-500/15",
    badgeText: "text-emerald-500",
    ringClass: "ring-emerald-500/40",
    domainLabel: "AI Agents & Orchestration",
    initials: "B10",
  },
  "Jackie Chan Adventures": {
    name: "Jackie Chan Adventures",
    accentHex: "#ef4444",
    badgeBg: "bg-red-500/15",
    badgeText: "text-red-500",
    ringClass: "ring-red-500/40",
    domainLabel: "Quality Control & Audit",
    initials: "JCA",
  },
  Marvel: {
    name: "Marvel",
    accentHex: "#6366f1",
    badgeBg: "bg-indigo-500/15",
    badgeText: "text-indigo-400",
    ringClass: "ring-indigo-500/40",
    domainLabel: "Underwriting & Risk Intelligence",
    initials: "MV",
  },
  "Mickey Mouse and Friends": {
    name: "Mickey Mouse and Friends",
    accentHex: "#3b82f6",
    badgeBg: "bg-blue-500/15",
    badgeText: "text-blue-400",
    ringClass: "ring-blue-500/40",
    domainLabel: "Core Platform Experience",
    initials: "MM",
  },
  "Pink Panther": {
    name: "Pink Panther",
    accentHex: "#f43f5e",
    badgeBg: "bg-rose-500/15",
    badgeText: "text-rose-400",
    ringClass: "ring-rose-500/40",
    domainLabel: "Analytics & BI",
    initials: "PP",
  },
  Pokémon: {
    name: "Pokémon",
    accentHex: "#eab308",
    badgeBg: "bg-yellow-500/15",
    badgeText: "text-yellow-500",
    ringClass: "ring-yellow-500/40",
    domainLabel: "Gamification & Learning",
    initials: "PK",
  },
  Aladdin: {
    name: "Aladdin",
    accentHex: "#06b6d4",
    badgeBg: "bg-cyan-500/15",
    badgeText: "text-cyan-400",
    ringClass: "ring-cyan-500/40",
    domainLabel: "AI Assistant & RAG",
    initials: "AL",
  },
  "Sinbad: Legend of the Seven Seas": {
    name: "Sinbad: Legend of the Seven Seas",
    accentHex: "#0ea5e9",
    badgeBg: "bg-sky-500/15",
    badgeText: "text-sky-400",
    ringClass: "ring-sky-500/40",
    domainLabel: "Submission Lifecycle & SLA",
    initials: "SB",
  },
};

export function getFranchiseTheme(franchise: string): FranchiseTheme {
  return (
    FRANCHISE_THEMES[franchise] || FRANCHISE_THEMES["Mickey Mouse and Friends"]
  );
}
