"use client";

import React, { useId } from "react";
import { motion } from "framer-motion";
import { AnimationStateId } from "./types";
import { CharacterVisualSpec, resolveCharacterVisualSpec } from "./characterVisualSpecs";

interface VisualProps {
  characterName: string;
  franchise: string;
  state: AnimationStateId;
  size?: "sm" | "md" | "lg" | "xl";
  reducedMotion?: boolean;
  isUltimate?: boolean;
  isAntagonist?: boolean;
}

function CharacterBackdropAndTail({
  spec,
  characterName,
  state,
  reducedMotion,
}: {
  spec: CharacterVisualSpec;
  characterName: string;
  state: AnimationStateId;
  reducedMotion: boolean;
}) {
  const n = characterName.toLowerCase();
  const tailWag = !reducedMotion && state !== "inactive";

  return (
    <g>
      {/* Dynamic Cartoon Tails / Capes / Wings */}
      {(spec.archetype === "cat" || spec.archetype === "pink_panther") && (
        <motion.g
          animate={tailWag ? { rotate: [-5, 7, -5] } : { rotate: 0 }}
          transition={{ duration: 1.8, repeat: tailWag ? Infinity : 0, ease: "easeInOut" }}
          style={{ transformOrigin: "68px 82px" }}
        >
          <path
            d="M68,82 Q92,78 90,54 Q88,44 82,48"
            fill="none"
            stroke={spec.primaryColor}
            strokeWidth="6"
            strokeLinecap="round"
          />
        </motion.g>
      )}
      {spec.archetype === "mouse" && (
        <motion.path
          d="M70,84 Q90,85 88,67 Q86,58 79,63"
          fill="none"
          stroke="#f472b6"
          strokeWidth="3.2"
          strokeLinecap="round"
          animate={tailWag ? { rotate: [-6, 6, -6] } : {}}
          transition={{ duration: 1.5, repeat: Infinity }}
          style={{ transformOrigin: "70px 84px" }}
        />
      )}
      {spec.archetype === "pikachu" && (
        <motion.polygon
          points="66,82 78,72 74,66 88,52 94,58 81,70 85,76 70,86"
          fill="#facc15"
          stroke="#0f172a"
          strokeWidth="2"
          strokeLinejoin="round"
          animate={tailWag ? { rotate: [-5, 7, -5] } : {}}
          transition={{ duration: 0.9, repeat: Infinity }}
          style={{ transformOrigin: "68px 82px" }}
        />
      )}
      {spec.archetype === "eevee" && (
        <motion.path
          d="M68,84 Q94,76 92,52 Q84,42 74,56 Q69,66 68,84 Z"
          fill="#b45309"
          stroke="#0f172a"
          strokeWidth="2"
          animate={tailWag ? { rotate: [-4, 6, -4] } : {}}
          transition={{ duration: 1.3, repeat: Infinity }}
          style={{ transformOrigin: "68px 84px" }}
        />
      )}
      {(spec.hasCapeOrAura || spec.archetype === "hero_mystic" || spec.archetype === "hero_thunder") && (
        <motion.path
          d="M25,68 L14,94 L86,94 L75,68 Z"
          fill={spec.archetype === "hero_mystic" || spec.archetype === "hero_thunder" ? "#dc2626" : spec.accentColor}
          opacity="0.88"
          stroke="#0f172a"
          strokeWidth="2"
          strokeLinejoin="round"
          animate={tailWag ? { scaleX: [1, 1.04, 1] } : {}}
          transition={{ duration: 2, repeat: Infinity }}
          style={{ transformOrigin: "50px 70px" }}
        />
      )}
      {spec.archetype === "genie" && (
        <motion.path
          d="M36,76 Q26,88 45,94 Q65,98 76,84 Q64,86 58,76 Z"
          fill="#06b6d4"
          stroke="#0f172a"
          strokeWidth="2"
          animate={tailWag ? { scale: [1, 1.05, 1] } : {}}
          transition={{ duration: 1.6, repeat: Infinity }}
          style={{ transformOrigin: "50px 85px" }}
        />
      )}
      {n.includes("charizard") && (
        <g>
          <polygon points="22,66 4,40 28,52" fill="#0d9488" stroke="#0f172a" strokeWidth="2" />
          <polygon points="78,66 96,40 72,52" fill="#0d9488" stroke="#0f172a" strokeWidth="2" />
        </g>
      )}
    </g>
  );
}

