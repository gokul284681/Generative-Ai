export type ArchetypeKind =
  | "cat"
  | "mouse"
  | "bulldog"
  | "duck"
  | "bear"
  | "human"
  | "witch"
  | "alien_fire"
  | "alien_crystal"
  | "alien_speed"
  | "alien_brain"
  | "alien_titan"
  | "alien_ghost"
  | "alien_tech"
  | "alien_plant"
  | "alien_ice"
  | "alien_clock"
  | "alien_cosmic"
  | "alien_electric"
  | "alien_beast"
  | "demon"
  | "oni"
  | "hero_armor"
  | "hero_shield"
  | "hero_spider"
  | "hero_mystic"
  | "hero_panther"
  | "hero_thunder"
  | "hero_hulk"
  | "mickey"
  | "minnie"
  | "donald"
  | "goofy"
  | "pluto"
  | "pink_panther"
  | "inspector"
  | "pikachu"
  | "eevee"
  | "charizard"
  | "bulbasaur"
  | "squirtle"
  | "jigglypuff"
  | "lucario"
  | "snorlax"
  | "genie"
  | "carpet"
  | "monkey"
  | "pirate"
  | "royal";

export interface CharacterVisualSpec {
  archetype: ArchetypeKind;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  eyeColor: string;
  badgeIcon: string;
  hasHorns?: boolean;
  hasCrownOrHat?: "fez" | "wizard" | "bandanna" | "sailor" | "tophat" | "helmet" | "luchador" | "bow" | "omni_badge" | "none";
  hasWhiskers?: boolean;
  hasCapeOrAura?: boolean;
  isUltimate?: boolean;
  isAntagonist?: boolean;
  propLabel?: string;
}

function hashSeed(input: string): number {
  let h = 0;
  for (let i = 0; i < input.length; i++) {
    h = (h * 31 + input.charCodeAt(i)) >>> 0;
  }
  return h;
}

const ALIEN_PALETTES: { kind: ArchetypeKind; p: string; s: string; a: string; e: string }[] = [
  { kind: "alien_fire", p: "#ea580c", s: "#facc15", a: "#fb923c", e: "#fef08a" },
  { kind: "alien_crystal", p: "#06b6d4", s: "#1e293b", a: "#67e8f9", e: "#a5f3fc" },
  { kind: "alien_speed", p: "#0284c7", s: "#0f172a", a: "#38bdf8", e: "#22c55e" },
  { kind: "alien_brain", p: "#94a3b8", s: "#334155", a: "#22c55e", e: "#4ade80" },
  { kind: "alien_titan", p: "#dc2626", s: "#1e293b", a: "#22c55e", e: "#facc15" },
  { kind: "alien_tech", p: "#16a34a", s: "#090d16", a: "#4ade80", e: "#86efac" },
  { kind: "alien_ghost", p: "#64748b", s: "#1e1b4b", a: "#a855f7", e: "#c084fc" },
  { kind: "alien_plant", p: "#15803d", s: "#f97316", a: "#4ade80", e: "#fde047" },
  { kind: "alien_ice", p: "#2563eb", s: "#0f172a", a: "#93c5fd", e: "#22c55e" },
  { kind: "alien_clock", p: "#d97706", s: "#1e293b", a: "#fbbf24", e: "#4ade80" },
  { kind: "alien_cosmic", p: "#0f172a", s: "#312e81", a: "#e2e8f0", e: "#22c55e" },
  { kind: "alien_electric", p: "#ca8a04", s: "#1e293b", a: "#fde047", e: "#22c55e" },
  { kind: "alien_beast", p: "#c2410c", s: "#431407", a: "#fb923c", e: "#fef08a" },
];

