"use client";

import React, { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Clock, Plus, ShoppingBag, Sparkles, Tag, Trash2, X } from "lucide-react";
import { useGuestSession } from "@/context/GuestSessionContext";

interface CartDrawerProps {
  onProceedCheckout: () => void;
}

export function CartDrawer({ onProceedCheckout }: CartDrawerProps) {
  const {
    cart,
    cartOpen,
    setCartOpen,
    cartQuote,
    coupons,
    appliedCoupon,
    setAppliedCoupon,
    updateCartQty,
    removeFromCart,
    clearCart,
    addToCart,
    menuItems,
    orderMode,
    heldTable,
    pickupSlot,
    selectedDeliveryZone,
  } = useGuestSession();

  const [couponInput, setCouponInput] = useState("");
  const [couponNotice, setCouponNotice] = useState<string | null>(null);

  // Chef Bruno complementary recommendations (never auto-added!)
  const recommendations = useMemo(() => {
    const inCartIds = new Set(cart.map((c) => c.item.id));
    return menuItems
      .filter(
        (m) =>
          m.available &&
          !inCartIds.has(m.id) &&
          ["brass-filter-coffee", "kal-dosai", "kavuni-arisi", "kai-murukku-adhirasam"].includes(m.id)
      )
      .slice(0, 2);
  }, [cart, menuItems]);

  const handleApplyCoupon = (codeRaw: string) => {
    const code = codeRaw.trim().toUpperCase();
    const offer = coupons.find((c) => c.code === code);
    if (!offer) {
      setCouponNotice("Invalid coupon code.");
      return;
    }
    const gross = cartQuote.itemsSubtotal + cartQuote.customizationCharges;
    if (gross < offer.minSubtotal) {
      setCouponNotice(`Add ₹${offer.minSubtotal - gross} more to unlock ${offer.code}.`);
      return;
    }
    setAppliedCoupon(offer.code);
    setCouponInput(offer.code);
    setCouponNotice(`${offer.code} applied!`);
  };

  return (
    <AnimatePresence>
      {cartOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setCartOpen(false)}
          className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm"
        >
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Guest Order Cart"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 28, stiffness: 260 }}
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-md flex-col border-l border-[#d8b162]/30 bg-[#18100c] text-[#faf5ec] shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <div className="flex items-center gap-2">
                <ShoppingBag className="h-5 w-5 text-[#e8c67e]" />
                <h2 className="font-display text-2xl font-semibold">Your Chettinad Cart</h2>
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                aria-label="Close cart"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 hover:text-[#e8c67e]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Order Type & Prep Summary */}
            <div className="flex items-center justify-between border-b border-white/10 bg-black/25 px-5 py-3 text-xs text-[#e8dcc8]">
              <div>
                {orderMode === "dine-in" ? (
                  <p>
                    <strong className="text-[#e8c67e]">Dine-In:</strong>{" "}
                    {heldTable ? `Table ${heldTable.number} (${heldTable.location})` : "Walk-In / Select at Checkout"}
                  </p>
                ) : orderMode === "takeaway" ? (
                  <p><strong className="text-[#e8c67e]">Takeaway:</strong> {pickupSlot}</p>
                ) : (
                  <p><strong className="text-[#e8c67e]">Delivery:</strong> {selectedDeliveryZone.name}</p>
                )}
              </div>
              {cart.length > 0 && (
                <span className="inline-flex items-center gap-1 text-[11px] text-[#cbb694]">
                  <Clock className="h-3.5 w-3.5 text-[#d8b162]" />
                  ~{cartQuote.estimatedPrepMinutes}m
                </span>
              )}
            </div>

            {/* Cart Body */}
            <div className="flex-1 space-y-3 overflow-y-auto p-5">
              {cart.length === 0 ? (
                <div className="py-12 text-center text-sm text-[#cbb694]">
                  Your guest cart is empty. Explore Chettinad Specialities or Forgotten Flavours to begin.
                </div>
              ) : (
                <>
                  {cart.map((entry) => {
                    let extra = 0;
                    Object.values(entry.selectedCustomizations).forEach((val) => {
                      const match = val.match(/\+₹(\d+)/);
                      if (match) extra += Number(match[1]);
                    });
                    const unitPrice = entry.item.price + extra;

                    return (
                      <div
                        key={entry.cartKey}
                        className="flex gap-3 rounded-2xl border border-[#d8b162]/20 bg-[#faf5ec]/[0.04] p-3"
                      >
                        <img
                          src={entry.item.image}
                          alt={entry.item.name}
                          className="h-16 w-16 shrink-0 rounded-xl object-cover"
                        />
                        <div className="flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-[10px] text-[#d8b162]">{entry.item.tamilName}</p>
                              <h3 className="font-display text-lg font-semibold leading-tight text-[#faf5ec]">
                                {entry.item.name}
                              </h3>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeFromCart(entry.cartKey)}
                              aria-label={`Remove ${entry.item.name}`}
                              className="text-[#a89274] hover:text-red-400"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>

                          {Object.values(entry.selectedCustomizations).length > 0 && (
                            <p className="mt-0.5 text-[11px] text-[#cbb694]">
                              {Object.values(entry.selectedCustomizations).join(" • ")}
                            </p>
                          )}
                          {entry.specialInstructions && (
                            <p className="mt-0.5 text-[10px] italic text-[#d8b162]">
                              Note: {entry.specialInstructions}
                            </p>
                          )}

                          <div className="mt-2 flex items-center justify-between">
                            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/30 px-2.5 py-0.5 text-xs">
                              <button type="button" onClick={() => updateCartQty(entry.cartKey, -1)} className="px-1 font-bold text-[#e8c67e]">−</button>
                              <span className="min-w-[16px] text-center font-semibold">{entry.quantity}</span>
                              <button type="button" onClick={() => updateCartQty(entry.cartKey, 1)} className="px-1 font-bold text-[#e8c67e]">+</button>
                            </div>
                            <span className="font-crest text-sm font-bold text-[#e8c67e]">
                              ₹{unitPrice * entry.quantity}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {/* Coupon & Eligible Offers */}
                  <div className="rounded-2xl border border-white/10 bg-black/25 p-3.5">
                    <p className="flex items-center gap-1.5 text-[11px] font-semibold text-[#e8c67e]">
                      <Tag className="h-3.5 w-3.5" />
                      <span>Heritage Offers &amp; Coupon</span>
                    </p>
                    <div className="mt-2 flex gap-2">
                      <input
                        type="text"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value)}
                        placeholder="Enter code (e.g. VANAKKAM10)"
                        className="flex-1 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs text-[#faf5ec] placeholder:text-[#a89274]"
                      />
                      {appliedCoupon ? (
                        <button
                          type="button"
                          onClick={() => {
                            setAppliedCoupon(null);
                            setCouponInput("");
                            setCouponNotice(null);
                          }}
                          className="rounded-xl border border-white/20 px-3 py-1.5 text-xs text-red-300"
                        >
                          Remove
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleApplyCoupon(couponInput)}
                          className="rounded-xl bg-[#d8b162] px-3.5 py-1.5 text-xs font-bold text-[#1a1008]"
                        >
                          Apply
                        </button>
                      )}
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {coupons.map((o) => (
                        <button
                          key={o.code}
                          type="button"
                          onClick={() => handleApplyCoupon(o.code)}
                          className="rounded-full border border-[#d8b162]/30 bg-white/5 px-2.5 py-0.5 text-[10px] text-[#e8dcc8] hover:border-[#d8b162]"
                        >
                          {o.code}: {o.description}
                        </button>
                      ))}
                    </div>
                    {couponNotice && <p className="mt-1.5 text-[11px] text-[#e8c67e]">{couponNotice}</p>}
                  </div>

                  {/* Chef Bruno Complementary Recommendations */}
                  {recommendations.length > 0 && (
                    <div className="rounded-2xl border border-[#d8b162]/20 bg-[#d8b162]/5 p-3.5">
                      <p className="flex items-center gap-1.5 text-[11px] font-semibold text-[#e8c67e]">
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>Chef Bruno Suggests Adding</span>
                      </p>
                      <div className="mt-2 space-y-2">
                        {recommendations.map((rec) => (
                          <div key={rec.id} className="flex items-center justify-between gap-2 text-xs">
                            <div className="flex items-center gap-2">
                              <img src={rec.image} alt={rec.name} className="h-9 w-9 rounded-lg object-cover" />
                              <div>
                                <p className="font-medium text-[#faf5ec]">{rec.name}</p>
                                <p className="text-[10px] text-[#cbb694]">₹{rec.price}</p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => addToCart(rec, {}, 1)}
                              className="inline-flex items-center gap-1 rounded-full border border-[#d8b162]/50 px-2.5 py-1 text-[11px] font-semibold text-[#e8c67e] hover:bg-[#d8b162] hover:text-[#1a1008]"
                            >
                              <Plus className="h-3 w-3" /> Add
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Footer Totals (Server-Calculated) */}
            <div className="border-t border-white/10 bg-black/40 p-5">
              <div className="space-y-1.5 text-xs text-[#e8dcc8]">
                <div className="flex justify-between">
                  <span>Items Subtotal</span>
                  <span>₹{cartQuote.itemsSubtotal}</span>
                </div>
                {cartQuote.customizationCharges > 0 && (
                  <div className="flex justify-between">
                    <span>Customizations</span>
                    <span>+₹{cartQuote.customizationCharges}</span>
                  </div>
                )}
                {cartQuote.discount > 0 && (
                  <div className="flex justify-between text-emerald-300">
                    <span>Offer ({cartQuote.appliedCoupon})</span>
                    <span>−₹{cartQuote.discount}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Restaurant GST (5%)</span>
                  <span>₹{cartQuote.taxAmount}</span>
                </div>
                {orderMode === "delivery" && (
                  <div className="flex justify-between">
                    <span>Delivery Fee ({selectedDeliveryZone.name})</span>
                    <span>₹{cartQuote.deliveryFee}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-white/10 pt-2 text-base font-bold text-[#faf5ec]">
                  <span>Payable Total</span>
                  <span className="text-[#e8c67e]">₹{cartQuote.finalPayable}</span>
                </div>
              </div>

              {!cartQuote.minimumOrderMet && (
                <p className="mt-2 rounded-lg border border-amber-400/40 bg-amber-500/10 px-3 py-1.5 text-[11px] text-amber-200">
                  Add ₹{cartQuote.minimumOrderRequired - (cartQuote.itemsSubtotal + cartQuote.customizationCharges)} more for delivery minimum (₹{cartQuote.minimumOrderRequired}).
                </p>
              )}

              <div className="mt-4 flex gap-2">
                {cart.length > 0 && (
                  <button
                    type="button"
                    onClick={clearCart}
                    className="rounded-full border border-white/15 px-4 py-2.5 text-xs text-[#cbb694] hover:text-white"
                  >
                    Clear
                  </button>
                )}
                <button
                  type="button"
                  disabled={cart.length === 0 || !cartQuote.minimumOrderMet}
                  onClick={() => {
                    setCartOpen(false);
                    onProceedCheckout();
                  }}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[#d8b162] px-5 py-2.5 text-xs font-bold tracking-wider text-[#1a1008] uppercase hover:bg-[#e5c278] disabled:opacity-45"
                >
                  <span>Proceed to Guest Checkout</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