function HairAndHeadgear({
  spec,
  characterName,
  state,
  reducedMotion,
}: {
  spec: CharacterVisualSpec;
  characterName: string;
  state: AnimationStateId;
  reducedMotion: boolean;
}) {
  const n = characterName.toLowerCase();
  const bounce = !reducedMotion && (state === "celebration" || state === "welcome" || state === "discovering");

  // Specific iconic hair/headgear for human & hero characters
  if (n.includes("ben tennyson") || n.includes("ben 10,000") || n.includes("ken tennyson")) {
    return (
      <g>
        {/* Spiky brown Ben 10 hair */}
        <path d="M25,40 Q22,22 36,24 L42,14 L50,22 L59,13 L64,24 Q78,22 75,40 Q64,28 50,30 Q36,28 25,40 Z" fill="#78350f" stroke="#0f172a" strokeWidth="2.2" strokeLinejoin="round" />
        {/* Omnitrix Emblem */}
        <g transform="translate(76,75)">
          <circle cx="0" cy="0" r="8" fill="#0f172a" stroke="#22c55e" strokeWidth="2" />
          <polygon points="-4,-5 4,-5 0,0 4,5 -4,5 0,0" fill="#22c55e" />
        </g>
      </g>
    );
  }
  if (n.includes("gwen")) {
    return (
      <g>
        <path d="M24,44 Q22,20 50,19 Q78,20 76,44 Q78,60 72,62 Q71,36 50,32 Q29,36 28,62 Q22,60 24,44 Z" fill="#ea580c" stroke="#0f172a" strokeWidth="2.2" />
        <rect x="44" y="23" width="10" height="4" rx="2" fill="#38bdf8" stroke="#0f172a" strokeWidth="1.2" />
      </g>
    );
  }
  if (n.includes("jackie")) {
    return (
      <path d="M25,42 Q24,18 50,18 Q76,18 75,42 Q66,30 50,31 Q34,30 25,42 Z" fill="#1e293b" stroke="#0f172a" strokeWidth="2.2" />
    );
  }
  if (n.includes("jade")) {
    return (
      <path d="M24,45 Q22,19 50,19 Q78,19 76,45 L79,55 L69,48 Q62,31 50,31 Q38,31 31,48 L21,55 Z" fill="#0f172a" stroke="#0f172a" strokeWidth="2.2" strokeLinejoin="round" />
    );
  }
  if (n.includes("uncle")) {
    return (
      <g>
        <path d="M29,33 Q50,17 71,33 Z" fill="#1e293b" stroke="#0f172a" strokeWidth="2" />
        <circle cx="50" cy="19" r="3.5" fill="#dc2626" stroke="#0f172a" strokeWidth="1.5" />
      </g>
    );
  }
  if (n.includes("sinbad")) {
    return (
      <g>
        <path d="M25,41 Q24,18 50,18 Q76,18 75,41 Q64,30 50,32 Q36,30 25,41 Z" fill="#451a03" stroke="#0f172a" strokeWidth="2" />
        <path d="M25,35 Q50,24 75,35 L77,30 Q50,19 23,30 Z" fill="#0284c7" stroke="#0f172a" strokeWidth="1.8" />
        <circle cx="24" cy="56" r="3" fill="none" stroke="#facc15" strokeWidth="2" />
      </g>
    );
  }

  switch (spec.archetype) {
    case "cat":
    case "pink_panther":
    case "hero_panther":
      return (
        <motion.g
          animate={bounce ? { rotate: [-4, 4, -4] } : {}}
          transition={{ duration: 0.7, repeat: bounce ? Infinity : 0 }}
          style={{ transformOrigin: "50px 42px" }}
        >
          <polygon points="23,41 17,11 40,28" fill={spec.primaryColor} stroke="#0f172a" strokeWidth="2.4" strokeLinejoin="round" />
          <polygon points="77,41 83,11 60,28" fill={spec.primaryColor} stroke="#0f172a" strokeWidth="2.4" strokeLinejoin="round" />
          <polygon points="25,36 21,18 35,28" fill={spec.archetype === "pink_panther" ? "#f9a8d4" : "#fda4af"} />
          <polygon points="75,36 79,18 65,28" fill={spec.archetype === "pink_panther" ? "#f9a8d4" : "#fda4af"} />
          {spec.archetype === "cat" && (
            <path d="M44,26 L48,17 L51,24 L55,18 L56,26" fill={spec.primaryColor} stroke="#0f172a" strokeWidth="1.8" strokeLinejoin="round" />
          )}
        </motion.g>
      );

    case "mouse":
    case "mickey":
    case "minnie":
      return (
        <motion.g
          animate={bounce ? { scale: [1, 1.08, 1] } : {}}
          transition={{ duration: 0.65, repeat: bounce ? Infinity : 0 }}
          style={{ transformOrigin: "50px 45px" }}
        >
          <circle cx="23" cy="23" r="14.5" fill={spec.primaryColor} stroke="#0f172a" strokeWidth="2.4" />
          <circle cx="77" cy="23" r="14.5" fill={spec.primaryColor} stroke="#0f172a" strokeWidth="2.4" />
          {spec.archetype === "mouse" && (
            <>
              <circle cx="23" cy="23" r="9" fill="#fda4af" />
              <circle cx="77" cy="23" r="9" fill="#fda4af" />
            </>
          )}
          {spec.hasCrownOrHat === "bow" && (
            <g transform="translate(50,18)">
              <polygon points="-15,-8 0,0 -15,8" fill={spec.accentColor} stroke="#0f172a" strokeWidth="1.8" strokeLinejoin="round" />
              <polygon points="15,-8 0,0 15,8" fill={spec.accentColor} stroke="#0f172a" strokeWidth="1.8" strokeLinejoin="round" />
              <circle cx="0" cy="0" r="4.5" fill={spec.accentColor} stroke="#0f172a" strokeWidth="1.8" />
            </g>
          )}
        </motion.g>
      );

    case "pikachu":
    case "eevee":
    case "lucario":
      return (
        <motion.g
          animate={bounce ? { rotate: [-5, 5, -5] } : {}}
          transition={{ duration: 0.55, repeat: bounce ? Infinity : 0 }}
          style={{ transformOrigin: "50px 42px" }}
        >
          <path d="M26,38 L12,7 L39,25 Z" fill={spec.primaryColor} stroke="#0f172a" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M74,38 L88,7 L61,25 Z" fill={spec.primaryColor} stroke="#0f172a" strokeWidth="2.4" strokeLinejoin="round" />
          {spec.archetype === "pikachu" && (
            <>
              <polygon points="16,17 12,7 24,15" fill="#0f172a" />
              <polygon points="84,17 88,7 76,15" fill="#0f172a" />
            </>
          )}
        </motion.g>
      );

    case "bulldog":
    case "goofy":
    case "pluto":
      return (
        <g>
          <ellipse cx="19" cy="49" rx="7.5" ry="18" transform="rotate(14 19 49)" fill="#1e293b" stroke="#0f172a" strokeWidth="2.2" />
          <ellipse cx="81" cy="49" rx="7.5" ry="18" transform="rotate(-14 81 49)" fill="#1e293b" stroke="#0f172a" strokeWidth="2.2" />
          {spec.hasCrownOrHat === "tophat" && (
            <g transform="translate(50,18)">
              <rect x="-12" y="-12" width="24" height="15" rx="4" fill="#22c55e" stroke="#0f172a" strokeWidth="2" />
              <ellipse cx="0" cy="4" rx="18" ry="4" fill="#22c55e" stroke="#0f172a" strokeWidth="2" />
            </g>
          )}
        </g>
      );

    case "donald":
    case "duck":
      return spec.hasCrownOrHat === "sailor" ? (
        <g transform="translate(50,21)">
          <path d="M-16,4 Q0,-12 16,4 Z" fill="#2563eb" stroke="#0f172a" strokeWidth="2" />
          <rect x="-17" y="2" width="34" height="5" rx="2" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.6" />
        </g>
      ) : (
        <path d="M43,25 Q50,12 58,23" fill="none" stroke={spec.primaryColor} strokeWidth="4" strokeLinecap="round" />
      );

    case "bulbasaur":
      return (
        <g>
          <path d="M34,29 Q50,4 66,29 Z" fill="#16a34a" stroke="#0f172a" strokeWidth="2.4" />
          <path d="M43,26 Q50,10 57,26" fill="none" stroke="#4ade80" strokeWidth="2.5" />
          <polygon points="24,36 21,20 35,29" fill={spec.primaryColor} stroke="#0f172a" strokeWidth="2" />
          <polygon points="76,36 79,20 65,29" fill={spec.primaryColor} stroke="#0f172a" strokeWidth="2" />
        </g>
      );

    case "charizard":
    case "demon":
    case "oni":
      return (
        <g>
          <path d="M30,30 L15,9 L38,23 Z" fill={spec.secondaryColor} stroke="#0f172a" strokeWidth="2.2" />
          <path d="M70,30 L85,9 L62,23 Z" fill={spec.secondaryColor} stroke="#0f172a" strokeWidth="2.2" />
        </g>
      );

    case "genie":
      return (
        <g>
          <path d="M45,24 Q50,6 57,14 Q52,18 52,25" fill="#0f172a" stroke="#eab308" strokeWidth="1.8" />
          <circle cx="50" cy="22" r="3.5" fill="#eab308" stroke="#0f172a" strokeWidth="1.2" />
        </g>
      );

    case "alien_fire":
      return (
        <motion.path
          d="M28,36 Q32,12 42,22 Q50,3 58,22 Q68,12 72,36 Z"
          fill="#fde047"
          stroke="#ea580c"
          strokeWidth="2.2"
          animate={!reducedMotion ? { scaleY: [1, 1.14, 0.96, 1] } : {}}
          transition={{ duration: 0.85, repeat: Infinity }}
          style={{ transformOrigin: "50px 36px" }}
        />
      );

    case "alien_crystal":
      return (
        <g>
          <polygon points="34,26 42,7 50,24" fill="#67e8f9" stroke="#0f172a" strokeWidth="1.8" />
          <polygon points="50,24 58,5 66,26" fill="#22d3ee" stroke="#0f172a" strokeWidth="1.8" />
        </g>
      );

    case "hero_thunder":
      return (
        <g>
          <polygon points="22,36 9,15 28,28" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.8" />
          <polygon points="78,36 91,15 72,28" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.8" />
        </g>
      );

    default:
      return null;
  }
}