export function resolveCharacterVisualSpec(
  characterName: string,
  franchise: string,
  meta?: { isUltimate?: boolean; isAntagonist?: boolean; category?: string }
): CharacterVisualSpec {
  const n = characterName.toLowerCase();
  const isUltimate = Boolean(meta?.isUltimate || n.includes("ultimate "));
  const isAntagonist = Boolean(meta?.isAntagonist);

  // 1. TOM & JERRY
  if (franchise === "Tom & Jerry") {
    if (n.includes("tom") && !n.includes("tyke")) {
      return {
        archetype: "cat",
        primaryColor: "#64748b",
        secondaryColor: "#e2e8f0",
        accentColor: "#f59e0b",
        eyeColor: "#fde047",
        badgeIcon: "Cat",
        hasWhiskers: true,
        hasCrownOrHat: "none",
      };
    }
    if (n.includes("jerry") || n.includes("tuffy") || n.includes("nibbles") || n.includes("orphan") || n.includes("mouse") || n.includes("pecos") || n.includes("muscles") || n.includes("napoleon (the rat)")) {
      return {
        archetype: "mouse",
        primaryColor: n.includes("tuffy") || n.includes("nibbles") || n.includes("orphan") ? "#94a3b8" : "#9a5b25",
        secondaryColor: "#fde68a",
        accentColor: "#f59e0b",
        eyeColor: "#1e293b",
        badgeIcon: "Mouse",
        hasWhiskers: true,
        hasCrownOrHat: n.includes("pecos") ? "bandanna" : "none",
      };
    }
    if (n.includes("spike") || n.includes("tyke") || n.includes("droopy") || n.includes("dripple") || n.includes("napoleon") || n.includes("pugsy") || n.includes("stinker") || n.includes("urfo") || n.includes("winston") || n.includes("ferdinand")) {
      return {
        archetype: "bulldog",
        primaryColor: n.includes("droopy") || n.includes("dripple") ? "#f8fafc" : "#9ca3af",
        secondaryColor: "#e2e8f0",
        accentColor: "#dc2626",
        eyeColor: "#0f172a",
        badgeIcon: "Dog",
        hasCrownOrHat: n.includes("urfo") ? "omni_badge" : "none",
      };
    }
    if (n.includes("quacker") || n.includes("duck") || n.includes("eagle") || n.includes("cuckoo") || n.includes("bernie")) {
      return {
        archetype: "duck",
        primaryColor: "#facc15",
        secondaryColor: "#fef08a",
        accentColor: "#f97316",
        eyeColor: "#0f172a",
        badgeIcon: "Bird",
      };
    }
    if (n.includes("butch") || n.includes("toodles") || n.includes("lightning") || n.includes("meathead") || n.includes("topsy") || n.includes("toots") || n.includes("cat") || n.includes("misty") || n.includes("clyde") || n.includes("kyle") || n.includes("mechano")) {
      const catColor = n.includes("toodles") ? "#f8fafc" : n.includes("lightning") ? "#ea580c" : n.includes("meathead") ? "#78350f" : "#1e293b";
      return {
        archetype: "cat",
        primaryColor: catColor,
        secondaryColor: "#cbd5e1",
        accentColor: n.includes("toodles") ? "#ec4899" : "#f59e0b",
        eyeColor: "#fde047",
        badgeIcon: "Cat",
        hasWhiskers: true,
        hasCrownOrHat: n.includes("toodles") ? "bow" : n.includes("king") ? "tophat" : "none",
      };
    }
    if (n.includes("barney bear")) {
      return {
        archetype: "bear",
        primaryColor: "#78350f",
        secondaryColor: "#d97706",
        accentColor: "#f59e0b",
        eyeColor: "#0f172a",
        badgeIcon: "Bear",
      };
    }
    if (n.includes("witch") || n.includes("hildie") || n.includes("beatie")) {
      return {
        archetype: "witch",
        primaryColor: "#7c3aed",
        secondaryColor: "#c4b5fd",
        accentColor: "#f59e0b",
        eyeColor: "#22c55e",
        badgeIcon: "Wand",
        hasCrownOrHat: "wizard",
      };
    }
    return {
      archetype: "human",
      primaryColor: "#f59e0b",
      secondaryColor: "#fed7aa",
      accentColor: "#1e293b",
      eyeColor: "#0f172a",
      badgeIcon: "User",
      hasCrownOrHat: n.includes("chef") ? "tophat" : "none",
    };
  }

  // 2. BEN 10
  if (franchise === "Ben 10") {
    if (n.includes("ben tennyson") || n.includes("ben 10,000") || n.includes("ken tennyson") || n.includes("ultimate ben")) {
      return {
        archetype: "human",
        primaryColor: "#16a34a",
        secondaryColor: "#fde68a",
        accentColor: "#22c55e",
        eyeColor: "#16a34a",
        badgeIcon: "Watch",
        hasCrownOrHat: "omni_badge",
        hasCapeOrAura: n.includes("10,000") || isUltimate,
        isUltimate,
      };
    }
    if (n.includes("gwen") || n.includes("verdona") || n.includes("charmcaster")) {
      return {
        archetype: "human",
        primaryColor: n.includes("charmcaster") ? "#9333ea" : "#ec4899",
        secondaryColor: "#fbcfe8",
        accentColor: "#d946ef",
        eyeColor: "#22c55e",
        badgeIcon: "Sparkles",
        hasCapeOrAura: true,
        isAntagonist,
      };
    }
    if (n.includes("kevin") || n.includes("antitrix")) {
      return {
        archetype: "human",
        primaryColor: "#1e293b",
        secondaryColor: "#94a3b8",
        accentColor: n.includes("antitrix") ? "#ef4444" : "#10b981",
        eyeColor: "#334155",
        badgeIcon: "Wrench",
        hasCrownOrHat: "omni_badge",
      };
    }
    if (n.includes("heatblast") || n.includes("swampfire") || n.includes("nrg")) {
      return { archetype: "alien_fire", primaryColor: "#ea580c", secondaryColor: "#facc15", accentColor: "#22c55e", eyeColor: "#fef08a", badgeIcon: "Flame", isUltimate, hasCapeOrAura: isUltimate };
    }
    if (n.includes("diamondhead") || n.includes("chromastone")) {
      return { archetype: "alien_crystal", primaryColor: "#06b6d4", secondaryColor: "#0f172a", accentColor: "#22c55e", eyeColor: "#a5f3fc", badgeIcon: "Gem", isUltimate, hasCapeOrAura: isUltimate };
    }
    if (n.includes("xlr8") || n.includes("fasttrack") || n.includes("jetray") || n.includes("astrodactyl")) {
      return { archetype: "alien_speed", primaryColor: "#0284c7", secondaryColor: "#0f172a", accentColor: "#22c55e", eyeColor: "#4ade80", badgeIcon: "Zap", hasCrownOrHat: "helmet", isUltimate };
    }
    if (n.includes("grey matter") || n.includes("brainstorm") || n.includes("azmuth") || n.includes("blukic") || n.includes("driba") || n.includes("psychobos") || n.includes("albedo")) {
      return { archetype: "alien_brain", primaryColor: n.includes("albedo") ? "#dc2626" : "#64748b", secondaryColor: "#cbd5e1", accentColor: n.includes("albedo") ? "#ef4444" : "#22c55e", eyeColor: n.includes("albedo") ? "#f87171" : "#4ade80", badgeIcon: "Cpu", isUltimate };
    }
    if (n.includes("four arms") || n.includes("humungousaur") || n.includes("rath") || n.includes("way big") || n.includes("atomix") || n.includes("armodrillo")) {
      return { archetype: "alien_titan", primaryColor: n.includes("humungousaur") ? "#92400e" : "#dc2626", secondaryColor: "#0f172a", accentColor: "#22c55e", eyeColor: "#fde047", badgeIcon: "Shield", isUltimate, hasCapeOrAura: isUltimate };
    }
    if (n.includes("upgrade") || n.includes("nanomech") || n.includes("malware") || n.includes("jury rigg")) {
      return { archetype: "alien_tech", primaryColor: n.includes("malware") ? "#991b1b" : "#15803d", secondaryColor: "#090d16", accentColor: n.includes("malware") ? "#ef4444" : "#4ade80", eyeColor: "#86efac", badgeIcon: "Bot", isUltimate };
    }
    if (n.includes("ghostfreak") || n.includes("zs'skayr") || n.includes("whampire") || n.includes("toepick")) {
      return { archetype: "alien_ghost", primaryColor: "#475569", secondaryColor: "#1e1b4b", accentColor: "#a855f7", eyeColor: "#e879f9", badgeIcon: "Ghost", hasCapeOrAura: true, isUltimate };
    }
    if (n.includes("big chill") || n.includes("arctiguana") || n.includes("water hazard") || n.includes("overflow") || n.includes("ripjaws")) {
      return { archetype: "alien_ice", primaryColor: "#2563eb", secondaryColor: "#0f172a", accentColor: isUltimate ? "#ef4444" : "#60a5fa", eyeColor: "#4ade80", badgeIcon: "Snowflake", isUltimate };
    }
    if (n.includes("clockwork") || n.includes("paradox") || n.includes("maltruant") || n.includes("eon")) {
      return { archetype: "alien_clock", primaryColor: "#d97706", secondaryColor: "#1e293b", accentColor: "#4ade80", eyeColor: "#86efac", badgeIcon: "Clock", isUltimate };
    }
    if (n.includes("alien x")) {
      return { archetype: "alien_cosmic", primaryColor: "#090d16", secondaryColor: "#4338ca", accentColor: "#22c55e", eyeColor: "#ffffff", badgeIcon: "Sparkles", hasCapeOrAura: true };
    }
    if (n.includes("feedback") || n.includes("buzzshock") || n.includes("ampfibian") || n.includes("shocksquatch") || n.includes("shock rock")) {
      return { archetype: "alien_electric", primaryColor: "#2563eb", secondaryColor: "#0f172a", accentColor: "#facc15", eyeColor: "#4ade80", badgeIcon: "Zap", isUltimate };
    }
    if (n.includes("wildmutt") || n.includes("blitzwolfer") || n.includes("spidermonkey") || n.includes("kickin hawk")) {
      return { archetype: "alien_beast", primaryColor: "#c2410c", secondaryColor: "#431407", accentColor: "#22c55e", eyeColor: "#facc15", badgeIcon: "PawPrint", isUltimate };
    }
    // Deterministic alien palette for all remaining Omnitrix aliens & villains
    const seed = hashSeed(characterName);
    const pal = ALIEN_PALETTES[seed % ALIEN_PALETTES.length];
    return {
      archetype: isAntagonist ? "demon" : pal.kind,
      primaryColor: isAntagonist ? "#7f1d1d" : pal.p,
      secondaryColor: pal.s,
      accentColor: isAntagonist ? "#ef4444" : pal.a,
      eyeColor: pal.e,
      badgeIcon: "Cpu",
      hasHorns: isAntagonist,
      hasCrownOrHat: isUltimate ? "omni_badge" : "none",
      isUltimate,
      isAntagonist,
    };
  }

  // 3. JACKIE CHAN ADVENTURES
  if (franchise === "Jackie Chan Adventures") {
    if (n.includes("jackie")) {
      return { archetype: "human", primaryColor: "#2563eb", secondaryColor: "#fde68a", accentColor: "#dc2626", eyeColor: "#0f172a", badgeIcon: "Compass", hasCrownOrHat: "bandanna" };
    }
    if (n.includes("jade")) {
      return { archetype: "human", primaryColor: "#f97316", secondaryColor: "#fde68a", accentColor: "#ef4444", eyeColor: "#0f172a", badgeIcon: "Sparkles" };
    }
    if (n.includes("uncle")) {
      return { archetype: "witch", primaryColor: "#78350f", secondaryColor: "#f8fafc", accentColor: "#dc2626", eyeColor: "#0f172a", badgeIcon: "Scroll", hasCrownOrHat: "none", hasWhiskers: true };
    }
    if (n.includes("tohru")) {
      return { archetype: "human", primaryColor: "#334155", secondaryColor: "#fde68a", accentColor: "#dc2626", eyeColor: "#0f172a", badgeIcon: "Shield" };
    }
    if (n.includes("el toro")) {
      return { archetype: "human", primaryColor: "#dc2626", secondaryColor: "#facc15", accentColor: "#16a34a", eyeColor: "#0f172a", badgeIcon: "Trophy", hasCrownOrHat: "luchador" };
    }
    if (n.includes("shendu") || n.includes("drago") || n.includes("demon") || n.includes("po kong") || n.includes("xiao fung") || n.includes("tchang zu") || n.includes("tso lan") || n.includes("dai gui") || n.includes("hsi wu") || n.includes("bai tza")) {
      return { archetype: "demon", primaryColor: "#991b1b", secondaryColor: "#f59e0b", accentColor: "#ef4444", eyeColor: "#fde047", badgeIcon: "Flame", hasHorns: true, isAntagonist: true };
    }
    if (n.includes("tarakudo") || n.includes("ikazuki") || n.includes("khan") || n.includes("oni") || n.includes("rairakku") || n.includes("murasaki") || n.includes("kiiro") || n.includes("midori") || n.includes("orenji") || n.includes("kuro") || n.includes("mosugur") || n.includes("aka")) {
      return { archetype: "oni", primaryColor: "#1e1b4b", secondaryColor: "#dc2626", accentColor: "#a855f7", eyeColor: "#ef4444", badgeIcon: "ShieldAlert", hasHorns: true, isAntagonist: true };
    }
    return {
      archetype: isAntagonist ? "oni" : "human",
      primaryColor: isAntagonist ? "#7f1d1d" : "#b91c1c",
      secondaryColor: "#fde68a",
      accentColor: "#f59e0b",
      eyeColor: "#0f172a",
      badgeIcon: "Shield",
      hasHorns: isAntagonist,
      isAntagonist,
    };
  }

  // 4. MARVEL
  if (franchise === "Marvel") {
    if (n.includes("iron man")) return { archetype: "hero_armor", primaryColor: "#dc2626", secondaryColor: "#facc15", accentColor: "#38bdf8", eyeColor: "#bae6fd", badgeIcon: "Cpu", hasCrownOrHat: "helmet" };
    if (n.includes("captain america")) return { archetype: "hero_shield", primaryColor: "#1d4ed8", secondaryColor: "#f8fafc", accentColor: "#dc2626", eyeColor: "#38bdf8", badgeIcon: "Shield", hasCrownOrHat: "helmet" };
    if (n.includes("spider-man")) return { archetype: "hero_spider", primaryColor: "#e11d48", secondaryColor: "#1d4ed8", accentColor: "#f8fafc", eyeColor: "#ffffff", badgeIcon: "Target", hasCrownOrHat: "helmet" };
    if (n.includes("doctor strange")) return { archetype: "hero_mystic", primaryColor: "#7c3aed", secondaryColor: "#dc2626", accentColor: "#f59e0b", eyeColor: "#38bdf8", badgeIcon: "Sparkles", hasCapeOrAura: true };
    if (n.includes("black panther")) return { archetype: "hero_panther", primaryColor: "#1e1b4b", secondaryColor: "#a855f7", accentColor: "#c084fc", eyeColor: "#e9d5ff", badgeIcon: "Shield" };
    if (n.includes("hulk")) return { archetype: "hero_hulk", primaryColor: "#16a34a", secondaryColor: "#7c3aed", accentColor: "#4ade80", eyeColor: "#bbf7d0", badgeIcon: "Zap" };
    if (n.includes("thor")) return { archetype: "hero_thunder", primaryColor: "#334155", secondaryColor: "#dc2626", accentColor: "#38bdf8", eyeColor: "#7dd3fc", badgeIcon: "Zap", hasCrownOrHat: "helmet", hasCapeOrAura: true };
  }

  // 5. MICKEY MOUSE AND FRIENDS
  if (franchise === "Mickey Mouse and Friends") {
    if (n.includes("mickey")) return { archetype: "mickey", primaryColor: "#0f172a", secondaryColor: "#fde68a", accentColor: "#dc2626", eyeColor: "#0f172a", badgeIcon: "Sparkles" };
    if (n.includes("minnie")) return { archetype: "minnie", primaryColor: "#0f172a", secondaryColor: "#fde68a", accentColor: "#ec4899", eyeColor: "#0f172a", badgeIcon: "Heart", hasCrownOrHat: "bow" };
    if (n.includes("donald")) return { archetype: "donald", primaryColor: "#f8fafc", secondaryColor: "#2563eb", accentColor: "#f97316", eyeColor: "#0f172a", badgeIcon: "Bell", hasCrownOrHat: "sailor" };
    if (n.includes("goofy")) return { archetype: "goofy", primaryColor: "#1e293b", secondaryColor: "#fde68a", accentColor: "#22c55e", eyeColor: "#0f172a", badgeIcon: "HelpCircle", hasCrownOrHat: "tophat" };
    if (n.includes("pluto")) return { archetype: "pluto", primaryColor: "#eab308", secondaryColor: "#0f172a", accentColor: "#16a34a", eyeColor: "#0f172a", badgeIcon: "Dog" };
  }

  // 6. PINK PANTHER
  if (franchise === "Pink Panther") {
    if (n.includes("pink panther")) return { archetype: "pink_panther", primaryColor: "#f472b6", secondaryColor: "#fbcfe8", accentColor: "#f43f5e", eyeColor: "#fde047", badgeIcon: "TrendingUp", hasWhiskers: true };
    return { archetype: "inspector", primaryColor: "#94a3b8", secondaryColor: "#fde68a", accentColor: "#f43f5e", eyeColor: "#0f172a", badgeIcon: "Search", hasCrownOrHat: "tophat", hasWhiskers: true };
  }

  // 7. POKÉMON
  if (franchise === "Pokémon") {
    if (n.includes("pikachu")) return { archetype: "pikachu", primaryColor: "#facc15", secondaryColor: "#ef4444", accentColor: "#ca8a04", eyeColor: "#0f172a", badgeIcon: "Zap" };
    if (n.includes("eevee")) return { archetype: "eevee", primaryColor: "#b45309", secondaryColor: "#fef3c7", accentColor: "#f59e0b", eyeColor: "#451a03", badgeIcon: "Sparkles" };
    if (n.includes("charizard")) return { archetype: "charizard", primaryColor: "#ea580c", secondaryColor: "#fef08a", accentColor: "#0d9488", eyeColor: "#38bdf8", badgeIcon: "Flame", hasHorns: true };
    if (n.includes("bulbasaur")) return { archetype: "bulbasaur", primaryColor: "#14b8a6", secondaryColor: "#16a34a", accentColor: "#4ade80", eyeColor: "#dc2626", badgeIcon: "Leaf" };
    if (n.includes("squirtle")) return { archetype: "squirtle", primaryColor: "#38bdf8", secondaryColor: "#fde68a", accentColor: "#0284c7", eyeColor: "#7f1d1d", badgeIcon: "Droplets" };
    if (n.includes("jigglypuff")) return { archetype: "jigglypuff", primaryColor: "#f9a8d4", secondaryColor: "#fce7f3", accentColor: "#ec4899", eyeColor: "#06b6d4", badgeIcon: "Music" };
    if (n.includes("lucario")) return { archetype: "lucario", primaryColor: "#2563eb", secondaryColor: "#1e293b", accentColor: "#38bdf8", eyeColor: "#ef4444", badgeIcon: "Users" };
    if (n.includes("snorlax")) return { archetype: "snorlax", primaryColor: "#0f766e", secondaryColor: "#fef3c7", accentColor: "#14b8a6", eyeColor: "#0f172a", badgeIcon: "Moon" };
  }

  // 8. ALADDIN
  if (franchise === "Aladdin") {
    if (n.includes("genie")) return { archetype: "genie", primaryColor: "#06b6d4", secondaryColor: "#eab308", accentColor: "#22d3ee", eyeColor: "#ffffff", badgeIcon: "Sparkles", hasCapeOrAura: true };
    if (n.includes("carpet")) return { archetype: "carpet", primaryColor: "#6366f1", secondaryColor: "#facc15", accentColor: "#dc2626", eyeColor: "#fde047", badgeIcon: "BookOpen" };
    if (n.includes("abu")) return { archetype: "monkey", primaryColor: "#78350f", secondaryColor: "#fde68a", accentColor: "#dc2626", eyeColor: "#0f172a", badgeIcon: "Smile", hasCrownOrHat: "fez" };
    if (n.includes("jasmine")) return { archetype: "royal", primaryColor: "#0d9488", secondaryColor: "#fde68a", accentColor: "#facc15", eyeColor: "#0f172a", badgeIcon: "Crown", hasCrownOrHat: "bow" };
    return { archetype: "human", primaryColor: "#7c3aed", secondaryColor: "#fde68a", accentColor: "#dc2626", eyeColor: "#0f172a", badgeIcon: "Sparkles", hasCrownOrHat: "fez" };
  }

  // 9. SINBAD
  if (franchise.includes("Sinbad")) {
    if (n.includes("spike")) return { archetype: "bulldog", primaryColor: "#92400e", secondaryColor: "#fde68a", accentColor: "#0ea5e9", eyeColor: "#0f172a", badgeIcon: "Dog" };
    if (n.includes("eris")) return { archetype: "demon", primaryColor: "#4c1d95", secondaryColor: "#c084fc", accentColor: "#f43f5e", eyeColor: "#e879f9", badgeIcon: "Sparkles", hasCapeOrAura: true, isAntagonist: true };
    if (n.includes("marina") || n.includes("proteus")) return { archetype: "royal", primaryColor: "#0284c7", secondaryColor: "#fde68a", accentColor: "#facc15", eyeColor: "#0f172a", badgeIcon: "Compass" };
    return { archetype: "pirate", primaryColor: "#0ea5e9", secondaryColor: "#fde68a", accentColor: "#f59e0b", eyeColor: "#0f172a", badgeIcon: "Compass", hasCrownOrHat: "bandanna" };
  }

  return {
    archetype: "human",
    primaryColor: "#6366f1",
    secondaryColor: "#e2e8f0",
    accentColor: "#22d3ee",
    eyeColor: "#0f172a",
    badgeIcon: "Bot",
  };
}
