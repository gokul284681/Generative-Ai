"use client";

import React, { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, Clock, Users } from "lucide-react";
import { useGuestSession } from "@/context/GuestSessionContext";
import type { DiningTable, TableCategory, TableLocation, TableStatus } from "@/types/restroverse";

interface Phase3TableSelectionProps {
  onBackToMansion: () => void;
  onProceedToMenu: () => void;
}

const STATUS_BADGE: Record<TableStatus, { label: string; dot: string; card: string }> = {
  available: {
    label: "Available",
    dot: "bg-emerald-500",
    card: "border-emerald-500/40 bg-emerald-500/10 hover:border-emerald-400",
  },
  occupied: {
    label: "Occupied",
    dot: "bg-red-500",
    card: "border-red-500/35 bg-red-500/10 opacity-70 cursor-not-allowed",
  },
  reserved: {
    label: "Reserved",
    dot: "bg-orange-500",
    card: "border-orange-500/35 bg-orange-500/10 opacity-75 cursor-not-allowed",
  },
  selected: {
    label: "Selected",
    dot: "bg-blue-500",
    card: "border-blue-400 bg-blue-500/20 ring-2 ring-blue-400/50",
  },
  held: {
    label: "Temporarily Held",
    dot: "bg-purple-500",
    card: "border-purple-400 bg-purple-500/20 ring-2 ring-purple-400/50",
  },
  cleaning: {
    label: "Awaiting Cleaning",
    dot: "bg-amber-400",
    card: "border-amber-500/35 bg-amber-500/10 opacity-70 cursor-not-allowed",
  },
  out_of_service: {
    label: "Out of Service",
    dot: "bg-slate-400",
    card: "border-slate-500/35 bg-slate-500/10 opacity-60 cursor-not-allowed",
  },
};

