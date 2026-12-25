"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  Clock,
  FileText,
  Home,
  RefreshCw,
  RotateCcw,
  Star,
} from "lucide-react";
import { useGuestSession } from "@/context/GuestSessionContext";
import {
  advanceOrderStage,
  connectOrderWebSocket,
  fetchOrderStatus,
  submitOrderFeedback,
} from "@/lib/restaurantService";

interface Phase10OrderTrackingProps {
  onReturnMansion: () => void;
  onBrowseMenu: () => void;
}

export function Phase10OrderTracking({
  onReturnMansion,
  onBrowseMenu,
}: Phase10OrderTrackingProps) {
  const { activeOrder, setActiveOrder, addToCart, menuItems, setCartOpen } = useGuestSession();
  const [showReceipt, setShowReceipt] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [feedbackSaved, setFeedbackSaved] = useState(false);

  useEffect(() => {
    if (!activeOrder?.orderRef) return;
    const disconnect = connectOrderWebSocket(activeOrder.orderRef, (updated) => {
      setActiveOrder(updated);
    });
    return disconnect;
  }, [activeOrder?.orderRef, setActiveOrder]);

  if (!activeOrder) return null;

  const currentStage = activeOrder.stages[activeOrder.currentStageIndex] ?? activeOrder.stages[0];

  const handleRefresh = async () => {
    const fresh = await fetchOrderStatus(activeOrder.orderRef);
    if (fresh) setActiveOrder(fresh);
  };

  const handleSimulateKitchenProgress = async () => {
    const next = await advanceOrderStage(activeOrder.orderRef);
    if (next) setActiveOrder(next);
  };

  const handleReorder = () => {
    activeOrder.items.forEach((oi) => {
      const dish = menuItems.find((m) => m.id === oi.itemId);
      if (dish) addToCart(dish, oi.customizations, oi.quantity, oi.specialInstructions);
    });
    setCartOpen(true);
    onBrowseMenu();
  };

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const updated = await submitOrderFeedback(activeOrder.orderRef, rating, comment);
    if (updated) setActiveOrder(updated);
    setFeedbackSaved(true);
  };

  return (
    <div className="fixed inset-0 z-20 overflow-y-auto bg-[#140d09]/92 px-3.5 pt-20 pb-24 backdrop-blur-md sm:px-8 sm:pt-24">
      <div className="mx-auto max-w-4xl space-y-5">
        {/* Confirmation Banner */}
        <div className="rounded-3xl border border-[#d8b162]/35 bg-[#1c120d] p-6 shadow-2xl sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-3.5 py-1 text-xs font-semibold text-emerald-200">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                <span>Order Confirmed • {activeOrder.orderRef}</span>
              </div>
              <h1 className="mt-3 font-display text-3xl font-semibold text-[#faf5ec] sm:text-4xl">
                Nandri, {activeOrder.customerName}!
              </h1>
              <p className="mt-1 text-xs text-[#e8dcc8] sm:text-sm">
                Chef Bruno &amp; our Karaikudi kitchen team are preparing your{" "}
                <strong className="text-[#e8c67e] capitalize">{activeOrder.orderMode}</strong> order.
                {activeOrder.transactionRef && ` Ref: ${activeOrder.transactionRef}`}
              </p>
            </div>

            <div className="text-left sm:text-right">
              <p className="text-[11px] text-[#cbb694] uppercase">Payment Status</p>
              <p className="font-crest text-sm font-bold text-[#e8c67e] uppercase">
                {activeOrder.paymentStatus.replace("_", " ")} • ₹{activeOrder.quote.finalPayable}
              </p>
              <p className="mt-1 inline-flex items-center gap-1 text-xs text-[#cbb694]">
                <Clock className="h-3.5 w-3.5 text-[#d8b162]" />
                <span>Est. ~{activeOrder.quote.estimatedPrepMinutes} mins</span>
              </p>
            </div>
          </div>

          {/* Chef Bruno Companion Announcement */}
          <div className="mt-5 rounded-2xl border border-[#d8b162]/25 bg-black/25 p-4">
            <p className="text-[10px] font-semibold tracking-[0.2em] text-[#d8b162] uppercase">
              Chef Bruno • Live Kitchen Companion
            </p>
            <p className="mt-1 font-display text-xl text-[#faf5ec]">
              &ldquo;{currentStage?.label} ({currentStage?.tamilLabel})&rdquo;
            </p>
          </div>

          {/* Backend-Driven Order Stage Journey */}
          <div className="mt-6 space-y-2.5">
            {activeOrder.stages.map((st, idx) => {
              const isCurrent = idx === activeOrder.currentStageIndex;
              return (
                <div
                  key={st.key}
                  className={`flex items-center justify-between rounded-xl border px-4 py-2.5 text-xs transition-all ${
                    st.completed
                      ? isCurrent
                        ? "border-[#d8b162] bg-[#d8b162]/15 text-[#faf5ec]"
                        : "border-emerald-500/35 bg-emerald-500/10 text-emerald-100"
                      : "border-white/10 bg-white/5 text-[#a89274]"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold ${
                        st.completed ? "bg-[#d8b162] text-[#1a1008]" : "bg-white/10 text-[#cbb694]"
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <div>
                      <p className="font-semibold">{st.label}</p>
                      <p className="text-[10px] opacity-80">{st.tamilLabel}</p>
                    </div>
                  </div>
                  <span className="text-[10px]">
                    {st.completed ? (st.isConfirmedOperationalEvent ? "Confirmed" : "Done") : "Pending"}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Actions */}
          <div className="mt-5 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={handleRefresh}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-4 py-2 text-xs text-[#faf5ec] hover:border-[#d8b162]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Refresh Live Status</span>
            </button>

            {activeOrder.currentStageIndex + 1 < activeOrder.stages.length && (
              <button
                type="button"
                onClick={handleSimulateKitchenProgress}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#d8b162]/45 bg-[#d8b162]/10 px-4 py-2 text-xs font-medium text-[#e8c67e] hover:bg-[#d8b162]/20"
              >
                <span>Advance Kitchen Milestone (Dev Test)</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowReceipt((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-4 py-2 text-xs text-[#faf5ec] hover:border-[#d8b162]"
            >
              <FileText className="h-3.5 w-3.5" />
              <span>{showReceipt ? "Hide Receipt" : "View Itemized Receipt"}</span>
            </button>

            <button
              type="button"
              onClick={handleReorder}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-4 py-2 text-xs text-[#faf5ec] hover:border-[#d8b162]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reorder Items</span>
            </button>

            <button
              type="button"
              onClick={onReturnMansion}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#d8b162] px-5 py-2 text-xs font-bold text-[#1a1008]"
            >
              <Home className="h-3.5 w-3.5" />
              <span>Back to Mansion</span>
            </button>
          </div>
        </div>

        {/* Receipt View */}
        {showReceipt && (
          <div className="rounded-3xl border border-white/15 bg-[#faf5ec] p-6 text-[#1a1008] shadow-xl">
            <div className="flex justify-between border-b border-black/15 pb-3">
              <div>
                <h2 className="font-crest text-xl font-bold">RESTROVERSE CHETTINAD</h2>
                <p className="text-xs text-neutral-600">742 Athangudi Promenade • Development Receipt</p>
              </div>
              <div className="text-right text-xs">
                <p className="font-bold">{activeOrder.orderRef}</p>
                <p>{new Date(activeOrder.createdAt).toLocaleString()}</p>
              </div>
            </div>
            <div className="mt-3 space-y-1.5 text-xs">
              {activeOrder.items.map((it, i) => (
                <div key={i} className="flex justify-between">
                  <span>{it.name} × {it.quantity}</span>
                  <span>₹{it.lineTotal}</span>
                </div>
              ))}
              <div className="border-t border-black/15 pt-2 flex justify-between font-bold">
                <span>Total Paid / Due (incl. 5% GST)</span>
                <span>₹{activeOrder.quote.finalPayable}</span>
              </div>
            </div>
          </div>
        )}

        {/* Experience Feedback */}
        <form onSubmit={handleFeedbackSubmit} className="rounded-3xl border border-white/15 bg-[#1c120d] p-5 sm:p-6">
          <h3 className="font-display text-xl font-semibold text-[#faf5ec]">
            Share Your Chettinad Hospitality Experience
          </h3>
          {feedbackSaved ? (
            <p className="mt-2 text-xs text-emerald-300">
              Nandri! Your {rating}-star rating has been recorded on order {activeOrder.orderRef}.
            </p>
          ) : (
            <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setRating(s)}
                    aria-label={`Rate ${s} stars`}
                    className="p-1"
                  >
                    <Star className={`h-5 w-5 ${s <= rating ? "fill-[#d8b162] text-[#d8b162]" : "text-white/25"}`} />
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Tell Chef Bruno what you loved..."
                className="flex-1 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs text-[#faf5ec]"
              />
              <button
                type="submit"
                className="rounded-full bg-[#d8b162] px-5 py-2 text-xs font-bold text-[#1a1008]"
              >
                Submit Feedback
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
