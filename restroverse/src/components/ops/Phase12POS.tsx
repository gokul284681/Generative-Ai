"use client";

import React, { useState } from "react";
import { Plus, ShoppingBag, XCircle } from "lucide-react";
import { createGuestOrder } from "@/lib/restaurantService";
import { opsApi, type StaffRole } from "@/lib/opsService";
import type { DiningTable, MenuItem, OrderMode, OrderRecord } from "@/types/restroverse";

interface Phase12POSProps {
  role: StaffRole;
  orders: OrderRecord[];
  tables: DiningTable[];
  menuItems: MenuItem[];
  onRefresh: () => void;
}

export function Phase12POS({ role, orders, tables, menuItems, onRefresh }: Phase12POSProps) {
  const [orderMode, setOrderMode] = useState<OrderMode>("dine-in");
  const [customerName, setCustomerName] = useState("Walk-In Guest");
  const [mobile, setMobile] = useState("9842100000");
  const [tableId, setTableId] = useState<string>(tables.find((t) => t.status === "available")?.id || "T1");
  const [couponCode, setCouponCode] = useState<string>("");
  const [posCart, setPosCart] = useState<Array<{ item: MenuItem; qty: number }>>([]);
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const activeItems = menuItems.filter((m) => m.available);

  const addDish = (item: MenuItem) => {
    setPosCart((prev) => {
      const ex = prev.find((p) => p.item.id === item.id);
      if (ex) return prev.map((p) => (p.item.id === item.id ? { ...p, qty: p.qty + 1 } : p));
      return [...prev, { item, qty: 1 }];
    });
  };

  const subtotal = posCart.reduce((s, c) => s + c.item.price * c.qty, 0);

  const handleSubmitOrder = async () => {
    if (posCart.length === 0 || submitting) return;
    setSubmitting(true);
    setMsg(null);
    const res = await createGuestOrder({
      idempotencyKey: `pos_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      sessionId: `staff_${role}`,
      orderMode,
      customerName,
      mobileNumber: mobile,
      tableId: orderMode === "dine-in" ? tableId : undefined,
      guestCount: 2,
      pickupSlot: orderMode === "takeaway" ? "Counter Ready (~20 mins)" : undefined,
      deliveryZoneId: "karaikudi-core",
      deliveryAddress: orderMode === "delivery" ? { zoneName: "Karaikudi Heritage Core", house: "POS Order", street: "Main Rd", area: "Karaikudi", city: "Karaikudi", landmark: "" } : undefined,
      couponCode: couponCode || undefined,
      cart: posCart.map((c) => ({ cartKey: c.item.id, item: c.item, quantity: c.qty, selectedCustomizations: {} })),
      paymentMethod: orderMode === "dine-in" ? "pay_at_table" : orderMode === "takeaway" ? "pay_at_counter" : "cash_on_delivery",
    });
    setSubmitting(false);
    if (res.ok && res.order) {
      setMsg(`Created POS Order ${res.order.orderRef} & routed to Kitchen!`);
      setPosCart([]);
      onRefresh();
    } else {
      setMsg(res.error || "Failed to submit POS order");
    }
  };

  const handleCancel = async (orderRef: string) => {
    await opsApi.kdsTransition(role, orderRef, "cancel", "Cancelled from Staff POS");
    onRefresh();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-semibold text-[#faf5ec]">
          Phase 12 — Staff Point-of-Sale (POS)
        </h2>
        <p className="text-xs text-[#cbb694]">
          Create manual walk-in/phone orders using the live menu &amp; manage active tickets across Dine-In, Takeaway &amp; Delivery.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Quick POS Catalogue */}
        <div className="rounded-2xl border border-white/15 bg-[#1c120d] p-4 lg:col-span-2">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-lg font-semibold text-[#e8c67e]">Active POS Menu ({activeItems.length})</h3>
            <div className="flex gap-1.5">
              {(["dine-in", "takeaway", "delivery"] as OrderMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setOrderMode(m)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                    orderMode === m ? "bg-[#d8b162] text-[#1a1008]" : "border border-white/15 bg-white/5 text-[#e8dcc8]"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div className="grid max-h-[380px] gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
            {activeItems.map((it) => (
              <button
                key={it.id}
                type="button"
                onClick={() => addDish(it)}
                className="flex items-center justify-between rounded-xl border border-white/10 bg-black/25 px-3 py-2 text-left text-xs hover:border-[#d8b162]"
              >
                <div>
                  <p className="font-semibold text-[#faf5ec]">{it.name}</p>
                  <p className="text-[10px] text-[#cbb694]">₹{it.price} • {it.isVeg ? "Veg" : "Non-Veg"}</p>
                </div>
                <Plus className="h-4 w-4 text-[#d8b162]" />
              </button>
            ))}
          </div>
        </div>

        {/* POS Ticket Builder */}
        <div className="flex flex-col justify-between rounded-2xl border border-white/15 bg-[#1c120d] p-4">
          <div className="space-y-3">
            <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-[#e8c67e]">
              <ShoppingBag className="h-4 w-4" /> New Staff Ticket
            </h3>
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Guest Name"
              className="w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs text-[#faf5ec]"
            />
            <input
              type="tel"
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              placeholder="Mobile"
              className="w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs text-[#faf5ec]"
            />
            {orderMode === "dine-in" && (
              <select
                value={tableId}
                onChange={(e) => setTableId(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#140d09] px-3 py-2 text-xs text-[#faf5ec]"
              >
                {tables.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.number} ({t.location} • {t.status})
                  </option>
                ))}
              </select>
            )}

            <div className="max-h-40 space-y-1.5 overflow-y-auto border-t border-white/10 pt-2 text-xs">
              {posCart.map((c) => (
                <div key={c.item.id} className="flex justify-between">
                  <span>{c.qty}× {c.item.name}</span>
                  <span className="text-[#e8c67e]">₹{c.item.price * c.qty}</span>
                </div>
              ))}
              {posCart.length === 0 && <p className="text-[#a89274]">Tap dishes on the left to add.</p>}
            </div>

            <select
              aria-label="Apply permitted offer"
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-[#140d09] px-3 py-2 text-xs text-[#e8dcc8]"
            >
              <option value="">No Staff Discount / Promo</option>
              <option value="VANAKKAM10">VANAKKAM10 (10% Off ₹300+)</option>
              <option value="VIRUNDHU50">VIRUNDHU50 (₹50 Off ₹500+)</option>
            </select>
          </div>

          <div className="mt-4 border-t border-white/10 pt-3">
            <div className="flex justify-between text-sm font-bold">
              <span>Subtotal (excl. 5% GST)</span>
              <span className="text-[#e8c67e]">₹{subtotal}</span>
            </div>
            {msg && <p className="mt-2 text-xs text-emerald-300">{msg}</p>}
            <button
              type="button"
              disabled={posCart.length === 0 || submitting}
              onClick={handleSubmitOrder}
              className="mt-3 w-full rounded-full bg-[#d8b162] py-2.5 text-xs font-bold text-[#1a1008] uppercase disabled:opacity-45"
            >
              {submitting ? "Sending..." : "Submit Order to Kitchen"}
            </button>
          </div>
        </div>
      </div>

      {/* Live Orders Queue */}
      <div className="rounded-2xl border border-white/15 bg-[#1c120d] p-4">
        <h3 className="font-display text-lg font-semibold text-[#faf5ec]">All Persisted Orders ({orders.length})</h3>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-white/10 text-[#cbb694]">
              <tr>
                <th className="py-2 pr-3">Ref</th>
                <th className="py-2 pr-3">Guest / Table</th>
                <th className="py-2 pr-3">Mode</th>
                <th className="py-2 pr-3">Kitchen</th>
                <th className="py-2 pr-3">Payment</th>
                <th className="py-2 pr-3">Total</th>
                <th className="py-2">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {orders.map((o: any) => (
                <tr key={o.orderRef}>
                  <td className="py-2.5 pr-3 font-semibold text-[#e8c67e]">{o.orderRef}</td>
                  <td className="py-2.5 pr-3">{o.customerName} {o.tableNumber ? `(${o.tableNumber})` : ""}</td>
                  <td className="py-2.5 pr-3 capitalize">{o.orderMode}</td>
                  <td className="py-2.5 pr-3 uppercase">{o.kitchenStatus}</td>
                  <td className="py-2.5 pr-3 uppercase">{o.paymentStatus}</td>
                  <td className="py-2.5 pr-3 font-semibold">₹{o.quote.finalPayable}</td>
                  <td className="py-2.5">
                    {!["completed", "cancelled", "rejected"].includes(o.kitchenStatus) && (
                      <button
                        type="button"
                        onClick={() => handleCancel(o.orderRef)}
                        className="inline-flex items-center gap-1 text-red-300 hover:underline"
                      >
                        <XCircle className="h-3.5 w-3.5" /> Cancel
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