function formatCountdown(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function Phase3TableSelection({
  onBackToMansion,
  onProceedToMenu,
}: Phase3TableSelectionProps) {
  const {
    sessionId,
    tables,
    selectedTableId,
    setSelectedTableId,
    heldTable,
    holdSecondsLeft,
    holdError,
    holdTable,
    releaseHeldTable,
    isDevelopmentData,
  } = useGuestSession();

  const [locationFilter, setLocationFilter] = useState<"All" | TableLocation>("All");
  const [categoryFilter, setCategoryFilter] = useState<"All" | TableCategory>("All");
  const [busy, setBusy] = useState(false);

  const filteredTables = useMemo(() => {
    return tables.filter((t) => {
      if (locationFilter !== "All" && t.location !== locationFilter) return false;
      if (categoryFilter !== "All" && t.category !== categoryFilter) return false;
      return true;
    });
  }, [tables, locationFilter, categoryFilter]);

  const activeTable: DiningTable | null = useMemo(() => {
    return (
      tables.find((t) => t.id === selectedTableId) ??
      heldTable ??
      null
    );
  }, [tables, selectedTableId, heldTable]);

  const getVisualStatus = (t: DiningTable): TableStatus => {
    if (t.status === "held" && t.held_by === sessionId) return "held";
    if (t.id === selectedTableId) return "selected";
    return t.status;
  };

  const handleConfirmHold = async () => {
    if (!activeTable) return;
    setBusy(true);
    await holdTable(activeTable.id);
    setBusy(false);
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-end px-3.5 pt-20 pb-12 sm:px-8 sm:pt-24 sm:pb-14">
      <div className="pointer-events-auto mx-auto flex max-h-[82vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#160e0a]/90 shadow-2xl backdrop-blur-xl lg:flex-row">
        {/* Left: Chettinad Interactive Floor Plan */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <button
                type="button"
                onClick={onBackToMansion}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#d8b162] hover:underline"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back to Mansion Explorer</span>
              </button>
              <h2 className="mt-1 font-display text-2xl font-semibold text-[#faf5ec] sm:text-3xl">
                Chettinad Dining Hall &amp; Courtyard Tables
              </h2>
            </div>

            {isDevelopmentData && (
              <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-[10px] text-[#cbb694]">
                Dev Table State • Double-Booking Guard Active
              </span>
            )}
          </div>

          {/* 5-State Legend */}
          <div className="mt-4 flex flex-wrap gap-3 rounded-xl border border-white/10 bg-black/25 px-3.5 py-2.5 text-[11px] text-[#e8dcc8]">
            {(["available", "occupied", "reserved", "selected", "held"] as TableStatus[]).map((st) => (
              <span key={st} className="inline-flex items-center gap-1.5">
                <span className={`h-2.5 w-2.5 rounded-full ${STATUS_BADGE[st].dot}`} />
                <span>{STATUS_BADGE[st].label}</span>
              </span>
            ))}
          </div>

          {/* Location & Seating Filters */}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {(["All", "Courtyard", "Indoor"] as const).map((loc) => (
              <button
                key={loc}
                type="button"
                onClick={() => setLocationFilter(loc)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  locationFilter === loc
                    ? "bg-[#d8b162] text-[#1a1008]"
                    : "border border-white/15 bg-white/5 text-[#e8dcc8] hover:border-[#d8b162]/50"
                }`}
              >
                {loc === "All" ? "All Spaces" : `${loc} Seating`}
              </button>
            ))}

            <div className="mx-1 hidden h-4 w-px bg-white/15 sm:block" />

            {(["All", "Couple", "Family", "Group"] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  categoryFilter === cat
                    ? "bg-[#8d3326] text-[#faf5ec]"
                    : "border border-white/15 bg-white/5 text-[#e8dcc8] hover:border-white/35"
                }`}
              >
                {cat === "All" ? "All Sizes" : cat}
              </button>
            ))}
          </div>

          {/* Interactive Table Grid */}
          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-5">
            {filteredTables.map((table) => {
              const st = getVisualStatus(table);
              const meta = STATUS_BADGE[st] ?? STATUS_BADGE.available;
              const isBlocked =
                table.status === "occupied" ||
                table.status === "reserved" ||
                table.status === "cleaning" ||
                table.status === "out_of_service" ||
                (table.status === "held" && table.held_by !== sessionId);
              return (
                <button
                  key={table.id}
                  type="button"
                  disabled={isBlocked}
                  onClick={() => setSelectedTableId(table.id)}
                  className={`flex flex-col items-start rounded-2xl border p-3 text-left transition-all ${meta.card}`}
                >
                  <div className="flex w-full items-center justify-between">
                    <span className="font-crest text-sm font-bold text-[#faf5ec]">{table.number}</span>
                    <span className={`h-2.5 w-2.5 rounded-full ${meta.dot}`} />
                  </div>
                  <p className="mt-1.5 flex items-center gap-1 text-xs text-[#e8dcc8]">
                    <Users className="h-3 w-3 text-[#d8b162]" />
                    <span>{table.capacity} Guests</span>
                  </p>
                  <p className="mt-0.5 text-[10px] text-[#cbb694]">
                    {table.category} • {table.location}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Table Details & Temporary Hold Confirmation */}
        <div className="flex w-full flex-col justify-between border-t border-white/10 bg-black/25 p-5 lg:w-80 lg:border-l lg:border-t-0">
          <div>
            <p className="text-[10px] font-semibold tracking-[0.2em] text-[#d8b162] uppercase">
              Selected Table Details
            </p>

            {activeTable ? (
              <div className="mt-3 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-3xl font-semibold text-[#faf5ec]">
                    Table {activeTable.number}
                  </h3>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-xs text-[#faf5ec]">
                    <span className={`h-2 w-2 rounded-full ${(STATUS_BADGE[getVisualStatus(activeTable)] ?? STATUS_BADGE.available).dot}`} />
                    <span>{(STATUS_BADGE[getVisualStatus(activeTable)] ?? STATUS_BADGE.available).label}</span>
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-xl border border-white/10 bg-white/5 p-2.5">
                    <span className="text-[#cbb694]">Capacity</span>
                    <p className="mt-0.5 font-semibold text-[#faf5ec]">{activeTable.capacity} Seats</p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/5 p-2.5">
                    <span className="text-[#cbb694]">Category</span>
                    <p className="mt-0.5 font-semibold text-[#faf5ec]">{activeTable.category}</p>
                  </div>
                  <div className="col-span-2 rounded-xl border border-white/10 bg-white/5 p-2.5">
                    <span className="text-[#cbb694]">Location</span>
                    <p className="mt-0.5 font-semibold text-[#faf5ec]">
                      {activeTable.location === "Courtyard"
                        ? "Open-Air Mutram Colonnade"
                        : "Burma Teak Indoor Dining Hall"}
                    </p>
                  </div>
                </div>

                <p className="text-xs leading-relaxed text-[#cbb694]">
                  Includes fresh banana-leaf dining setup and traditional brass serving service upon arrival.
                </p>

                {heldTable && heldTable.id === activeTable.id && (
                  <div className="rounded-xl border border-purple-400/40 bg-purple-500/15 p-3 text-xs text-purple-100">
                    <div className="flex items-center justify-between font-semibold">
                      <span className="inline-flex items-center gap-1.5">
                        <CheckCircle2 className="h-4 w-4 text-purple-300" />
                        <span>Table Held for You</span>
                      </span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Clock className="h-3.5 w-3.5" />
                        {formatCountdown(holdSecondsLeft)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={releaseHeldTable}
                      className="mt-2 text-[11px] text-purple-200 underline hover:text-white"
                    >
                      Release Hold
                    </button>
                  </div>
                )}

                {holdError && (
                  <p className="rounded-lg border border-red-400/40 bg-red-500/15 px-3 py-2 text-xs text-red-200">
                    {holdError}
                  </p>
                )}
              </div>
            ) : (
              <p className="mt-3 text-sm text-[#cbb694]">
                Select any green table from the Chettinad floor plan or 3D dining hall to inspect seating and hold it for your meal.
              </p>
            )}
          </div>

          <div className="mt-5 space-y-2.5">
            {activeTable && (!heldTable || heldTable.id !== activeTable.id) && (
              <button
                type="button"
                disabled={busy}
                onClick={handleConfirmHold}
                className="w-full rounded-full bg-[#d8b162] px-5 py-3 text-xs font-bold tracking-[0.12em] text-[#1a1008] uppercase transition-colors hover:bg-[#e5c278] disabled:opacity-50"
              >
                {busy ? "Reserving Hold..." : `Hold Table ${activeTable.number} (10 Min)`}
              </button>
            )}

            <button
              type="button"
              onClick={onProceedToMenu}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#d8b162]/50 bg-white/5 px-5 py-3 text-xs font-semibold tracking-[0.12em] text-[#e8c67e] uppercase transition-colors hover:bg-[#d8b162] hover:text-[#1a1008]"
            >
              <span>{heldTable ? "Proceed to Food Menu" : "Browse Menu First"}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
