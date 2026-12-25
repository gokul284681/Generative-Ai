import storyboardData from "@/data/ramayana-storyboard.json";

export type PlayableCharacterId =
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

export interface CharacterArcMeta {
  id: PlayableCharacterId;
  name: string;
  title: string;
  kanda: string;
  insureiqRole: string;
  arc: string;
  avatar: string;
  glb: string;
  accentHex: string;
}

export interface GamifyQuest {
  id: string;
  title: string;
  characterId: PlayableCharacterId;
  xp: number;
  route: string;
}

const AVATAR_MAP = new Map(storyboardData.characters.map((c) => [c.id, c]));

function fromStoryboard(id: string, fallbackName: string, fallbackTitle: string, fallbackArc: string, fallbackAvatar: string) {
  const found = AVATAR_MAP.get(id);
  return {
    name: found?.name || fallbackName,
    title: found?.title || fallbackTitle,
    insureiqRole: found?.insureiqRole || fallbackTitle,
    arc: found?.arc || fallbackArc,
    avatar: found?.avatar || fallbackAvatar,
  };
}

export const CHARACTER_ARC_MAP: Record<PlayableCharacterId, CharacterArcMeta> = {
  rama: {
    id: "rama",
    kanda: "Bala & Ayodhya Kanda · Dharma Command",
    glb: "/assets/exports/characters/rama.glb",
    accentHex: "#D5B77C",
    ...fromStoryboard(
      "rama",
      "Lord Rama",
      "The Protector",
      "Prince of Ayodhya -> accepts exile without bitterness -> defeats Ravana -> establishes ethical Dharma governance.",
      "/assets/characters/avatar_rama.png"
    ),
  },
  sita: {
    id: "sita",
    kanda: "Sundara & Yuddha Kanda · Steadfast Grace",
    glb: "/assets/exports/characters/sita.glb",
    accentHex: "#F43F5E",
    ...fromStoryboard(
      "sita",
      "Goddess Sita",
      "The Strength",
      "Daughter of Earth -> holds unbroken dignity through captivity -> stands by truth in every trial.",
      "/assets/characters/avatar_sita.png"
    ),
  },
  hanuman: {
    id: "hanuman",
    kanda: "Kishkindha & Sundara Kanda · Limitless Leap",
    glb: "/assets/exports/characters/hanuman.glb",
    accentHex: "#F5B731",
    ...fromStoryboard(
      "hanuman",
      "Lord Hanuman",
      "The Devotee",
      "Awakens forgotten strength -> leaps the ocean -> burns doubt in Lanka -> brings Sanjeevani evidence in time.",
      "/assets/characters/06_hanuman_assistant_avatar.png"
    ),
  },
  lakshmana: {
    id: "lakshmana",
    kanda: "Aranya & Yuddha Kanda · Precision Shield",
    glb: "/assets/exports/characters/lakshmana.glb",
    accentHex: "#10B981",
    ...fromStoryboard(
      "lakshmana",
      "Lakshmana",
      "The Loyal",
      "Walks 14 years alongside Rama -> checks every boundary rule -> shields the submission with discipline.",
      "/assets/characters/avatar_lakshmana.png"
    ),
  },
  jatayu: {
    id: "jatayu",
    kanda: "Aranya Kanda · Watchful Sentinel",
    glb: "/assets/exports/characters/jatayu.glb",
    accentHex: "#FB923C",
    ...fromStoryboard(
      "jatayu",
      "Jatayu",
      "The Quality Guard",
      "Aged sky-guardian who rises against Ravana midair to flag anomalies and protect the integrity of the kingdom.",
      "/assets/characters/avatar_jatayu.png"
    ),
  },
  jambavan: {
    id: "jambavan",
    kanda: "Kishkindha Kanda · Eternal Archive",
    glb: "/assets/exports/characters/jambavan.glb",
    accentHex: "#6286D6",
    ...fromStoryboard(
      "jambavan",
      "Jambavan",
      "The Knowledge Keeper",
      "Ancient bear-king holding institutional memory -> illuminates citations and awakens dormant wisdom.",
      "/assets/characters/avatar_jambavan.png"
    ),
  },
  vanara_sena: {
    id: "vanara_sena",
    kanda: "Yuddha Kanda · Ram Setu Builders",
    glb: "/assets/exports/characters/vanara_sena.glb",
    accentHex: "#00D4FF",
    ...fromStoryboard(
      "sugriva",
      "Vanara Sena Fleet",
      "The Bridge Architects",
      "United fleet of parallel AI specialists engineering floating stone spans across the ocean to completion.",
      "/assets/characters/avatar_sugriva.png"
    ),
  },
  bharata: {
    id: "bharata",
    kanda: "Ayodhya & Uttara Kanda · Custodian",
    glb: "/assets/exports/characters/bharata.glb",
    accentHex: "#F59E0B",
    ...fromStoryboard(
      "bharata",
      "Bharata",
      "The Custodian",
      "Rejects unearned crown -> governs transparently from Nandigram as trustee -> welcomes Rama home.",
      "/assets/characters/avatar_bharata.png"
    ),
  },
  vibhishana: {
    id: "vibhishana",
    kanda: "Yuddha Kanda · Conscience Advisor",
    glb: "/assets/exports/characters/vibhishana.glb",
    accentHex: "#06B6D4",
    ...fromStoryboard(
      "vibhishana",
      "Vibhishana",
      "The Conscience",
      "Chooses universal dharma -> exiled by Ravana -> delivers decisive risk counsel.",
      "/assets/characters/avatar_vibhishana.png"
    ),
  },
  sugriva: {
    id: "sugriva",
    kanda: "Kishkindha Kanda · Search Commander",
    glb: "/assets/exports/characters/sugriva.glb",
    accentHex: "#EA580C",
    ...fromStoryboard(
      "sugriva",
      "Sugriva",
      "The Ally",
      "Exiled Vanara prince -> regains kingdom with Rama's help -> commands search divisions.",
      "/assets/characters/avatar_sugriva.png"
    ),
  },
  ravana: {
    id: "ravana",
    kanda: "Lanka Environment · Anomaly Simulation",
    glb: "/assets/exports/characters/ravana.glb",
    accentHex: "#F43F5E",
    ...fromStoryboard(
      "ravana",
      "Ravana",
      "The Challenger",
      "Represents complex document anomalies, stress scenarios, and policy mismatches safely resolved through workflows.",
      "/assets/characters/avatar_ravana.png"
    ),
  },
};

