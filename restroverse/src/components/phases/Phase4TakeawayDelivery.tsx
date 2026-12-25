"use client";

import React, { useState } from "react";
import { AlertCircle, ArrowLeft, ArrowRight, CheckCircle2, Clock, MapPin, PackageCheck, Truck } from "lucide-react";
import { useGuestSession } from "@/context/GuestSessionContext";

interface Phase4TakeawayDeliveryProps {
  initialTab: "takeaway" | "delivery";
  onBackToMansion: () => void;
  onProceedToMenu: () => void;
  onSwitchTab: (tab: "takeaway" | "delivery") => void;
}

const PICKUP_SLOTS = [
  "Ready in ~25 mins (ASAP)",
  "In 45 minutes",
  "In 1 hour",
  "In 90 minutes",
];

export function Phase4TakeawayDelivery({
  initialTab,
  onBackToMansion,
  onProceedToMenu,
  onSwitchTab,
}: Phase4TakeawayDeliveryProps) {
  const {
    setOrderMode,
    pickupSlot,
    setPickupSlot,
    deliveryZones,
    selectedDeliveryZone,
    setSelectedDeliveryZoneId,
    deliveryAddress,
    setDeliveryAddress,
    savedAddresses,
    saveAddressWithConsent,
  } = useGuestSession();

  const [consentSave, setConsentSave] = useState(false);
  const [addressLabel, setAddressLabel] = useState("Home");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleConfirmTakeaway = () => {
    setOrderMode("takeaway");
    onProceedToMenu();
  };

  const handleConfirmDelivery = () => {
    setErrorMsg(null);
    if (!selectedDeliveryZone.serviceable) {
      setErrorMsg("Delivery is unavailable for the selected zone. Please choose a serviceable Chettinad delivery area or switch to Takeaway.");
      return;
    }
    if (!deliveryAddress.house.trim() || !deliveryAddress.street.trim()) {
      setErrorMsg("Please enter your house/building and street details for delivery.");
      return;
    }
    if (consentSave) {
      saveAddressWithConsent(addressLabel);
    }
    setOrderMode("delivery");
    onProceedToMenu();
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-end px-3.5 pt-20 pb-12 sm:justify-center sm:px-8 sm:pt-24 sm:pb-14">
      <div className="pointer-events-auto mx-auto max-h-[82vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-white/15 bg-[#160e0a]/92 p-5 shadow-2xl backdrop-blur-xl sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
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
              {initialTab === "takeaway" ? "Heritage Takeaway Counter" : "Chettinad Home Delivery"}
            </h2>
          </div>

          <div className="flex rounded-full border border-white/15 bg-black/30 p-1">
            <button
              type="button"
              onClick={() => onSwitchTab("takeaway")}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                initialTab === "takeaway" ? "bg-[#d8b162] text-[#1a1008]" : "text-[#e8dcc8]"
              }`}
            >
              <PackageCheck className="h-3.5 w-3.5" />
              <span>Takeaway</span>
            </button>
            <button
              type="button"
              onClick={() => onSwitchTab("delivery")}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                initialTab === "delivery" ? "bg-[#d8b162] text-[#1a1008]" : "text-[#e8dcc8]"
              }`}
            >
              <Truck className="h-3.5 w-3.5" />
              <span>Delivery</span>
            </button>
          </div>
        </div>

        {initialTab === "takeaway" ? (
          <div className="mt-5 space-y-5">
            <div className="grid gap-3.5 sm:grid-cols-2">
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <p className="text-[10px] font-semibold tracking-[0.2em] text-[#d8b162] uppercase">
                  Collection Point
                </p>
                <p className="mt-1.5 font-display text-lg font-semibold text-[#faf5ec]">
                  Mugappu North Teak Counter
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#cbb694]">
                  Located directly inside the main carved teakwood entrance hall on your right—no dining queue required.
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <p className="text-[10px] font-semibold tracking-[0.2em] text-[#d8b162] uppercase">
                  Estimated Prep Time
                </p>
                <p className="mt-1.5 flex items-center gap-2 font-display text-lg font-semibold text-[#faf5ec]">
                  <Clock className="h-4 w-4 text-[#d8b162]" />
                  <span>20 – 25 Minutes</span>
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#cbb694]">
                  Freshly prepared to order in brass-lined heritage cookware and sealed in warm eco-safe containers.
                </p>
              </div>
            </div>

            <div>
              <p className="mb-2.5 text-xs font-semibold tracking-wider text-[#e8dcc8] uppercase">
                Select Preferred Collection Time
              </p>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {PICKUP_SLOTS.map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setPickupSlot(slot)}
                    className={`rounded-xl border px-3 py-2.5 text-xs font-medium transition-all ${
                      pickupSlot === slot
                        ? "border-[#d8b162] bg-[#d8b162]/20 text-[#e8c67e]"
                        : "border-white/15 bg-white/5 text-[#e8dcc8] hover:border-white/30"
                    }`}
                  >
                    {slot}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={handleConfirmTakeaway}
                className="inline-flex items-center gap-2 rounded-full bg-[#d8b162] px-6 py-3 text-xs font-bold tracking-[0.12em] text-[#1a1008] uppercase transition-colors hover:bg-[#e5c278]"
              >
                <span>Confirm Pickup &amp; Browse Menu</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-5 space-y-5">
            {/* Saved Addresses with Consent */}
            {savedAddresses.length > 0 && (
              <div>
                <p className="mb-2 text-xs font-semibold tracking-wider text-[#d8b162] uppercase">
                  Saved Addresses (On This Device)
                </p>
                <div className="flex flex-wrap gap-2">
                  {savedAddresses.map((addr) => (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => {
                        setSelectedDeliveryZoneId(addr.zoneId);
                        setDeliveryAddress({
                          zoneId: addr.zoneId,
                          house: addr.house,
                          street: addr.street,
                          area: addr.area,
                          city: addr.city,
                          landmark: addr.landmark,
                          phone: addr.phone,
                        });
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#d8b162]/40 bg-white/5 px-3 py-1.5 text-xs text-[#faf5ec] hover:bg-[#d8b162]/15"
                    >
                      <MapPin className="h-3 w-3 text-[#d8b162]" />
                      <span>{addr.label}: {addr.house}, {addr.street}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Configured Delivery Zone Selector */}
            <div>
              <label className="mb-2 block text-xs font-semibold tracking-wider text-[#e8dcc8] uppercase">
                Configured Delivery Area
              </label>
              <div className="grid gap-2 sm:grid-cols-2">
                {deliveryZones.map((zone) => (
                  <button
                    key={zone.id}
                    type="button"
                    onClick={() => setSelectedDeliveryZoneId(zone.id)}
                    className={`flex items-center justify-between rounded-xl border p-3 text-left text-xs transition-all ${
                      selectedDeliveryZone.id === zone.id
                        ? zone.serviceable
                          ? "border-[#d8b162] bg-[#d8b162]/15"
                          : "border-red-400 bg-red-500/15"
                        : "border-white/15 bg-white/5 hover:border-white/30"
                    }`}
                  >
                    <div>
                      <p className="font-semibold text-[#faf5ec]">{zone.name}</p>
                      <p className="mt-0.5 text-[11px] text-[#cbb694]">
                        {zone.serviceable
                          ? `${zone.eta_minutes} • Fee ₹${zone.delivery_fee} • Min ₹${zone.min_order}`
                          : "Outside Configured Delivery Radius"}
                      </p>
                    </div>
                    {zone.serviceable ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                    ) : (
                      <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Address Details */}
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                placeholder="House / Building / Flat No. *"
                value={deliveryAddress.house}
                onChange={(e) => setDeliveryAddress((p) => ({ ...p, house: e.target.value }))}
                className="rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-xs text-[#faf5ec] placeholder:text-[#a89274] focus:border-[#d8b162] focus:outline-none"
              />
              <input
                type="text"
                placeholder="Street / Road Name *"
                value={deliveryAddress.street}
                onChange={(e) => setDeliveryAddress((p) => ({ ...p, street: e.target.value }))}
                className="rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-xs text-[#faf5ec] placeholder:text-[#a89274] focus:border-[#d8b162] focus:outline-none"
              />
              <input
                type="text"
                placeholder="Area / Locality"
                value={deliveryAddress.area}
                onChange={(e) => setDeliveryAddress((p) => ({ ...p, area: e.target.value }))}
                className="rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-xs text-[#faf5ec] placeholder:text-[#a89274] focus:border-[#d8b162] focus:outline-none"
              />
              <input
                type="text"
                placeholder="City"
                value={deliveryAddress.city}
                onChange={(e) => setDeliveryAddress((p) => ({ ...p, city: e.target.value }))}
                className="rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-xs text-[#faf5ec] placeholder:text-[#a89274] focus:border-[#d8b162] focus:outline-none"
              />
              <input
                type="text"
                placeholder="Nearby Landmark"
                value={deliveryAddress.landmark}
                onChange={(e) => setDeliveryAddress((p) => ({ ...p, landmark: e.target.value }))}
                className="rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-xs text-[#faf5ec] placeholder:text-[#a89274] focus:border-[#d8b162] focus:outline-none"
              />
              <input
                type="tel"
                placeholder="Contact Number (for courier)"
                value={deliveryAddress.phone}
                onChange={(e) => setDeliveryAddress((p) => ({ ...p, phone: e.target.value }))}
                className="rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-xs text-[#faf5ec] placeholder:text-[#a89274] focus:border-[#d8b162] focus:outline-none"
              />
            </div>

            {/* Consent-Based Address Save */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/25 px-3.5 py-2.5">
              <label className="flex cursor-pointer items-center gap-2 text-xs text-[#e8dcc8]">
                <input
                  type="checkbox"
                  checked={consentSave}
                  onChange={(e) => setConsentSave(e.target.checked)}
                  className="accent-[#d8b162]"
                />
                <span>Save this address on this device for future visits</span>
              </label>
              {consentSave && (
                <input
                  type="text"
                  value={addressLabel}
                  onChange={(e) => setAddressLabel(e.target.value)}
                  placeholder="Label (e.g. Home)"
                  className="w-32 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-xs text-[#faf5ec]"
                />
              )}
            </div>

            {errorMsg && (
              <p className="rounded-xl border border-red-400/40 bg-red-500/15 px-3.5 py-2 text-xs text-red-200">
                {errorMsg}
              </p>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleConfirmDelivery}
                className="inline-flex items-center gap-2 rounded-full bg-[#d8b162] px-6 py-3 text-xs font-bold tracking-[0.12em] text-[#1a1008] uppercase transition-colors hover:bg-[#e5c278]"
              >
                <span>Confirm Delivery &amp; Browse Menu</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
