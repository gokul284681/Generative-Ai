"use client";

import React, { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, Clock, Flame, Pause, Play, XCircle } from "lucide-react";
import { opsApi, type StaffRole } from "@/lib/opsService";
import type { OrderRecord } from "@/types/restroverse";

interface Phase11KDSProps {
  role: StaffRole;
  orders: OrderRecord[];
  stations: Array<{ id: string; name: string; code: string }>;
  onRefresh: () => void;
}

export function Phase11KDS({ role, orders, stations, onRefresh }: Phase11KDSProps) {
  const [activeStation, setActiveStation] = useState("ALL");
  const [busyRef, setBusyRef] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const kdsOrders = useMemo(() => {
    return orders.filter((o: any) => {
      if (o.kitchenStatus === "completed" || o.kitchenStatus === "cancelled" || o.kitchenStatus === "rejected") {
        return false;
      }
      if (activeStation === "ALL") return true;
      return o.items.some((it: any) => it.stationId === activeStation);
    });
  }, [orders, activeStation]);

  const handleTransition = async (orderRef: string, action: string, reason?: string, priority?: string) => {
    setBusyRef(orderRef);
    setError(null);
    try {
      await opsApi.kdsTransition(role, orderRef, action, reason, priority);
      onRefresh();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusyRef(null);
    }
  };

  const handleItemToggle = async (itemId: number, currentStatus: string) => {
    const next = currentStatus === "new" ? "preparing" : currentStatus === "preparing" ? "ready" : "new";
    try {
      await opsApi.kdsItemStatus(role, itemId, next);
      onRefresh();
    } catch (e: any) {
      setError(e.message);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#faf5ec]">
            Phase 11 — Kitchen Display System (KDS)
          </h2>
          <p className="text-xs text-[#cbb694]">
            Station-routed live tickets • Completing an order triggers automatic recipe ingredient deduction.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setActiveStation("ALL")}
            className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
              activeStation === "ALL" ? "bg-[#d8b162] text-[#1a1008]" : "border border-white/15 bg-white/5 text-[#e8dcc8]"
            }`}
          >
            All Stations ({kdsOrders.length})
          </button>
          {stations.map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => setActiveStation(st.id)}
              className={`rounded-full px-3 py-1.5 text-xs font-medium ${
                activeStation === st.id ? "bg-[#8d3326] text-[#faf5ec]" : "border border-white/15 bg-white/5 text-[#e8dcc8]"
              }`}
            >
              {st.code}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-400/40 bg-red-500/15 px-4 py-2 text-xs text-red-200">{error}</div>
      )}

      {kdsOrders.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-white/5 p-10 text-center text-sm text-[#cbb694]">
          No active kitchen tickets right now. Place a guest order or create a Staff POS order to see live routing!
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {kdsOrders.map((ord: any) => {
            const ageMin = Math.max(0, Math.floor((Date.now() - new Date(ord.createdAt).getTime()) / 60000));
            const overdue = ageMin > 20;
            return (
              <div
                key={ord.orderRef}
                className={`flex flex-col justify-between rounded-2xl border p-4 shadow-lg ${
                  ord.priority === "rush" || overdue
                    ? "border-amber-400/60 bg-[#26160f]"
                    : "border-white/15 bg-[#1c120d]"
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2 border-b border-white/10 pb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-crest text-base font-bold text-[#e8c67e]">{ord.orderRef}</span>
                        <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold uppercase text-[#faf5ec]">
                          {ord.orderMode}
                        </span>
                        {ord.priority === "rush" && (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-red-500/25 px-2 py-0.5 text-[10px] font-bold text-red-200">
                            <Flame className="h-3 w-3" /> RUSH
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-[#cbb694]">
                        {ord.customerName} {ord.tableNumber ? `• Table ${ord.tableNumber}` : ""}
                      </p>
                    </div>

                    <div className="text-right">
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#e8c67e]">
                        <Clock className="h-3.5 w-3.5" /> {ageMin}m
                      </span>
                      <p className="mt-0.5 text-[10px] uppercase text-emerald-300">{ord.kitchenStatus}</p>
                    </div>
                  </div>

                  {/* Item-level status toggles */}
                  <div className="mt-3 space-y-2">
                    {ord.items
                      .filter((it: any) => activeStation === "ALL" || it.stationId === activeStation)
                      .map((it: any) => (
                        <button
                          key={it.id}
                          type="button"
                          onClick={() => handleItemToggle(it.id, it.itemStatus)}
                          className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-black/25 px-3 py-2 text-left text-xs hover:border-[#d8b162]/50"
                        >
                          <div>
                            <p className="font-semibold text-[#faf5ec]">
                              {it.quantity}× {it.name}
                            </p>
                            {Object.values(it.customizations || {}).length > 0 && (
                              <p className="text-[10px] text-[#cbb694]">
                                {Object.values(it.customizations).join(" • ")}
                              </p>
                            )}
                            {it.specialInstructions && (
                              <p className="text-[10px] text-amber-300">Note: {it.specialInstructions}</p>
                            )}
                          </div>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                              it.itemStatus === "ready"
                                ? "bg-emerald-500/25 text-emerald-200"
                                : it.itemStatus === "preparing"
                                  ? "bg-amber-500/25 text-amber-200"
                                  : "bg-white/10 text-[#e8dcc8]"
                            }`}
                          >
                            {it.itemStatus}
                          </span>
                        </button>
                      ))}
                  </div>
                </div>

                <div className="mt-4 space-y-2 border-t border-white/10 pt-3">
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      disabled={busyRef === ord.orderRef}
                      onClick={() => handleTransition(ord.orderRef, "start_prep")}
                      className="inline-flex items-center justify-center gap-1 rounded-lg bg-amber-500/20 px-2.5 py-2 text-[11px] font-semibold text-amber-200 hover:bg-amber-500/30"
                    >
                      <Play className="h-3 w-3" /> Start Prep
                    </button>
                    <button
                      type="button"
                      disabled={busyRef === ord.orderRef}
                      onClick={() => handleTransition(ord.orderRef, "quality_check")}
                      className="inline-flex items-center justify-center gap-1 rounded-lg bg-blue-500/20 px-2.5 py-2 text-[11px] font-semibold text-blue-200 hover:bg-blue-500/30"
                    >
                      Quality Check
                    </button>
                    <button
                      type="button"
                      disabled={busyRef === ord.orderRef}
                      onClick={() => handleTransition(ord.orderRef, "ready")}
                      className="inline-flex items-center justify-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-2 text-[11px] font-bold text-white hover:bg-emerald-500"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Mark Ready
                    </button>
                    <button
                      type="button"
                      disabled={busyRef === ord.orderRef}
                      onClick={() => handleTransition(ord.orderRef, "complete")}
                      className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#d8b162] px-2.5 py-2 text-[11px] font-bold text-[#1a1008] hover:bg-[#e5c278]"
                    >
                      Complete
                    </button>
                  </div>

                  <div className="flex justify-between gap-2 text-[10px]">
                    <button
                      type="button"
                      onClick={() => handleTransition(ord.orderRef, "pause", "Station waiting for fresh batch")}
                      className="inline-flex items-center gap-1 text-[#cbb694] hover:text-amber-300"
                    >
                      <Pause className="h-3 w-3" /> Pause
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTransition(ord.orderRef, "start_prep", "Prioritized", ord.priority === "rush" ? "normal" : "rush")}
                      className="inline-flex items-center gap-1 text-amber-300 hover:underline"
                    >
                      <AlertTriangle className="h-3 w-3" /> {ord.priority === "rush" ? "Normal Priority" : "Mark Rush"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTransition(ord.orderRef, "reject", "Out of key ingredient")}
                      className="inline-flex items-center gap-1 text-red-300 hover:text-red-200"
                    >
                      <XCircle className="h-3 w-3" /> Reject
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
