"use client";

import React, { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, ShieldCheck } from "lucide-react";
import { useGuestSession } from "@/context/GuestSessionContext";
import { createGuestOrder } from "@/lib/restaurantService";
import type { PaymentMethodId } from "@/types/restroverse";

interface Phase8CheckoutProps {
  onBackToMenu: () => void;
  onEditCart: () => void;
  onProceedToPayment: () => void;
}

export function Phase8Checkout({
  onBackToMenu,
  onEditCart,
  onProceedToPayment,
}: Phase8CheckoutProps) {
  const {
    sessionId,
    orderMode,
    heldTable,
    guestName,
    setGuestName,
    guestMobile,
    setGuestMobile,
    guestCount,
    setGuestCount,
    pickupSlot,
    selectedDeliveryZone,
    deliveryAddress,
    setDeliveryAddress,
    cart,
    cartQuote,
    appliedCoupon,
    paymentMethods,
    setActiveOrder,
  } = useGuestSession();

  const availableMethods = useMemo(
    () => paymentMethods.filter((m) => m.modes.includes(orderMode ?? "dine-in")),
    [paymentMethods, orderMode]
  );
  const [selectedPayMethod, setSelectedPayMethod] = useState<PaymentMethodId>(
    availableMethods[0]?.id ?? "upi"
  );
  const [deliveryInstructions, setDeliveryInstructions] = useState("");
  const [consentRemember, setConsentRemember] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Stable idempotency key per checkout attempt
  const [idemKey] = useState(() => `ord_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);

    if (guestName.trim().length < 2) {
      setError("Please enter your full name so our Chettinad hosts can address you.");
      return;
    }
    if (!/^\+?[0-9\s-]{8,15}$/.test(guestMobile.trim())) {
      setError("Please enter a valid 8–15 digit mobile number.");
      return;
    }
    if (orderMode === "delivery") {
      if (!selectedDeliveryZone.serviceable) {
        setError("Selected delivery zone is outside service coverage.");
        return;
      }
      if (!deliveryAddress.house.trim() || !deliveryAddress.street.trim()) {
        setError("Please complete your house/building and street address for delivery.");
        return;
      }
    }

    if (consentRemember && typeof window !== "undefined") {
      try {
        window.localStorage.setItem("rv_guest_profile", JSON.stringify({ guestName, guestMobile }));
      } catch {
        // ignore
      }
    }

    setSubmitting(true);
    const res = await createGuestOrder({
      idempotencyKey: idemKey,
      sessionId,
      orderMode: orderMode ?? "dine-in",
      customerName: guestName.trim(),
      mobileNumber: guestMobile.trim(),
      tableId: heldTable?.id,
      guestCount,
      pickupSlot,
      deliveryZoneId: selectedDeliveryZone.id,
      deliveryAddress:
        orderMode === "delivery"
          ? {
              zoneName: selectedDeliveryZone.name,
              house: deliveryAddress.house,
              street: deliveryAddress.street,
              area: deliveryAddress.area,
              city: deliveryAddress.city,
              landmark: deliveryAddress.landmark,
              pincode: deliveryAddress.pincode || "",
              instructions: deliveryInstructions,
            }
          : undefined,
      couponCode: appliedCoupon,
      cart,
      paymentMethod: selectedPayMethod,
    });
    setSubmitting(false);

    if (!res.ok || !res.order) {
      setError(res.error || "Unable to place order. Please review your details.");
      return;
    }

    setActiveOrder(res.order);
    onProceedToPayment();
  };

  return (
    <div className="fixed inset-0 z-20 overflow-y-auto bg-[#140d09]/92 px-3.5 pt-20 pb-24 backdrop-blur-md sm:px-8 sm:pt-24">
      <div className="mx-auto max-w-4xl">
        <button
          type="button"
          onClick={onBackToMenu}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#d8b162] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Menu</span>
        </button>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="font-display text-3xl font-semibold text-[#faf5ec] sm:text-4xl">
              Guest-First Checkout
            </h1>
            <p className="mt-0.5 text-xs text-[#cbb694]">
              No registration, password, or OTP required. Enter your name &amp; mobile to confirm your Chettinad order.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/10 px-3 py-1 text-[11px] text-emerald-200">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Guest Session Active</span>
          </span>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 grid gap-6 lg:grid-cols-5">
          {/* Left: Customer & Mode Form */}
          <div className="space-y-5 rounded-3xl border border-white/15 bg-[#1c120d]/90 p-5 sm:p-6 lg:col-span-3">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#e8c67e]">
                1. Guest Contact Information
              </h2>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs text-[#cbb694]">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    placeholder="e.g. Karthik Subramanian"
                    className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm text-[#faf5ec] focus:border-[#d8b162] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#cbb694]">Mobile Number *</label>
                  <input
                    type="tel"
                    required
                    value={guestMobile}
                    onChange={(e) => setGuestMobile(e.target.value)}
                    placeholder="+91 98421 00000"
                    className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm text-[#faf5ec] focus:border-[#d8b162] focus:outline-none"
                  />
                </div>
              </div>
              <label className="mt-3 flex cursor-pointer items-center gap-2 text-xs text-[#cbb694]">
                <input
                  type="checkbox"
                  checked={consentRemember}
                  onChange={(e) => setConsentRemember(e.target.checked)}
                  className="accent-[#d8b162]"
                />
                <span>Save my name &amp; mobile on this device for future visits (optional)</span>
              </label>
            </div>

            {/* Order-Mode Specifics */}
            <div className="border-t border-white/10 pt-4">
              <h2 className="font-display text-xl font-semibold text-[#e8c67e]">
                2. {orderMode === "dine-in" ? "Dine-In Table Reference" : orderMode === "takeaway" ? "Takeaway Collection" : "Delivery Address"}
              </h2>

              {orderMode === "dine-in" && (
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-white/10 bg-white/5 p-3 text-xs">
                    <span className="text-[#cbb694]">Assigned Table</span>
                    <p className="mt-0.5 font-semibold text-[#faf5ec]">
                      {heldTable ? `Table ${heldTable.number} (${heldTable.location})` : "Walk-In Host Assignment"}
                    </p>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-[#cbb694]">Number of Guests</label>
                    <input
                      type="number"
                      min={1}
                      max={16}
                      value={guestCount}
                      onChange={(e) => setGuestCount(Math.max(1, Number(e.target.value)))}
                      className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-sm text-[#faf5ec]"
                    />
                  </div>
                </div>
              )}

              {orderMode === "takeaway" && (
                <div className="mt-3 rounded-xl border border-white/10 bg-white/5 p-3.5 text-xs">
                  <p className="font-semibold text-[#faf5ec]">Mugappu North Teak Takeaway Counter</p>
                  <p className="mt-1 text-[#cbb694]">Collection Window: {pickupSlot}</p>
                </div>
              )}

              {orderMode === "delivery" && (
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    required
                    placeholder="House / Building *"
                    value={deliveryAddress.house}
                    onChange={(e) => setDeliveryAddress((p) => ({ ...p, house: e.target.value }))}
                    className="rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs text-[#faf5ec]"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Street *"
                    value={deliveryAddress.street}
                    onChange={(e) => setDeliveryAddress((p) => ({ ...p, street: e.target.value }))}
                    className="rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs text-[#faf5ec]"
                  />
                  <input
                    type="text"
                    placeholder="Landmark"
                    value={deliveryAddress.landmark}
                    onChange={(e) => setDeliveryAddress((p) => ({ ...p, landmark: e.target.value }))}
                    className="rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs text-[#faf5ec]"
                  />
                  <input
                    type="text"
                    placeholder="Pincode"
                    value={deliveryAddress.pincode || ""}
                    onChange={(e) => setDeliveryAddress((p) => ({ ...p, pincode: e.target.value }))}
                    className="rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs text-[#faf5ec]"
                  />
                  <input
                    type="text"
                    placeholder="Delivery Instructions (e.g. Ring brass bell)"
                    value={deliveryInstructions}
                    onChange={(e) => setDeliveryInstructions(e.target.value)}
                    className="sm:col-span-2 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs text-[#faf5ec]"
                  />
                </div>
              )}
            </div>

            {/* Preferred Payment Method */}
            <div className="border-t border-white/10 pt-4">
              <h2 className="font-display text-xl font-semibold text-[#e8c67e]">
                3. Select Payment Method
              </h2>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {availableMethods.map((pm) => (
                  <button
                    key={pm.id}
                    type="button"
                    onClick={() => setSelectedPayMethod(pm.id)}
                    className={`flex items-start justify-between rounded-xl border p-3 text-left transition-all ${
                      selectedPayMethod === pm.id
                        ? "border-[#d8b162] bg-[#d8b162]/15"
                        : "border-white/15 bg-white/5 hover:border-white/30"
                    }`}
                  >
                    <div>
                      <p className="text-xs font-semibold text-[#faf5ec]">{pm.label}</p>
                      <p className="mt-0.5 text-[10px] text-[#cbb694]">{pm.subtitle}</p>
                    </div>
                    {selectedPayMethod === pm.id && <CheckCircle2 className="h-4 w-4 shrink-0 text-[#d8b162]" />}
                  </button>
                ))}
              </div>
            </div>

            {error && (
              <p className="rounded-xl border border-red-400/40 bg-red-500/15 px-3.5 py-2 text-xs text-red-200">
                {error}
              </p>
            )}
          </div>

          {/* Right: Order Summary */}
          <div className="flex flex-col justify-between rounded-3xl border border-white/15 bg-[#1c120d]/95 p-5 sm:p-6 lg:col-span-2">
            <div>
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <h2 className="font-display text-2xl font-semibold text-[#faf5ec]">Order Summary</h2>
                <button type="button" onClick={onEditCart} className="text-xs text-[#d8b162] underline">
                  Edit Cart
                </button>
              </div>

              <div className="mt-3 max-h-56 space-y-2.5 overflow-y-auto pr-1 text-xs">
                {cart.map((c) => (
                  <div key={c.cartKey} className="flex justify-between gap-2 border-b border-white/5 pb-2">
                    <div>
                      <p className="font-medium text-[#faf5ec]">
                        {c.item.name} × {c.quantity}
                      </p>
                      {Object.values(c.selectedCustomizations).length > 0 && (
                        <p className="text-[10px] text-[#cbb694]">
                          {Object.values(c.selectedCustomizations).join(", ")}
                        </p>
                      )}
                    </div>
                    <span className="font-semibold text-[#e8c67e]">₹{c.item.price * c.quantity}</span>
                  </div>
                ))}
              </div>

              <div className="mt-4 space-y-1.5 border-t border-white/10 pt-3 text-xs text-[#e8dcc8]">
                <div className="flex justify-between"><span>Subtotal + Customizations</span><span>₹{cartQuote.itemsSubtotal + cartQuote.customizationCharges}</span></div>
                {cartQuote.discount > 0 && (
                  <div className="flex justify-between text-emerald-300"><span>Discount ({cartQuote.appliedCoupon})</span><span>−₹{cartQuote.discount}</span></div>
                )}
                <div className="flex justify-between"><span>GST (5%)</span><span>₹{cartQuote.taxAmount}</span></div>
                {cartQuote.deliveryFee > 0 && (
                  <div className="flex justify-between"><span>Delivery Fee</span><span>₹{cartQuote.deliveryFee}</span></div>
                )}
                <div className="flex justify-between border-t border-white/10 pt-2 text-lg font-bold text-[#faf5ec]">
                  <span>Total Payable</span>
                  <span className="text-[#e8c67e]">₹{cartQuote.finalPayable}</span>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || cart.length === 0}
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#d8b162] px-6 py-3.5 text-xs font-bold tracking-[0.12em] text-[#1a1008] uppercase transition-colors hover:bg-[#e5c278] disabled:opacity-50"
            >
              <span>{submitting ? "Creating Order..." : "Continue to Payment"}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
