"use client";

import React, { useState } from "react";
import { AlertTriangle, CheckCircle2, Lock, QrCode, RefreshCw, ShieldAlert } from "lucide-react";
import { useGuestSession } from "@/context/GuestSessionContext";
import { processSandboxPayment } from "@/lib/restaurantService";

interface Phase9PaymentProps {
  onBackToCheckout: () => void;
  onPaymentConfirmed: () => void;
}

export function Phase9Payment({
  onBackToCheckout,
  onPaymentConfirmed,
}: Phase9PaymentProps) {
  const { activeOrder, setActiveOrder, clearCart, paymentMethods } = useGuestSession();
  const [processing, setProcessing] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [attemptKey, setAttemptKey] = useState(() => `pay_${Date.now()}`);

  if (!activeOrder) return null;

  const pmMeta = paymentMethods.find((p) => p.id === activeOrder.paymentMethod);

  const runPayment = async (outcome: "success" | "fail" | "cancel") => {
    if (processing) return;
    setProcessing(true);
    setFailed(false);
    setStatusMsg(null);

    const res = await processSandboxPayment({
      idempotencyKey: `${attemptKey}_${outcome}`,
      orderRef: activeOrder.orderRef,
      paymentMethod: activeOrder.paymentMethod,
      simulateOutcome: outcome,
    });

    setProcessing(false);
    if (res.order) setActiveOrder(res.order);

    if (res.status === "success") {
      clearCart();
      onPaymentConfirmed();
    } else if (res.status === "failed") {
      setFailed(true);
      setStatusMsg(res.message);
      setAttemptKey(`pay_${Date.now()}`);
    } else {
      onBackToCheckout();
    }
  };

  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center overflow-y-auto bg-[#140d09]/92 px-4 py-20 backdrop-blur-md">
      <div className="w-full max-w-lg rounded-3xl border border-[#d8b162]/30 bg-[#1c120d] p-6 text-[#faf5ec] shadow-2xl sm:p-8">
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div>
            <p className="text-[10px] font-semibold tracking-[0.2em] text-[#d8b162] uppercase">
              Order {activeOrder.orderRef}
            </p>
            <h1 className="mt-1 font-display text-3xl font-semibold">Payment Confirmation</h1>
          </div>
          <Lock className="h-5 w-5 text-[#d8b162]" />
        </div>

        {/* Transparent Development Sandbox Notice */}
        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-400/35 bg-amber-500/10 p-3 text-xs text-amber-100">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
          <p>
            <strong>Development / Sandbox Payment Gateway:</strong> No real bank charges occur and raw card numbers are never stored. Test both confirmation and declined/retry flows below.
          </p>
        </div>

        <div className="mt-5 rounded-2xl border border-white/10 bg-black/25 p-4 text-center">
          <p className="text-xs text-[#cbb694]">Final Payable Amount</p>
          <p className="mt-1 font-crest text-4xl font-bold text-[#e8c67e]">
            ₹{activeOrder.quote.finalPayable}
          </p>
          <p className="mt-2 text-xs text-[#e8dcc8]">
            Method: <strong className="text-[#faf5ec]">{pmMeta?.label ?? activeOrder.paymentMethod}</strong>
          </p>

          {(activeOrder.paymentMethod === "qr" || activeOrder.paymentMethod === "upi") && (
            <div className="mx-auto mt-4 flex h-28 w-28 flex-col items-center justify-center rounded-2xl border border-[#d8b162]/40 bg-white/95 text-[#1a1008]">
              <QrCode className="h-16 w-16" />
              <span className="text-[9px] font-bold tracking-wider uppercase">SANDBOX UPI QR</span>
            </div>
          )}
        </div>

        {failed && statusMsg && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-red-400/40 bg-red-500/15 p-3 text-xs text-red-200">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{statusMsg}</span>
          </div>
        )}

        <div className="mt-6 space-y-2.5">
          <button
            type="button"
            disabled={processing}
            onClick={() => runPayment("success")}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#d8b162] px-6 py-3.5 text-xs font-bold tracking-[0.12em] text-[#1a1008] uppercase hover:bg-[#e5c278] disabled:opacity-50"
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>
              {processing
                ? "Verifying..."
                : pmMeta?.isSandboxOnline
                  ? `Complete Sandbox Payment (₹${activeOrder.quote.finalPayable})`
                  : `Confirm Order (${pmMeta?.label})`}
            </span>
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={processing}
              onClick={() => runPayment("fail")}
              className="inline-flex items-center justify-center gap-1.5 rounded-full border border-red-400/35 bg-red-500/10 px-4 py-2.5 text-xs font-medium text-red-200 hover:bg-red-500/20"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Test Decline &amp; Retry</span>
            </button>

            <button
              type="button"
              disabled={processing}
              onClick={() => runPayment("cancel")}
              className="rounded-full border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-medium text-[#e8dcc8] hover:border-white/35"
            >
              Cancel &amp; Edit
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
