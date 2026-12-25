"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { BookOpen, Compass, Home, PackageCheck, Truck, Utensils, UtensilsCrossed } from "lucide-react";
import { COPY } from "@/lib/i18n";
import { useGuestSession } from "@/context/GuestSessionContext";
import type { ChefAnimationState, MansionZoneId } from "@/types/restroverse";

interface Phase2MansionExplorerProps {
  onSelectMode: (mode: "dine-in" | "takeaway" | "delivery" | "menu") => void;
  onReturnEntrance: () => void;
  onChefSpeak: (anim: ChefAnimationState) => void;
}

const CRAFT_DISCOVERIES = [
  {
    id: "athangudi",
    title: "Athangudi Handmade Tiles",
    text: "Poured by hand onto glass plates using local river sand, white cement, and natural oxide pigments—polished to a cool matte-satin sheen.",
  },
  {
    id: "textiles",
    title: "Kandangi & Handloom Textiles",
    text: "Distinctive Karaikudi cotton weaves featuring bold checks, stripes, and earthy mustard, brick-red, and charcoal contrasting borders.",
  },
  {
    id: "kitchen",
    title: "Traditional Craft Meets Modern Kitchen",
    text: "Stone-ground black pepper & kalpasi on traditional ammikkal alongside hygienic stainless-steel commercial preparation lines.",
  },
];

export function Phase2MansionExplorer({
  onSelectMode,
  onReturnEntrance,
  onChefSpeak,
}: Phase2MansionExplorerProps) {
  const { language, mansionZones, activeZone, setActiveZone } = useGuestSession();
  const [craftOpen, setCraftOpen] = useState(false);
  const t = COPY[language];

  const currentZone = mansionZones.find((z) => z.id === activeZone) ?? mansionZones[3];

  const handleZoneClick = (id: MansionZoneId) => {
    setActiveZone(id);
    onChefSpeak(id === "dining_hall" ? "PointingEntrance" : "WelcomingGesture");
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between px-3.5 pt-20 pb-12 sm:px-8 sm:pt-24 sm:pb-14">
      {/* Top Zone Explorer Strip */}
      <div className="pointer-events-auto mx-auto flex w-full max-w-5xl flex-col items-center gap-2.5">
        <div className="no-scrollbar flex w-full items-center gap-1.5 overflow-x-auto rounded-full border border-white/15 bg-[#160e0a]/82 px-2.5 py-1.5 backdrop-blur-md">
          <span className="hidden shrink-0 whitespace-nowrap items-center gap-1.5 pl-2 pr-1 text-[11px] font-semibold tracking-wider text-[#d8b162] uppercase md:inline-flex">
            <Compass className="h-3.5 w-3.5" />
            <span>Mansion Zones</span>
          </span>
          {mansionZones.map((zone) => (
            <button
              key={zone.id}
              type="button"
              onClick={() => handleZoneClick(zone.id)}
              className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-[11px] font-medium transition-all sm:text-xs ${
                activeZone === zone.id
                  ? "bg-[#d8b162] font-semibold text-[#1a1008]"
                  : "text-[#f2eadc]/85 hover:bg-white/10 hover:text-[#e8c67e]"
              }`}
            >
              {zone.name}
            </button>
          ))}
        </div>

        {/* Optional Cultural Craft Explorer Pill */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => setCraftOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-[#160e0a]/75 px-3.5 py-1 text-[11px] font-medium text-[#e8c67e] backdrop-blur-md transition-colors hover:border-[#d8b162]"
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>{craftOpen ? "Hide Craft Heritage" : "Explore Chettinad Craft Details"}</span>
          </button>

          <button
            type="button"
            onClick={onReturnEntrance}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#160e0a]/70 px-3.5 py-1 text-[11px] text-[#e6d6be] backdrop-blur-md transition-colors hover:text-[#e8c67e]"
          >
            <Home className="h-3.5 w-3.5" />
            <span>Return to Entrance</span>
          </button>
        </div>

        {craftOpen && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            className="grid w-full max-w-4xl gap-2.5 rounded-2xl border border-white/15 bg-[#160e0a]/90 p-4 backdrop-blur-md sm:grid-cols-3"
          >
            {CRAFT_DISCOVERIES.map((c) => (
              <div key={c.id} className="rounded-xl border border-white/10 bg-white/5 p-3">
                <h4 className="font-display text-base font-semibold text-[#e8c67e]">{c.title}</h4>
                <p className="mt-1 text-xs leading-relaxed text-[#e8dcc8]">{c.text}</p>
              </div>
            ))}
          </motion.div>
        )}
      </div>

      {/* Bottom: Zone Context + Chef Bruno Hospitality Choice */}
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        {/* Active Zone Architectural Info */}
        <motion.div
          key={currentZone.id}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="pointer-events-auto max-w-md rounded-2xl border border-white/15 bg-[#160e0a]/80 p-4 backdrop-blur-md"
        >
          <p className="text-[10px] font-semibold tracking-[0.2em] text-[#d8b162] uppercase">
            {currentZone.subtitle}
          </p>
          <h2 className="mt-1 font-display text-2xl font-semibold text-[#faf5ec]">
            {currentZone.name}
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-[#e8dcc8]/90 sm:text-sm">
            {currentZone.description}
          </p>
        </motion.div>

        {/* Chef Bruno Virtual Guide Hospitality Hub */}
        <div className="pointer-events-auto w-full max-w-xl rounded-2xl border border-[#d8b162]/30 bg-[#160e0a]/86 p-4 shadow-2xl backdrop-blur-xl sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-semibold tracking-[0.2em] text-[#d8b162] uppercase">
                Chef Bruno • Your Host
              </p>
              <h3 className="mt-0.5 font-display text-xl font-semibold text-[#faf5ec] sm:text-2xl">
                {t.mansionWelcome}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#e8dcc8]/90 sm:text-sm">
                {t.mansionPrompt}
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
            <button
              type="button"
              onClick={() => onSelectMode("dine-in")}
              className="flex items-center justify-center gap-2 rounded-xl bg-[#d8b162] px-3.5 py-2.5 text-xs font-semibold text-[#1a1008] transition-colors hover:bg-[#e5c278]"
            >
              <UtensilsCrossed className="h-4 w-4 shrink-0" />
              <span>{t.dineWithUs}</span>
            </button>

            <button
              type="button"
              onClick={() => onSelectMode("takeaway")}
              className="flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/5 px-3.5 py-2.5 text-xs font-medium text-[#faf5ec] transition-colors hover:border-[#d8b162] hover:text-[#e8c67e]"
            >
              <PackageCheck className="h-4 w-4 shrink-0 text-[#e8c67e]" />
              <span>{t.takeawayTitle}</span>
            </button>

            <button
              type="button"
              onClick={() => onSelectMode("delivery")}
              className="flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/5 px-3.5 py-2.5 text-xs font-medium text-[#faf5ec] transition-colors hover:border-[#d8b162] hover:text-[#e8c67e]"
            >
              <Truck className="h-4 w-4 shrink-0 text-[#e8c67e]" />
              <span>{t.deliveryTitle}</span>
            </button>
          </div>

          <div className="mt-3 flex justify-end">
            <button
              type="button"
              onClick={() => onSelectMode("menu")}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#e8c67e] underline underline-offset-4 hover:text-[#faf5ec]"
            >
              <Utensils className="h-3.5 w-3.5" />
              <span>{t.browseMenu}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