export const KINGDOM_QUESTS: GamifyQuest[] = [
  { id: "royal_gateway", title: "MISSION 01 · Enter Ayodhya Gateway", characterId: "rama", xp: 50, route: "/login" },
  { id: "hanuman_intake", title: "MISSION 02 · Discover Dandakaranya (Upload)", characterId: "hanuman", xp: 60, route: "/upload" },
  { id: "evidence_focus", title: "MISSION 03 · Hanuman's Extraction Evidence", characterId: "hanuman", xp: 35, route: "/repository" },
  { id: "lakshmana_audit", title: "MISSION 04 · Lakshmana's Validation Audit", characterId: "lakshmana", xp: 50, route: "/repository" },
  { id: "jambavan_rag", title: "MISSION 05 · Jambavan's Knowledge RAG", characterId: "jambavan", xp: 45, route: "/knowledge" },
  { id: "jatayu_vigil", title: "MISSION 06 · Lanka Exception Challenge", characterId: "jatayu", xp: 55, route: "/exceptions" },
  { id: "vanara_bridge", title: "Traverse 13-Stage Ram Setu Bridge", characterId: "vanara_sena", xp: 65, route: "/workflows" },
  { id: "dharma_underwriting", title: "MISSION 07 · Return to Ayodhya & Certify", characterId: "bharata", xp: 80, route: "/reports" },
];

export function resolveCharacterMeta(charKey: string): CharacterArcMeta {
  const key = (charKey || "rama").toLowerCase() as PlayableCharacterId;
  return CHARACTER_ARC_MAP[key] || CHARACTER_ARC_MAP.rama;
}

export function computeGuardianRank(xp: number): { level: number; title: string; nextLevelXp: number; progressPct: number } {
  if (xp >= 700) return { level: 5, title: "Sovereign Dharma Guardian", nextLevelXp: 1000, progressPct: Math.min(100, Math.round(((xp - 700) / 300) * 100)) };
  if (xp >= 450) return { level: 4, title: "Ayodhya Strategist", nextLevelXp: 700, progressPct: Math.round(((xp - 450) / 250) * 100) };
  if (xp >= 250) return { level: 3, title: "Dandakaranya Ranger", nextLevelXp: 450, progressPct: Math.round(((xp - 250) / 200) * 100) };
  if (xp >= 100) return { level: 2, title: "Vanara Pathfinder", nextLevelXp: 250, progressPct: Math.round(((xp - 100) / 150) * 100) };
  return { level: 1, title: "Initiate Scribe", nextLevelXp: 100, progressPct: Math.round((xp / 100) * 100) };
}
