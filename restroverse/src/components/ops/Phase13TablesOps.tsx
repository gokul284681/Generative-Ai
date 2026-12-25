"use client";

import React, { useState } from "react";
import { Sparkles, Users } from "lucide-react";
import { opsApi, type StaffRole } from "@/lib/opsService";

interface Phase13TablesOpsProps {
  role: StaffRole;
  tables: any[];
  onRefresh: () => void;
}

const COLORS: Record<string, string> = {
  available: "border-emerald-500/45 bg-emerald-500/10",
  occupied: "border-red-500/45 bg-red-500/15",
  reserved: "border-orange-500/45 bg-orange-500/15",
  held: "border-purple-500/45 bg-purple-500/15",
  cleaning: "border-yellow-500/45 bg-yellow-500/15",
  out_of_service: "border-neutral-500/45 bg-neutral-700/20",
};

export function Phase13TablesOps({ role, tables, onRefresh }: Phase13TablesOpsProps) {
  const [selectedId, setSelectedId] = useState<string>(tables[0]?.id || "T1");
  const [waiterName, setWaiterName] = useState("Karthik Vel");
  const [transferTarget, setTransferTarget] = useState("T2");
  const [err, setErr] = useState<string | null>(null);

  const active = tables.find((t) => t.id === selectedId) ?? tables[0];

  const runOp = async (action: string, extra?: { waiter?: string; target_table_id?: string }) => {
    if (!active) return;
    setErr(null);
    try {
      await opsApi.tableAction(role, active.id, { action, ...extra });
      onRefresh();
    } catch (e: any) {
      setErr(e.message);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-2xl font-semibold text-[#faf5ec]">
          Phase 13 — Chettinad Table &amp; Floor Management
        </h2>
        <p className="text-xs text-[#cbb694]">
          Synchronized live with Customer Phase 3 Table Selection via WebSocket &amp; SQLite transactions.
        </p>
      </div>

      {err && <div className="rounded-xl border border-red-400/40 bg-red-500/15 px-4 py-2 text-xs text-red-200">{err}</div>}

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5 lg:col-span-2">
          {tables.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSelectedId(t.id)}
              className={`rounded-2xl border p-3.5 text-left transition-all ${COLORS[t.status] ?? "border-white/15 bg-white/5"} ${
                t.id === selectedId ? "ring-2 ring-[#d8b162]" : ""
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-crest text-base font-bold text-[#faf5ec]">{t.number}</span>
                <span className="text-[10px] font-bold uppercase text-[#e8c67e]">{t.status}</span>
              </div>
              <p className="mt-1.5 flex items-center gap-1 text-xs text-[#e8dcc8]">
                <Users className="h-3 w-3 text-[#d8b162]" /> {t.capacity} Seats
              </p>
              <p className="mt-0.5 text-[10px] text-[#cbb694]">{t.location} • {t.category}</p>
              {t.assigned_waiter && (
                <p className="mt-1 text-[10px] text-emerald-200">Host: {t.assigned_waiter}</p>
              )}
              {t.merged_with && (
                <p className="mt-0.5 text-[10px] text-amber-300">Merged w/ {t.merged_with}</p>
              )}
            </button>
          ))}
        </div>

        {active && (
          <div className="space-y-4 rounded-2xl border border-white/15 bg-[#1c120d] p-5">
            <div>
              <p className="text-[10px] font-semibold tracking-wider text-[#d8b162] uppercase">Table Operations</p>
              <h3 className="font-display text-3xl font-semibold text-[#faf5ec]">{active.number}</h3>
              <p className="text-xs text-[#cbb694]">
                {active.location} • {active.capacity} Guests • Status: <strong className="uppercase text-[#faf5ec]">{active.status}</strong>
              </p>
              {active.active_order_ref && (
                <p className="mt-1 text-xs text-[#e8c67e]">Active Order: {active.active_order_ref}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <button type="button" onClick={() => runOp("seat")} className="rounded-xl bg-red-500/25 py-2 font-semibold text-red-100 hover:bg-red-500/35">Seat Guests</button>
              <button type="button" onClick={() => runOp("clean")} className="rounded-xl bg-yellow-500/25 py-2 font-semibold text-yellow-100 hover:bg-yellow-500/35">Mark Cleaning</button>
              <button type="button" onClick={() => runOp("mark_available")} className="inline-flex items-center justify-center gap-1 rounded-xl bg-emerald-600/30 py-2 font-semibold text-emerald-100 hover:bg-emerald-600/45"><Sparkles className="h-3 w-3" /> Cleaned / Free</button>
              <button type="button" onClick={() => runOp("reserve")} className="rounded-xl bg-orange-500/25 py-2 font-semibold text-orange-100 hover:bg-orange-500/35">Reserve</button>
              <button type="button" onClick={() => runOp("out_of_service")} className="col-span-2 rounded-xl border border-white/15 bg-white/5 py-2 text-[#cbb694]">Mark Out of Service</button>
            </div>

            <div className="space-y-2 border-t border-white/10 pt-3 text-xs">
              <label className="block text-[#cbb694]">Assign Waiter</label>
              <div className="flex gap-2">
                <select value={waiterName} onChange={(e) => setWaiterName(e.target.value)} className="flex-1 rounded-lg border border-white/15 bg-[#140d09] px-2.5 py-1.5">
                  <option>Karthik Vel</option>
                  <option>Meenakshi Devi</option>
                  <option>Senthil Nathan</option>
                </select>
                <button type="button" onClick={() => runOp("assign_waiter", { waiter: waiterName })} className="rounded-lg bg-[#d8b162] px-3 py-1.5 font-bold text-[#1a1008]">Assign</button>
              </div>
            </div>

            <div className="space-y-2 border-t border-white/10 pt-3 text-xs">
              <label className="block text-[#cbb694]">Transfer or Merge With Table</label>
              <div className="flex gap-2">
                <select value={transferTarget} onChange={(e) => setTransferTarget(e.target.value)} className="flex-1 rounded-lg border border-white/15 bg-[#140d09] px-2.5 py-1.5">
                  {tables.filter((x) => x.id !== active.id).map((x) => (
                    <option key={x.id} value={x.id}>{x.number} ({x.status})</option>
                  ))}
                </select>
                <button type="button" onClick={() => runOp("transfer", { target_table_id: transferTarget })} className="rounded-lg border border-white/20 px-2.5 py-1.5">Transfer</button>
                <button type="button" onClick={() => runOp("merge", { target_table_id: transferTarget })} className="rounded-lg border border-[#d8b162]/40 px-2.5 py-1.5 text-[#e8c67e]">Merge</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
