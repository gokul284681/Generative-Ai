"use client";

import React, { useEffect, useState } from "react";
import { Download, IndianRupee, Receipt } from "lucide-react";
import { opsApi, type StaffRole } from "@/lib/opsService";

interface Phase14BillingProps {
  role: StaffRole;
  orders: any[];
  onRefresh: () => void;
}

export function Phase14Billing({ role, orders, onRefresh }: Phase14BillingProps) {
  const [shifts, setShifts] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [payAmount, setPayAmount] = useState<Record<string, string>>({});
  const [payMethod, setPayMethod] = useState<Record<string, string>>({});
  const [refundReason, setRefundReason] = useState("Guest service adjustment");
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const loadBilling = async () => {
    try {
      const res = await opsApi.getShifts(role);
      setShifts(res.shifts);
      setTransactions(res.transactions);
    } catch (e: any) {
      setErr(e.message);
    }
  };

  useEffect(() => {
    loadBilling();
  }, [role, orders.length]);

  const openShift = shifts.find((s) => s.status === "open");

  const handleSplitPay = async (order: any) => {
    setErr(null);
    setMsg(null);
    const due = order.quote.finalPayable - order.paidAmount;
    const amt = Number(payAmount[order.orderRef] || due);
    const meth = payMethod[order.orderRef] || "cash";
    try {
      await opsApi.recordPayment(role, order.orderRef, amt, meth);
      setMsg(`Recorded ₹${amt} (${meth}) for ${order.orderRef}`);
      await loadBilling();
      onRefresh();
    } catch (e: any) {
      setErr(e.message);
    }
  };

  const handleRefund = async (order: any) => {
    setErr(null);
    setMsg(null);
    const netPaid = order.paidAmount - order.refundedAmount;
    if (netPaid <= 0) return;
    try {
      await opsApi.issueRefund(role, order.orderRef, netPaid, refundReason);
      setMsg(`Refunded ₹${netPaid} on ${order.orderRef}`);
      await loadBilling();
      onRefresh();
    } catch (e: any) {
      setErr(e.message);
    }
  };

  const exportCsv = () => {
    const rows = [
      ["OrderRef", "Date", "Mode", "Guest", "Subtotal", "GST(5%)", "Total", "Paid", "Status"],
      ...orders.map((o) => [
        o.orderRef,
        o.createdAt,
        o.orderMode,
        o.customerName,
        o.quote.itemsSubtotal + o.quote.customizationCharges,
        o.quote.taxAmount,
        o.quote.finalPayable,
        o.paidAmount,
        o.paymentStatus,
      ]),
    ];
    const csv = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "restroverse-billing-report.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#faf5ec]">
            Phase 14 — Cashier, Billing &amp; Shift Reconciliation
          </h2>
          <p className="text-xs text-[#cbb694]">
            Configurable 5% GST calculation • Split/Partial payments • Manager-audited refunds • Shift cash reconciliation.
          </p>
        </div>

        <button
          type="button"
          onClick={exportCsv}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#d8b162]/50 bg-[#d8b162]/15 px-4 py-2 text-xs font-semibold text-[#e8c67e]"
        >
          <Download className="h-3.5 w-3.5" /> Export Sales CSV
        </button>
      </div>

      {err && <div className="rounded-xl border border-red-400/40 bg-red-500/15 px-4 py-2 text-xs text-red-200">{err}</div>}
      {msg && <div className="rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-4 py-2 text-xs text-emerald-200">{msg}</div>}

      {/* Cashier Shift Panel */}
      <div className="rounded-2xl border border-white/15 bg-[#1c120d] p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[10px] font-semibold tracking-wider text-[#d8b162] uppercase">Cashier Shift Drawer</p>
            {openShift ? (
              <div className="mt-1 text-xs text-[#e8dcc8]">
                <p className="text-base font-bold text-[#faf5ec]">{openShift.id} ({openShift.cashier_name})</p>
                <p className="mt-1">
                  Opening: ₹{openShift.opening_cash} • Cash Sales: ₹{openShift.cash_sales} • Expected Drawer:{" "}
                  <strong className="text-[#e8c67e]">
                    ₹{openShift.opening_cash + openShift.cash_sales + openShift.cash_additions - openShift.cash_withdrawals}
                  </strong>
                </p>
              </div>
            ) : (
              <p className="mt-1 text-xs text-[#cbb694]">No active shift open.</p>
            )}
          </div>

          <div className="flex flex-wrap gap-2 text-xs">
            {openShift ? (
              <>
                <button
                  type="button"
                  onClick={async () => {
                    await opsApi.manageShift(role, "cash_in", 500);
                    loadBilling();
                  }}
                  className="rounded-lg border border-white/15 px-3 py-1.5 hover:border-[#d8b162]"
                >
                  +₹500 Cash Add
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const exp = openShift.opening_cash + openShift.cash_sales + openShift.cash_additions - openShift.cash_withdrawals;
                    await opsApi.manageShift(role, "close", exp);
                    loadBilling();
                  }}
                  className="rounded-lg bg-[#8d3326] px-3.5 py-1.5 font-semibold text-white"
                >
                  Close &amp; Reconcile Shift
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={async () => {
                  await opsApi.manageShift(role, "open", 5000, role);
                  loadBilling();
                }}
                className="rounded-lg bg-[#d8b162] px-4 py-2 font-bold text-[#1a1008]"
              >
                Open New Shift (₹5,000 Float)
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Active & Paid Bills */}
      <div className="grid gap-4 md:grid-cols-2">
        {orders.map((ord) => {
          const due = Math.max(0, ord.quote.finalPayable - ord.paidAmount);
          return (
            <div key={ord.orderRef} className="rounded-2xl border border-white/15 bg-[#1c120d] p-4 text-xs">
              <div className="flex items-start justify-between border-b border-white/10 pb-2.5">
                <div>
                  <p className="flex items-center gap-1.5 font-crest text-sm font-bold text-[#e8c67e]">
                    <Receipt className="h-4 w-4" /> {ord.orderRef}
                  </p>
                  <p className="text-[#cbb694]">{ord.customerName} • {ord.orderMode}</p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-[#faf5ec]">Total: ₹{ord.quote.finalPayable}</p>
                  <p className="text-[11px] text-emerald-300">Paid: ₹{ord.paidAmount} • Due: ₹{due}</p>
                </div>
              </div>

              <div className="mt-2 flex justify-between text-[11px] text-[#cbb694]">
                <span>Subtotal: ₹{ord.quote.itemsSubtotal + ord.quote.customizationCharges}</span>
                <span>GST (5%): ₹{ord.quote.taxAmount}</span>
                <span className="uppercase">{ord.paymentStatus}</span>
              </div>

              {due > 0 && (
                <div className="mt-3 flex gap-2">
                  <input
                    type="number"
                    placeholder={String(due)}
                    value={payAmount[ord.orderRef] ?? ""}
                    onChange={(e) => setPayAmount((p) => ({ ...p, [ord.orderRef]: e.target.value }))}
                    className="w-24 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-[#faf5ec]"
                  />
                  <select
                    value={payMethod[ord.orderRef] ?? "cash"}
                    onChange={(e) => setPayMethod((p) => ({ ...p, [ord.orderRef]: e.target.value }))}
                    className="rounded-lg border border-white/15 bg-[#140d09] px-2.5 py-1.5"
                  >
                    <option value="cash">Cash</option>
                    <option value="upi">UPI</option>
                    <option value="card">Card</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => handleSplitPay(ord)}
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-[#d8b162] px-3 py-1.5 font-bold text-[#1a1008]"
                  >
                    <IndianRupee className="h-3.5 w-3.5" /> Collect Split / Full
                  </button>
                </div>
              )}

              {ord.paidAmount - ord.refundedAmount > 0 && (role === "Owner" || role === "Manager") && (
                <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-white/5 pt-2">
                  <input
                    type="text"
                    value={refundReason}
                    onChange={(e) => setRefundReason(e.target.value)}
                    className="flex-1 rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-[11px]"
                  />
                  <button
                    type="button"
                    onClick={() => handleRefund(ord)}
                    className="rounded-lg border border-red-400/40 bg-red-500/15 px-3 py-1 text-[11px] font-semibold text-red-200"
                  >
                    Issue Refund
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Audit Transactions */}
      {transactions.length > 0 && (
        <div className="rounded-2xl border border-white/15 bg-[#1c120d] p-4 text-xs">
          <h3 className="font-display text-lg font-semibold text-[#faf5ec]">Recent Payment Audit Ledger</h3>
          <div className="mt-2 space-y-1 text-[11px] text-[#cbb694]">
            {transactions.slice(0, 8).map((tx) => (
              <div key={tx.id} className="flex justify-between border-b border-white/5 py-1">
                <span>{tx.transaction_ref} • {tx.order_ref} ({tx.method})</span>
                <span className={tx.is_refund ? "text-red-300" : "text-emerald-300"}>
                  {tx.is_refund ? "−" : "+"}₹{tx.amount} ({tx.status})
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
