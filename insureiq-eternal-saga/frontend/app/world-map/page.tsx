"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Compass, Lock, Search } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { GlassPanel, StatusChip } from "@/design-system/components";
import { SCENARIO_REGISTRY } from "@/scenarios/ScenarioEngine";
import { useSagaStore } from "@/stores/useSagaStore";

const KINGDOM_NODES = [
  { name: "Ayodhya Citadel", route: "/dashboard", x: 50, y: 22, character: "Rama", desc: "Command Chamber & Underwriting" },
  { name: "Hanuman's Sanctuary", route: "/upload", x: 18, y: 38, character: "Hanuman", desc: "Intake, OCR & Extraction" },
  { name: "Dandakaranya Forest", route: "/classification", x: 24, y: 68, character: "Hanuman", desc: "12-Category Classification" },
  { name: "Lakshmana's Fortress", route: "/validation", x: 50, y: 52, character: "Lakshmana", desc: "Validation & Seven Gates" },
  { name: "Jatayu's Observatory", route: "/quality-control", x: 78, y: 34, character: "Jatayu", desc: "QC & Duplicate Watchtower" },
  { name: "Lanka City of Challenges", route: "/exceptions", x: 84, y: 74, character: "Jatayu", desc: "Exception SLA Resolution" },
  { name: "Ram Setu Bridge", route: "/workflows", x: 54, y: 80, character: "Rama", desc: "13-Stage Workflow Orchestration" },
  { name: "Jambavan's Library", route: "/knowledge", x: 14, y: 82, character: "Jambavan", desc: "RAG Knowledge & Akashic Audit" },
];

export default function WorldMapPage() {
  const { user } = useSagaStore();
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");

  const filtered = SCENARIO_REGISTRY.filter((d) => {
    const matchesSearch =
      d.title.toLowerCase().includes(search.toLowerCase()) ||
      d.kingdom.toLowerCase().includes(search.toLowerCase()) ||
      d.characterName.toLowerCase().includes(search.toLowerCase());
    const matchesCat = categoryFilter === "all" || d.category === categoryFilter;
    return matchesSearch && matchesCat;
  });

  const isPermitted = (route: string) => {
    if (!user) return true;
    const role = user.role.toLowerCase();
    if (role === "admin") return true;
    if (route === "/admin" && role !== "auditor") return false;
    if (route === "/underwriting" && !["underwriter", "auditor"].includes(role)) return false;
    return true;
  };

  return (
    <AppShell
      title="Seven Kingdoms Mission World Map"
      description="Interactive portal map across all 24 destinations of the INSUREIQ universe."
    >
      <div className="space-y-4">
        {/* Interactive Seven Kingdoms Spatial Map */}
        <GlassPanel title="Interactive Kingdom Topology" subtitle="Click any realm portal to travel directly">
          <div className="relative h-72 w-full overflow-hidden rounded-2xl border border-paleBlue/25 bg-gradient-to-br from-midnight via-sapphireDeep to-royalIndigo/60">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full opacity-45">
              <path d="M50,22 L18,38 L24,68 L50,52 L78,34 L84,74 L54,80 L14,82" fill="none" stroke="#6286D6" strokeWidth="0.6" strokeDasharray="1.5 1.5" />
              <path d="M50,22 L50,52 L54,80" fill="none" stroke="#D5B77C" strokeWidth="0.8" />
            </svg>
            {KINGDOM_NODES.map((node) => (
              <Link
                key={node.route}
                href={node.route}
                style={{ left: `${node.x}%`, top: `${node.y}%` }}
                className="group absolute -translate-x-1/2 -translate-y-1/2 rounded-xl border border-sagaGold/55 bg-midnight/85 px-3 py-1.5 text-center shadow-lg transition hover:scale-105 hover:border-sagaGold hover:bg-electricBlue"
              >
                <div className="flex items-center justify-center gap-1 text-[11px] font-semibold text-sagaWhite">
                  <Compass className="h-3 w-3 text-sagaGold" />
                  <span>{node.name}</span>
                </div>
                <div className="text-[10px] text-paleBlue group-hover:text-sagaWhite">{node.character}</div>
              </Link>
            ))}
          </div>
        </GlassPanel>

        {/* Searchable Directory of all 24 Destinations */}
        <GlassPanel
          title="All 24 Connected Destinations"
          rightSlot={
            <div className="flex flex-wrap gap-2">
              <div className="flex items-center gap-1.5 rounded-lg border border-paleBlue/25 bg-midnight/70 px-2.5 py-1.5">
                <Search className="h-3.5 w-3.5 text-paleBlue" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search destination or guardian..."
                  className="bg-transparent text-xs text-sagaWhite outline-none"
                />
              </div>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="rounded-lg border border-paleBlue/25 bg-midnight/70 px-2.5 py-1.5 text-xs text-iceBlue"
              >
                <option value="all">All Categories</option>
                <option value="Entrance">Entrance</option>
                <option value="Command">Command</option>
                <option value="Intake">Intake</option>
                <option value="Intelligence">Intelligence</option>
                <option value="Verification">Verification</option>
                <option value="Quality">Quality</option>
                <option value="Governance">Governance</option>
                <option value="Orchestration">Orchestration</option>
                <option value="Insights">Insights</option>
              </select>
            </div>
          }
        >
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filtered.map((dest) => {
              const allowed = isPermitted(dest.route);
              return (
                <Link
                  key={dest.id}
                  href={dest.route}
                  className="flex flex-col justify-between rounded-xl border border-paleBlue/20 bg-midnight/55 p-4 transition hover:-translate-y-0.5 hover:border-sagaGold/60"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] text-sagaGold">#{dest.id}</span>
                      <StatusChip label={dest.category} tone="info" />
                    </div>
                    <h3 className="mt-2 font-display text-sm font-semibold text-sagaWhite">{dest.title}</h3>
                    <p className="mt-1 text-xs text-iceBlue/75">{dest.description}</p>
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-paleBlue/10 pt-2 text-[11px] text-paleBlue">
                    <span>{dest.kingdom} · {dest.characterName}</span>
                    {!allowed && <Lock className="h-3.5 w-3.5 text-amber-300" />}
                  </div>
                </Link>
              );
            })}
          </div>
        </GlassPanel>
      </div>
    </AppShell>
  );
}