function CartoonFace({
  spec,
  characterName,
  state,
  reducedMotion,
}: {
  spec: CharacterVisualSpec;
  characterName: string;
  state: AnimationStateId;
  reducedMotion: boolean;
}) {
  const n = characterName.toLowerCase();
  const isSleep = state === "inactive" || spec.archetype === "snorlax";
  const isHappy = state === "celebration" || state === "success" || state === "welcome";
  const isAlert = state === "warning" || state === "error";
  const isThinking = state === "thinking" || state === "searching" || state === "processing";

  return (
    <g>
      {/* Rosy Cartoon Cheeks */}
      {(spec.archetype === "pikachu" || spec.archetype === "jigglypuff" || spec.archetype === "mouse" || spec.archetype === "minnie") && (
        <>
          <circle cx="29" cy="56" r={spec.archetype === "pikachu" ? 4.8 : 4} fill={spec.archetype === "pikachu" ? "#ef4444" : "#fb7185"} opacity="0.85" />
          <circle cx="71" cy="56" r={spec.archetype === "pikachu" ? 4.8 : 4} fill={spec.archetype === "pikachu" ? "#ef4444" : "#fb7185"} opacity="0.85" />
        </>
      )}

      {/* Eyes */}
      {isSleep ? (
        <g stroke="#0f172a" strokeWidth="2.6" fill="none" strokeLinecap="round">
          <path d="M32,46 Q38,51 44,46" />
          <path d="M56,46 Q62,51 68,46" />
        </g>
      ) : spec.archetype === "hero_spider" ? (
        <g>
          <path d="M28,39 Q38,38 46,48 Q35,52 28,39 Z" fill="#ffffff" stroke="#0f172a" strokeWidth="2.2" />
          <path d="M72,39 Q62,38 54,48 Q65,52 72,39 Z" fill="#ffffff" stroke="#0f172a" strokeWidth="2.2" />
        </g>
      ) : spec.archetype === "hero_armor" ? (
        <g>
          <polygon points="31,42 45,44 43,48 31,46" fill="#bae6fd" stroke="#0f172a" strokeWidth="1.2" />
          <polygon points="69,42 55,44 57,48 69,46" fill="#bae6fd" stroke="#0f172a" strokeWidth="1.2" />
        </g>
      ) : (
        <motion.g
          animate={!reducedMotion && state === "idle" ? { scaleY: [1, 1, 0.1, 1] } : {}}
          transition={{ duration: 3.4, repeat: Infinity, times: [0, 0.89, 0.94, 1] }}
          style={{ transformOrigin: "50px 45px" }}
        >
          <ellipse cx="38" cy="45" rx="6" ry={isThinking ? 4.5 : 7} fill="#ffffff" stroke="#0f172a" strokeWidth="2" />
          <ellipse cx="62" cy="45" rx="6" ry={isThinking ? 4.5 : 7} fill="#ffffff" stroke="#0f172a" strokeWidth="2" />
          <motion.g
            animate={!reducedMotion && state === "searching" ? { x: [-2.5, 2.5, -2.5] } : { x: 0 }}
            transition={{ duration: 1.1, repeat: !reducedMotion && state === "searching" ? Infinity : 0 }}
          >
            <circle cx="39" cy="45" r="3.2" fill={spec.eyeColor} />
            <circle cx="63" cy="45" r="3.2" fill={spec.eyeColor} />
            {/* Double glossy cartoon sparkle in eyes */}
            <circle cx="40.3" cy="43.3" r="1.2" fill="#ffffff" />
            <circle cx="64.3" cy="43.3" r="1.2" fill="#ffffff" />
            <circle cx="37.8" cy="46.5" r="0.6" fill="#ffffff" />
            <circle cx="61.8" cy="46.5" r="0.6" fill="#ffffff" />
          </motion.g>

          {/* Uncle Glasses */}
          {n.includes("uncle") && (
            <g fill="none" stroke="#facc15" strokeWidth="1.8">
              <circle cx="38" cy="45" r="8" />
              <circle cx="62" cy="45" r="8" />
              <line x1="46" y1="45" x2="54" y2="45" />
            </g>
          )}

          {/* Expressive Eyebrows */}
          {isAlert ? (
            <g stroke="#0f172a" strokeWidth="2.6" strokeLinecap="round">
              <line x1="30" y1="35" x2="44" y2="39" />
              <line x1="70" y1="35" x2="56" y2="39" />
            </g>
          ) : (
            <g stroke="#0f172a" strokeWidth="2" strokeLinecap="round">
              <path d="M31,36 Q38,33 44,36" fill="none" />
              <path d="M56,36 Q62,33 69,36" fill="none" />
            </g>
          )}
        </motion.g>
      )}

      {/* Nose / Bill / Whiskers / Mouth */}
      {spec.archetype === "donald" || spec.archetype === "duck" ? (
        <g>
          <ellipse cx="50" cy="59" rx="13.5" ry="6.5" fill="#f97316" stroke="#0f172a" strokeWidth="2.2" />
          <path d={isHappy ? "M40,59 Q50,65 60,59" : "M41,59 L59,59"} stroke="#0f172a" strokeWidth="1.8" fill="none" />
        </g>
      ) : (
        <g>
          {(spec.archetype === "cat" || spec.archetype === "mouse" || spec.archetype === "mickey" || spec.archetype === "minnie" || spec.archetype === "bulldog" || spec.archetype === "pink_panther" || spec.archetype === "pikachu" || spec.archetype === "eevee" || spec.archetype === "pluto" || spec.archetype === "goofy") && (
            <ellipse
              cx="50"
              cy="54"
              rx={spec.archetype === "bulldog" || spec.archetype === "pluto" ? 5.5 : 4.2}
              ry="3.1"
              fill={spec.archetype === "pink_panther" ? "#db2777" : spec.archetype === "mouse" ? "#ef4444" : "#0f172a"}
            />
          )}
          {spec.hasWhiskers && (
            <g stroke="#0f172a" strokeWidth="1.5" opacity="0.8">
              <line x1="16" y1="53" x2="32" y2="55" />
              <line x1="15" y1="58" x2="32" y2="58" />
              <line x1="68" y1="55" x2="84" y2="53" />
              <line x1="68" y1="58" x2="85" y2="58" />
            </g>
          )}
          {isHappy ? (
            <path d="M39,60 Q50,71 61,60 Z" fill="#ef4444" stroke="#0f172a" strokeWidth="2.2" strokeLinejoin="round" />
          ) : isAlert ? (
            <path d="M41,65 Q50,59 59,65" fill="none" stroke="#0f172a" strokeWidth="2.4" strokeLinecap="round" />
          ) : isThinking ? (
            <circle cx="52" cy="63" r="3" fill="none" stroke="#0f172a" strokeWidth="2" />
          ) : (
            <path d="M41,61 Q50,67 59,61" fill="none" stroke="#0f172a" strokeWidth="2.2" strokeLinecap="round" />
          )}
          {n.includes("uncle") && (
            <path d="M38,60 Q45,66 50,60 Q55,66 62,60" fill="none" stroke="#f8fafc" strokeWidth="3.8" strokeLinecap="round" />
          )}
          {spec.archetype === "genie" && (
            <path d="M46,69 Q50,78 54,69 Z" fill="#0f172a" />
          )}
        </g>
      )}
    </g>
  );
}

