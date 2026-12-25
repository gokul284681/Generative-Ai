"use client";

import React, { useEffect, useState } from "react";
import { AlertTriangle, ArrowRightLeft, PackagePlus, Trash2 } from "lucide-react";
import { opsApi, type StaffRole } from "@/lib/opsService";

interface Phase16InventoryProps {
  role: StaffRole;
}

export function Phase16Inventory({ role }: Phase16InventoryProps) {
  const [inv, setInv] = useState<any>(null);
  const [selectedIng, setSelectedIng] = useState("ing_chicken");
  const [qty, setQty] = useState("5");
  const [note, setNote] = useState("Morning kitchen prep");
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const load = async () => {
    try {
      const data = await opsApi.getInventory(role);
      setInv(data);
    } catch (e: any) {
      setErr(e.message);
    }
  };

  useEffect(() => {
    load();
  }, [role]);

  const handleMove = async (type: "receipt" | "wastage" | "transfer") => {
    setErr(null);
    setMsg(null);
    const val = Math.abs(Number(qty) || 1);
    const delta = type === "receipt" ? val : -val;
    try {
      const updated = await opsApi.moveStock(role, {
        ingredient_id: selectedIng,
        delta_qty: delta,
        movement_type: type,
        note,
        to_outlet: type === "transfer" ? "kanadukathan" : undefined,
      });
      setInv(updated);
      setMsg(`Recorded ${type} (${delta > 0 ? `+${delta}` : delta}) in Stock Ledger.`);
    } catch (e: any) {
      setErr(e.message);
    }
  };

  const handleCreatePO = async () => {
    if (!inv) return;
    const ing = inv.ingredients.find((i: any) => i.id === selectedIng);
    if (!ing) return;
    const updated = await opsApi.createPO(role, {
      supplier_id: ing.supplier_id || "sup_spices",
      ingredient_id: ing.id,
      qty: 15,
      total_cost: Math.round(15 * ing.unit_cost),
    });
    setInv(updated);
    setMsg(`Created Purchase Order for 15 ${ing.unit} of ${ing.name}`);
  };

  const handleReceivePO = async (poId: string) => {
    const updated = await opsApi.receivePO(role, poId);
    setInv(updated);
    setMsg(`Goods Received for ${poId} — Stock updated!`);
  };

  if (!inv) return <p className="text-xs text-[#cbb694]">Loading Chettinad Inventory &amp; Recipes...</p>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#faf5ec]">
            Phase 16 — Inventory, Recipes &amp; Procurement
          </h2>
          <p className="text-xs text-[#cbb694]">
            Live Stock Valuation: <strong className="text-[#e8c67e]">₹{inv.total_valuation}</strong> • Low-Stock Alerts:{" "}
            <strong className={inv.low_stock_count > 0 ? "text-amber-300" : "text-emerald-300"}>{inv.low_stock_count}</strong>
          </p>
        </div>
      </div>

      {err && <div className="rounded-xl border border-red-400/40 bg-red-500/15 px-4 py-2 text-xs text-red-200">{err}</div>}
      {msg && <div className="rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-4 py-2 text-xs text-emerald-200">{msg}</div>}

      {/* Quick Stock Operations + PO */}
      <div className="grid gap-3 rounded-2xl border border-white/15 bg-[#1c120d] p-4 sm:grid-cols-5">
        <select value={selectedIng} onChange={(e) => setSelectedIng(e.target.value)} className="sm:col-span-2 rounded-xl border border-white/15 bg-[#140d09] px-3 py-2 text-xs">
          {inv.ingredients.map((i: any) => (
            <option key={i.id} value={i.id}>{i.name} ({i.stock_qty} {i.unit})</option>
          ))}
        </select>
        <input type="number" value={qty} onChange={(e) => setQty(e.target.value)} className="rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs" placeholder="Qty" />
        <input type="text" value={note} onChange={(e) => setNote(e.target.value)} className="sm:col-span-2 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs" placeholder="Reason / Note" />

        <div className="sm:col-span-5 flex flex-wrap gap-2 text-xs">
          <button type="button" onClick={() => handleMove("receipt")} className="inline-flex items-center gap-1 rounded-xl bg-emerald-600/30 px-3.5 py-2 font-semibold text-emerald-100"><PackagePlus className="h-3.5 w-3.5" /> Record Stock In</button>
          <button type="button" onClick={() => handleMove("wastage")} className="inline-flex items-center gap-1 rounded-xl bg-red-500/20 px-3.5 py-2 font-semibold text-red-200"><Trash2 className="h-3.5 w-3.5" /> Log Wastage</button>
          <button type="button" onClick={() => handleMove("transfer")} className="inline-flex items-center gap-1 rounded-xl border border-white/15 px-3.5 py-2 text-[#e8dcc8]"><ArrowRightLeft className="h-3.5 w-3.5" /> Transfer to Kanadukathan</button>
          <button type="button" onClick={handleCreatePO} className="rounded-xl bg-[#d8b162] px-4 py-2 font-bold text-[#1a1008]">Raise PO (+15 Units)</button>
        </div>
      </div>

      {/* Ingredients Table */}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-white/15 bg-[#1c120d] p-4 overflow-x-auto">
          <h3 className="font-display text-lg font-semibold text-[#e8c67e]">Raw Materials &amp; Stock Levels</h3>
          <table className="mt-2 w-full text-left text-xs">
            <thead className="border-b border-white/10 text-[#cbb694]">
              <tr><th className="py-1.5">Ingredient</th><th className="py-1.5">Stock</th><th className="py-1.5">Cost/Unit</th><th className="py-1.5">Expiry</th></tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {inv.ingredients.map((i: any) => {
                const low = i.stock_qty <= i.reorder_level;
                return (
                  <tr key={i.id}>
                    <td className="py-2 font-medium text-[#faf5ec]">
                      {i.name} {low && <AlertTriangle className="inline h-3.5 w-3.5 text-amber-400" />}
                    </td>
                    <td className={`py-2 font-bold ${low ? "text-amber-300" : "text-emerald-300"}`}>{i.stock_qty} {i.unit}</td>
                    <td className="py-2">₹{i.unit_cost}</td>
                    <td className="py-2 text-[#cbb694]">{i.expiry_date}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Purchase Orders & Stock Ledger */}
        <div className="space-y-4">
          <div className="rounded-2xl border border-white/15 bg-[#1c120d] p-4 text-xs">
            <h3 className="font-display text-lg font-semibold text-[#e8c67e]">Purchase Orders ({inv.purchase_orders.length})</h3>
            <div className="mt-2 space-y-2 max-h-40 overflow-y-auto">
              {inv.purchase_orders.length === 0 ? (
                <p className="text-[#cbb694]">No purchase orders yet. Click &ldquo;Raise PO&rdquo; above to create one.</p>
              ) : (
                inv.purchase_orders.map((po: any) => (
                  <div key={po.id} className="flex items-center justify-between rounded-xl border border-white/10 bg-black/25 px-3 py-2">
                    <div>
                      <p className="font-semibold text-[#faf5ec]">{po.id} • {po.ingredient_id} ({po.qty})</p>
                      <p className="text-[10px] text-[#cbb694]">₹{po.total_cost} • Status: {po.status}</p>
                    </div>
                    {po.status !== "received" && (
                      <button type="button" onClick={() => handleReceivePO(po.id)} className="rounded-lg bg-emerald-600 px-3 py-1 font-semibold text-white">Receive Goods</button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-white/15 bg-[#1c120d] p-4 text-xs">
            <h3 className="font-display text-lg font-semibold text-[#e8c67e]">Stock Movement Ledger (Auto Recipe + Manual)</h3>
            <div className="mt-2 space-y-1.5 max-h-44 overflow-y-auto text-[11px] text-[#cbb694]">
              {inv.ledger.length === 0 ? (
                <p>Complete a Kitchen ticket in Phase 11 or record stock movement to view live ledger deductions.</p>
              ) : (
                inv.ledger.map((l: any) => (
                  <div key={l.id} className="flex justify-between border-b border-white/5 py-1">
                    <span>{l.ingredient_id} • {l.movement_type} ({l.reference})</span>
                    <span className={l.delta_qty < 0 ? "text-amber-300" : "text-emerald-300"}>
                      {l.delta_qty > 0 ? `+${l.delta_qty}` : l.delta_qty}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
