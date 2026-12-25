"use client";

import React, { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  Award,
  BookOpen,
  Clock,
  Flame,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  Star,
  X,
} from "lucide-react";
import { useGuestSession } from "@/context/GuestSessionContext";
import { DishMedia } from "@/components/ui/DishMedia";
import type { MenuItem, RegionalOrigin } from "@/types/restroverse";

interface Phase5MenuExperienceProps {
  onBackToMansion: () => void;
  onChangeMode: (mode: "dine-in" | "takeaway" | "delivery") => void;
  onProceedCheckout: () => void;
}

export function Phase5MenuExperience({
  onBackToMansion,
  onChangeMode,
  onProceedCheckout,
}: Phase5MenuExperienceProps) {
  const {
    menuCategories,
    menuItems,
    isDevelopmentData,
    orderMode,
    heldTable,
    pickupSlot,
    selectedDeliveryZone,
    recentlyViewedIds,
    discoveredForgottenIds,
    markDishViewed,
    addToCart,
    cartCount,
    cartQuote,
    setCartOpen,
  } = useGuestSession();

  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("All");
  const [dietFilter, setDietFilter] = useState<"all" | "veg" | "nonveg">("all");
  const [originFilter, setOriginFilter] = useState<"all" | RegionalOrigin>("all");
  const [spiceFilter, setSpiceFilter] = useState<"all" | "Mild" | "Medium" | "Fiery">("all");
  const [onlyBestsellers, setOnlyBestsellers] = useState(false);

  const [detailItem, setDetailItem] = useState<MenuItem | null>(null);
  const [selectedCustoms, setSelectedCustoms] = useState<Record<string, string>>({});
  const [specialNotes, setSpecialNotes] = useState("");
  const [detailQty, setDetailQty] = useState(1);
  const [addedToast, setAddedToast] = useState<string | null>(null);

  const openDetail = (item: MenuItem) => {
    markDishViewed(item.id);
    const defaults: Record<string, string> = {};
    item.customizations.forEach((g) => {
      if (g.options.length > 0) defaults[g.id] = g.options[0];
    });
    setSelectedCustoms(defaults);
    setSpecialNotes("");
    setDetailQty(1);
    setDetailItem(item);
  };

  const quickAdd = (e: React.MouseEvent, item: MenuItem) => {
    e.stopPropagation();
    if (!item.available) return;
    const defaults: Record<string, string> = {};
    item.customizations.forEach((g) => {
      if (g.options.length > 0) defaults[g.id] = g.options[0];
    });
    addToCart(item, defaults, 1);
    setAddedToast(`${item.name} added`);
    window.setTimeout(() => setAddedToast(null), 1800);
  };

  const detailUnitPrice = useMemo(() => {
    if (!detailItem) return 0;
    let extra = 0;
    Object.values(selectedCustoms).forEach((v) => {
      const m = v.match(/\+₹(\d+)/);
      if (m) extra += Number(m[1]);
    });
    return detailItem.price + extra;
  }, [detailItem, selectedCustoms]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return menuItems.filter((item) => {
      if (activeCategory !== "All" && !item.categories.includes(activeCategory)) return false;
      if (dietFilter === "veg" && !item.isVeg) return false;
      if (dietFilter === "nonveg" && item.isVeg) return false;
      if (originFilter !== "all" && item.regionalOrigin !== originFilter) return false;
      if (spiceFilter !== "all" && item.spiceLevel !== spiceFilter) return false;
      if (onlyBestsellers && !item.bestseller) return false;
      if (q) {
        const hay = `${item.name} ${item.tamilName} ${item.description} ${item.ingredients.join(" ")} ${item.regionalOrigin}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [menuItems, activeCategory, dietFilter, originFilter, spiceFilter, onlyBestsellers, searchQuery]);

  const forgottenCountTotal = useMemo(
    () => menuItems.filter((m) => m.categories.includes("Forgotten Flavours")).length,
    [menuItems]
  );

  const recentItems = useMemo(
    () => recentlyViewedIds.map((id) => menuItems.find((m) => m.id === id)).filter(Boolean) as MenuItem[],
    [recentlyViewedIds, menuItems]
  );

  return (
    <div className="fixed inset-0 z-20 overflow-y-auto bg-[#140d09]/92 px-3.5 pt-20 pb-24 backdrop-blur-md sm:px-8 sm:pt-24">
      <div className="mx-auto max-w-6xl">
        {/* Top Context Banner */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div>
            <button
              type="button"
              onClick={onBackToMansion}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#d8b162] hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Return to Chettinad Mansion</span>
            </button>
            <h1 className="mt-1 font-display text-3xl font-semibold text-[#faf5ec] sm:text-4xl">
              Chettinad &amp; Heritage Tamil Culinary Museum
            </h1>
            <p className="mt-0.5 text-xs text-[#cbb694]">
              {orderMode === "dine-in" && heldTable
                ? `Dine-In • Holding Table ${heldTable.number} (${heldTable.location})`
                : orderMode === "takeaway"
                  ? `Takeaway • ${pickupSlot}`
                  : orderMode === "delivery"
                    ? `Delivery • ${selectedDeliveryZone.name} (${selectedDeliveryZone.eta_minutes})`
                    : "Guest Browsing"}
              {isDevelopmentData && " • Sample Menu Database (Prices & Seasonal Availability Configurable)"}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(["dine-in", "takeaway", "delivery"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => onChangeMode(m)}
                className={`rounded-full px-3 py-1.5 text-[11px] font-semibold capitalize transition-colors ${
                  orderMode === m
                    ? "bg-[#d8b162] text-[#1a1008]"
                    : "border border-white/15 bg-white/5 text-[#e8dcc8] hover:border-[#d8b162]/45"
                }`}
              >
                {m}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="inline-flex items-center gap-2 rounded-full bg-[#8d3326] px-4 py-1.5 text-xs font-semibold text-[#faf5ec] transition-colors hover:bg-[#a63d2d]"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              <span>Cart ({cartCount}) • ₹{cartQuote.finalPayable}</span>
            </button>

            {cartCount > 0 && (
              <button
                type="button"
                onClick={onProceedCheckout}
                className="rounded-full bg-[#d8b162] px-4 py-1.5 text-xs font-bold text-[#1a1008] hover:bg-[#e5c278]"
              >
                Checkout
              </button>
            )}
          </div>
        </div>

        {/* Signature Marandhu Pona Suvaigal (Forgotten Flavours) Spotlight */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#d8b162]/30 bg-gradient-to-r from-[#26160f] via-[#1d120c] to-[#19211b] px-4 py-3.5">
          <div className="flex items-start gap-3">
            <BookOpen className="mt-0.5 h-5 w-5 shrink-0 text-[#e8c67e]" />
            <div>
              <p className="text-xs font-semibold text-[#e8c67e]">
                மறந்து போன சுவைகள் • Marandhu Pona Suvaigal – Forgotten Flavours
              </p>
              <p className="text-[11px] text-[#e8dcc8]/90">
                Explore heirloom Mappillai Samba rice, Ragi Koozh, Ulundhu Kali, Kandarappam &amp; old Tamil village recipes—each tagged honestly by regional origin.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full border border-[#d8b162]/30 bg-black/30 px-3 py-1 text-[11px] text-[#e8c67e]">
              <Award className="h-3.5 w-3.5" />
              <span>Explored {discoveredForgottenIds.length}/{forgottenCountTotal}</span>
            </span>
            <button
              type="button"
              onClick={() => setActiveCategory(activeCategory === "Forgotten Flavours" ? "All" : "Forgotten Flavours")}
              className="rounded-full bg-[#d8b162] px-3.5 py-1.5 text-[11px] font-bold text-[#1a1008] hover:bg-[#e5c278]"
            >
              {activeCategory === "Forgotten Flavours" ? "Show All" : "Explore Forgotten Flavours"}
            </button>
          </div>
        </div>

        {/* Search & Filters (English + Tamil) */}
        <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#a89274]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search English or தமிழ் (e.g. கோழி, Mutton, Virundhu, Koozh)..."
              className="w-full rounded-full border border-white/15 bg-white/5 py-2.5 pl-10 pr-4 text-xs text-[#faf5ec] placeholder:text-[#a89274] focus:border-[#d8b162] focus:outline-none sm:text-sm"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(["all", "veg", "nonveg"] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDietFilter(d)}
                className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                  dietFilter === d
                    ? "bg-[#d8b162] text-[#1a1008]"
                    : "border border-white/15 bg-white/5 text-[#e8dcc8]"
                }`}
              >
                {d === "all" ? "All Diets" : d === "veg" ? "Veg Only" : "Non-Veg"}
              </button>
            ))}

            <select
              aria-label="Filter by Regional Origin"
              value={originFilter}
              onChange={(e) => setOriginFilter(e.target.value as "all" | RegionalOrigin)}
              className="rounded-full border border-white/15 bg-[#1c120d] px-3 py-1.5 text-xs text-[#e8dcc8] focus:border-[#d8b162] focus:outline-none"
            >
              <option value="all">All Regional Origins</option>
              <option value="Chettinad Heritage">Chettinad Heritage</option>
              <option value="Tamil Nadu Regional">Tamil Nadu Regional</option>
              <option value="Chettinad-Inspired Contemporary">Contemporary Interpretation</option>
            </select>

            {(["all", "Mild", "Medium", "Fiery"] as const).map((sp) => (
              <button
                key={sp}
                type="button"
                onClick={() => setSpiceFilter(sp)}
                className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                  spiceFilter === sp
                    ? "bg-[#8d3326] text-[#faf5ec]"
                    : "border border-white/15 bg-white/5 text-[#e8dcc8]"
                }`}
              >
                {sp === "all" ? "All Spice" : sp}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setOnlyBestsellers((v) => !v)}
              className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                onlyBestsellers
                  ? "border border-amber-400/50 bg-amber-500/25 text-amber-200"
                  : "border border-white/15 bg-white/5 text-[#e8dcc8]"
              }`}
            >
              Bestsellers
            </button>
          </div>
        </div>

        {/* 14 Top-Level Menu Categories */}
        <div className="no-scrollbar mt-4 flex items-center gap-2 overflow-x-auto pb-2">
          {["All", ...menuCategories].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory(cat)}
              className={`shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-medium transition-all ${
                activeCategory === cat
                  ? "bg-[#e8c67e] font-semibold text-[#1a1008]"
                  : "border border-white/12 bg-white/5 text-[#e8dcc8] hover:border-[#d8b162]/45"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Recently Viewed */}
        {recentItems.length > 0 && (
          <div className="mt-3 rounded-2xl border border-white/10 bg-white/5 p-3">
            <p className="mb-2 text-[10px] font-semibold tracking-[0.2em] text-[#d8b162] uppercase">
              Recently Viewed Dishes
            </p>
            <div className="no-scrollbar flex gap-2.5 overflow-x-auto">
              {recentItems.map((ri) => (
                <button
                  key={ri.id}
                  type="button"
                  onClick={() => openDetail(ri)}
                  className="flex shrink-0 items-center gap-2 rounded-xl border border-white/10 bg-black/25 px-3 py-1.5 text-left text-xs hover:border-[#d8b162]/50"
                >
                  <img src={ri.image} alt={ri.name} className="h-8 w-8 rounded-lg object-cover" />
                  <div>
                    <p className="font-medium text-[#faf5ec]">{ri.name}</p>
                    <p className="text-[10px] text-[#cbb694]">₹{ri.price}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Food Card Grid */}
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredItems.map((item) => (
            <motion.article
              key={item.id}
              layout
              whileHover={{ y: -4 }}
              onClick={() => openDetail(item)}
              className={`group cursor-pointer overflow-hidden rounded-2xl border border-white/12 bg-[#1c120d]/92 shadow-lg transition-colors hover:border-[#d8b162]/55 ${
                !item.available ? "opacity-75" : ""
              }`}
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-black/30">
                <DishMedia
                  src={item.image}
                  video={item.video}
                  alt={item.name}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#160e0a]/92 via-transparent to-transparent" />

                <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
                  <span
                    title={item.isVeg ? "Vegetarian" : "Non-Vegetarian"}
                    className={`flex h-5 w-5 items-center justify-center rounded border bg-[#160e0a]/90 ${
                      item.isVeg ? "border-emerald-400" : "border-red-400"
                    }`}
                  >
                    <span className={`h-2.5 w-2.5 rounded-full ${item.isVeg ? "bg-emerald-400" : "bg-red-500"}`} />
                  </span>
                  <span className="rounded-full bg-black/70 px-2.5 py-0.5 text-[10px] font-medium text-[#e8c67e]">
                    {item.regionalOrigin}
                  </span>
                  {item.bestseller && (
                    <span className="rounded-full bg-[#d8b162] px-2.5 py-0.5 text-[10px] font-bold text-[#1a1008]">
                      Bestseller
                    </span>
                  )}
                </div>

                <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between">
                  <span className="font-crest text-lg font-bold text-[#f6d58e]">₹{item.price}</span>
                  {item.rating && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-black/60 px-2 py-0.5 text-[11px] text-[#faf5ec]">
                      <Star className="h-3 w-3 fill-[#d8b162] text-[#d8b162]" />
                      {item.rating}
                    </span>
                  )}
                </div>
              </div>

              <div className="p-4">
                <p className="text-[11px] font-medium text-[#d8b162]">{item.tamilName}</p>
                <h3 className="mt-0.5 font-display text-xl font-semibold text-[#faf5ec] group-hover:text-[#e8c67e]">
                  {item.name}
                </h3>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#cbb694]">
                  {item.description}
                </p>

                <div className="mt-3.5 flex items-center justify-between border-t border-white/10 pt-3">
                  <div className="flex items-center gap-2.5 text-[11px] text-[#d9c7ae]">
                    <span className="inline-flex items-center gap-1">
                      <Flame className="h-3.5 w-3.5 text-[#d8b162]" />
                      {item.spiceLevel}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-[#d8b162]" />
                      {item.prepTime}m
                    </span>
                  </div>

                  {item.available ? (
                    <button
                      type="button"
                      onClick={(e) => quickAdd(e, item)}
                      className="inline-flex items-center gap-1 rounded-full bg-[#d8b162] px-3.5 py-1.5 text-xs font-bold text-[#1a1008] transition-transform hover:scale-105 active:scale-95"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add</span>
                    </button>
                  ) : (
                    <span className="rounded-full border border-amber-400/35 bg-amber-500/10 px-3 py-1 text-[10px] font-semibold text-amber-200">
                      Seasonal Only
                    </span>
                  )}
                </div>
              </div>
            </motion.article>
          ))}
        </div>
      </div>

      {/* Added to Cart Toast */}
      <AnimatePresence>
        {addedToast && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            className="fixed bottom-6 right-6 z-50 rounded-full border border-[#d8b162]/50 bg-[#18100c] px-5 py-2.5 text-xs font-semibold text-[#e8c67e] shadow-xl"
          >
            {addedToast} ✓
          </motion.div>
        )}
      </AnimatePresence>

      {/* Phase 6: Detailed Culinary Storytelling & Customization Modal (Portal to document.body for exact viewport centering on mobile & desktop) */}
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {detailItem && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setDetailItem(null)}
                className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-3.5 py-4 backdrop-blur-md sm:px-4 sm:py-6"
              >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={detailItem.name}
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-[#d8b162]/30 bg-[#18100c] p-5 text-[#faf5ec] shadow-2xl sm:p-7"
            >
              <button
                type="button"
                onClick={() => setDetailItem(null)}
                aria-label="Close dish details"
                className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/65 text-[#faf5ec] hover:text-[#e8c67e]"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="overflow-hidden rounded-2xl">
                <DishMedia
                  src={detailItem.image}
                  video={detailItem.video}
                  alt={detailItem.name}
                  className="h-56 w-full object-cover sm:h-64"
                />
              </div>

              <div className="mt-4 flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full border border-[#d8b162]/40 bg-[#d8b162]/10 px-2.5 py-0.5 text-[10px] font-semibold text-[#e8c67e]">
                      {detailItem.regionalOrigin}
                    </span>
                    <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-[10px] text-[#cbb694]">
                      {detailItem.heritageClassification}
                    </span>
                  </div>
                  <p className="mt-2 text-xs font-medium text-[#d8b162]">{detailItem.tamilName}</p>
                  <h2 className="font-display text-3xl font-semibold text-[#faf5ec]">{detailItem.name}</h2>
                  <p className="mt-0.5 text-xs text-[#cbb694]">
                    {detailItem.portion} • {detailItem.spiceLevel} Spice • ~{detailItem.prepTime} mins
                  </p>
                </div>
                <span className="font-crest text-2xl font-bold text-[#e8c67e]">₹{detailUnitPrice}</span>
              </div>

              <p className="mt-3 text-sm leading-relaxed text-[#e8dcc8]">{detailItem.description}</p>

              {/* Heritage Storytelling & Prep Method */}
              <div className="mt-4 grid gap-3 rounded-2xl border border-white/10 bg-black/25 p-4 sm:grid-cols-2">
                <div>
                  <p className="text-[10px] font-semibold tracking-wider text-[#d8b162] uppercase">
                    Culinary Story &amp; Origin
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#e8dcc8]">{detailItem.culturalNote}</p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold tracking-wider text-[#d8b162] uppercase">
                    Traditional Preparation
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#e8dcc8]">{detailItem.prepMethod}</p>
                  <p className="mt-1.5 text-[11px] italic text-[#cbb694]">
                    Chef Bruno suggests: {detailItem.servingSuggestion}
                  </p>
                </div>
              </div>

              {/* Ingredients & Verified Allergens */}
              <div className="mt-4 flex flex-wrap items-center gap-1.5">
                {detailItem.ingredients.map((ing) => (
                  <span key={ing} className="rounded-full border border-white/12 bg-white/5 px-2.5 py-1 text-[11px] text-[#e8dcc8]">
                    {ing}
                  </span>
                ))}
                {detailItem.allergens && detailItem.allergens.length > 0 && (
                  <span className="rounded-full border border-amber-400/40 bg-amber-500/15 px-2.5 py-1 text-[11px] text-amber-200">
                    Allergens: {detailItem.allergens.join(", ")}
                  </span>
                )}
              </div>

              {/* Customizations */}
              {detailItem.customizations.map((group) => (
                <div key={group.id} className="mt-4">
                  <p className="text-xs font-semibold tracking-wider text-[#faf5ec] uppercase">
                    {group.label}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {group.options.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setSelectedCustoms((p) => ({ ...p, [group.id]: opt }))}
                        className={`rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
                          selectedCustoms[group.id] === opt
                            ? "border-[#d8b162] bg-[#d8b162]/20 text-[#e8c67e]"
                            : "border-white/15 bg-white/5 text-[#e8dcc8]"
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              ))}

              {/* Special Instructions */}
              {detailItem.available && (
                <div className="mt-4">
                  <label className="mb-1.5 block text-xs font-semibold tracking-wider text-[#faf5ec] uppercase">
                    Special Preparation Instructions (Optional)
                  </label>
                  <input
                    type="text"
                    value={specialNotes}
                    onChange={(e) => setSpecialNotes(e.target.value)}
                    placeholder="e.g. Less oil, extra curry leaves, pack gravy separately..."
                    className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs text-[#faf5ec] placeholder:text-[#a89274] focus:border-[#d8b162] focus:outline-none"
                  />
                </div>
              )}

              {/* Chef Bruno Pairing Suggestions */}
              {detailItem.chefPairingIds && detailItem.chefPairingIds.length > 0 && (
                <div className="mt-4 rounded-xl border border-[#d8b162]/25 bg-[#d8b162]/10 p-3">
                  <p className="flex items-center gap-1.5 text-[11px] font-semibold text-[#e8c67e]">
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Chef Bruno Recommends Pairing With:</span>
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {detailItem.chefPairingIds.map((pid) => {
                      const pDish = menuItems.find((m) => m.id === pid);
                      if (!pDish) return null;
                      return (
                        <button
                          key={pid}
                          type="button"
                          onClick={() => openDetail(pDish)}
                          className="rounded-full border border-[#d8b162]/40 bg-black/30 px-3 py-1 text-[11px] text-[#faf5ec] hover:bg-[#d8b162] hover:text-[#1a1008]"
                        >
                          {pDish.name} (₹{pDish.price})
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-4">
                <div className="inline-flex items-center gap-3 rounded-full border border-white/15 bg-white/5 px-3 py-1.5">
                  <button
                    type="button"
                    onClick={() => setDetailQty((q) => Math.max(1, q - 1))}
                    className="px-2 text-base font-bold text-[#e8c67e]"
                  >
                    −
                  </button>
                  <span className="min-w-[20px] text-center text-sm font-semibold">{detailQty}</span>
                  <button
                    type="button"
                    onClick={() => setDetailQty((q) => q + 1)}
                    className="px-2 text-base font-bold text-[#e8c67e]"
                  >
                    +
                  </button>
                </div>

                {detailItem.available ? (
                  <button
                    type="button"
                    onClick={() => {
                      addToCart(detailItem, selectedCustoms, detailQty, specialNotes);
                      setDetailItem(null);
                      setCartOpen(true);
                    }}
                    className="rounded-full bg-[#d8b162] px-7 py-3 text-xs font-bold tracking-[0.12em] text-[#1a1008] uppercase hover:bg-[#e5c278]"
                  >
                    Add to Cart • ₹{detailUnitPrice * detailQty}
                  </button>
                ) : (
                  <span className="rounded-full border border-amber-400/40 bg-amber-500/15 px-5 py-2.5 text-xs font-semibold text-amber-200">
                    Seasonal Dish — Not Available Today
                  </span>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
}