export function CharacterVisualIllustration({
  characterName,
  franchise,
  state,
  size = "md",
  reducedMotion = false,
  isUltimate = false,
  isAntagonist = false,
}: VisualProps) {
  const uid = useId().replace(/:/g, "");
  const spec = resolveCharacterVisualSpec(characterName, franchise, {
    isUltimate,
    isAntagonist,
  });

  const pxSize =
    size === "xl"
      ? 116
      : size === "lg"
      ? 74
      : size === "sm"
      ? 44
      : 58;

  const animMotion =
    reducedMotion || state === "inactive"
      ? {}
      : state === "celebration"
      ? { y: [0, -8, 0], rotate: [-4, 4, 0] }
      : state === "warning" || state === "error"
      ? { x: [-2.5, 2.5, -2.5, 2.5, 0] }
      : state === "welcome"
      ? { rotate: [0, -5, 5, 0], scale: [0.95, 1.06, 1] }
      : { y: [0, -3, 0] };

  const waveHand = !reducedMotion && (state === "welcome" || state === "celebration" || state === "assistance");

  return (
    <motion.svg
      width={pxSize}
      height={pxSize}
      viewBox="0 0 100 100"
      className="shrink-0 select-none overflow-visible drop-shadow-md"
      aria-label={`${characterName} animated cartoon character (${state})`}
      animate={animMotion}
      transition={{
        duration: state === "celebration" ? 0.75 : state === "idle" ? 2.5 : 1.3,
        repeat:
          state === "idle" ||
          state === "processing" ||
          state === "searching" ||
          state === "thinking" ||
          state === "celebration"
            ? Infinity
            : 0,
        ease: "easeInOut",
      }}
    >
      <defs>
        <radialGradient id={`bg-${uid}`} cx="38%" cy="32%" r="65%">
          <stop offset="0%" stopColor={spec.accentColor} stopOpacity="0.42" />
          <stop offset="100%" stopColor={spec.primaryColor} stopOpacity="0.08" />
        </radialGradient>
        <linearGradient id={`head-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={spec.primaryColor} />
          <stop offset="100%" stopColor={spec.primaryColor} stopOpacity="0.82" />
        </linearGradient>
      </defs>

      {/* Ambient Cartoon Aura Ring */}
      <circle
        cx="50"
        cy="52"
        r={spec.isUltimate ? 46 : 43}
        fill={`url(#bg-${uid})`}
        stroke={spec.isUltimate ? "#a855f7" : spec.accentColor}
        strokeOpacity={spec.isUltimate ? 0.85 : 0.4}
        strokeWidth={spec.isUltimate ? 2.6 : 1.6}
      />

      {/* Tail / Cape / Wings behind torso */}
      <CharacterBackdropAndTail
        spec={spec}
        characterName={characterName}
        state={state}
        reducedMotion={reducedMotion}
      />

      {/* Torso / Costume */}
      <path
        d="M27,89 Q32,68 50,68 Q68,68 73,89 Z"
        fill={spec.secondaryColor}
        stroke="#0f172a"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />

      {/* Iconic Costume Accents */}
      {spec.archetype === "mickey" && (
        <g>
          <path d="M31,89 L69,89 L66,77 L34,77 Z" fill="#dc2626" stroke="#0f172a" strokeWidth="1.8" />
          <circle cx="44" cy="83" r="2.2" fill="#facc15" />
          <circle cx="56" cy="83" r="2.2" fill="#facc15" />
        </g>
      )}
      {spec.archetype === "hero_armor" && (
        <circle cx="50" cy="80" r="5.5" fill="#bae6fd" stroke="#0f172a" strokeWidth="1.8" />
      )}
      {spec.archetype === "hero_shield" && (
        <g transform="translate(24,78)">
          <circle cx="0" cy="0" r="11" fill="#dc2626" stroke="#f8fafc" strokeWidth="2.5" />
          <circle cx="0" cy="0" r="5.5" fill="#1d4ed8" />
        </g>
      )}
      {franchise === "Ben 10" && (
        <circle cx="50" cy="79" r="5" fill="#0f172a" stroke="#22c55e" strokeWidth="2" />
      )}

      {/* Animated Waving / Action Hands */}
      <motion.g
        animate={waveHand ? { y: [0, -12, 0] } : { y: 0 }}
        transition={{ duration: 0.75, repeat: waveHand ? Infinity : 0 }}
      >
        <circle cx="22" cy="78" r="5.5" fill="#f8fafc" stroke="#0f172a" strokeWidth="2" />
      </motion.g>
      <motion.g
        animate={waveHand ? { y: [0, -15, 0] } : { y: 0 }}
        transition={{ duration: 0.75, repeat: waveHand ? Infinity : 0, delay: 0.15 }}
      >
        <circle cx="78" cy="78" r="5.5" fill="#f8fafc" stroke="#0f172a" strokeWidth="2" />
      </motion.g>

      {/* Ears / Horns / Hats / Hair */}
      <HairAndHeadgear
        spec={spec}
        characterName={characterName}
        state={state}
        reducedMotion={reducedMotion}
      />

      {/* Head */}
      {spec.archetype === "carpet" ? (
        <rect
          x="23"
          y="25"
          width="54"
          height="46"
          rx="10"
          fill={`url(#head-${uid})`}
          stroke={spec.secondaryColor}
          strokeWidth="3"
        />
      ) : (
        <ellipse
          cx="50"
          cy="49"
          rx={spec.archetype === "bulldog" || spec.archetype === "snorlax" ? 27 : 24.5}
          ry={spec.archetype === "pink_panther" ? 26.5 : 23.5}
          fill={`url(#head-${uid})`}
          stroke="#0f172a"
          strokeWidth="2.4"
        />
      )}

      {/* Inner Face Muzzles & Masks */}
      {(spec.archetype === "mickey" || spec.archetype === "minnie" || spec.archetype === "monkey" || spec.archetype === "goofy") && (
        <path
          d="M32,48 Q34,35 45,38 Q50,41 55,38 Q66,35 68,48 Q68,67 50,68 Q32,67 32,48 Z"
          fill={spec.secondaryColor}
        />
      )}
      {spec.archetype === "cat" && (
        <ellipse cx="50" cy="58" rx="14.5" ry="10.5" fill={spec.secondaryColor} opacity="0.94" />
      )}
      {spec.archetype === "hero_armor" && (
        <path
          d="M32,40 Q50,34 68,40 L64,64 Q50,69 36,64 Z"
          fill={spec.secondaryColor}
          stroke="#0f172a"
          strokeWidth="1.6"
        />
      )}

      {/* Cartoon Eyes, Nose, Whiskers & Expressions */}
      <CartoonFace
        spec={spec}
        characterName={characterName}
        state={state}
        reducedMotion={reducedMotion}
      />

      {/* State Action Badges (Magnifying Glass, Gear, Sparkles, Alert) */}
      {(state === "searching" || state === "discovering") && (
        <motion.g
          transform="translate(76,62)"
          animate={!reducedMotion ? { x: [73, 79, 73], y: [60, 64, 60] } : {}}
          transition={{ duration: 1.3, repeat: Infinity }}
        >
          <circle cx="0" cy="0" r="8" fill="#bae6fd" fillOpacity="0.45" stroke={spec.accentColor} strokeWidth="2.5" />
          <line x1="6" y1="6" x2="12" y2="12" stroke="#f8fafc" strokeWidth="3" strokeLinecap="round" />
        </motion.g>
      )}
      {(state === "celebration" || state === "success") && (
        <motion.g
          animate={!reducedMotion ? { scale: [0.85, 1.18, 0.9], opacity: [0.75, 1, 0.75] } : {}}
          transition={{ duration: 1, repeat: Infinity }}
        >
          <polygon points="15,18 17,12 19,18 25,20 19,22 17,28 15,22 9,20" fill="#facc15" />
          <polygon points="83,16 84.5,12 86,16 90,17.5 86,19 84.5,23 83,19 79,17.5" fill="#4ade80" />
        </motion.g>
      )}
      {(state === "warning" || state === "error") && (
        <motion.g
          transform="translate(82,20)"
          animate={!reducedMotion ? { scale: [1, 1.18, 1] } : {}}
          transition={{ duration: 0.7, repeat: Infinity }}
        >
          <polygon points="0,-9 9,7 -9,7" fill={state === "error" ? "#ef4444" : "#f59e0b"} stroke="#0f172a" strokeWidth="1.6" />
          <text x="0" y="4.5" textAnchor="middle" fontSize="9" fontWeight="900" fill="#0f172a">!</text>
        </motion.g>
      )}
    </motion.svg>
  );
}
