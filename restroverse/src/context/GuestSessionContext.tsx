"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  DEFAULT_COUPONS,
  DEFAULT_DELIVERY_ZONES,
  DEFAULT_MANSION_ZONES,
  DEFAULT_MENU_CATEGORIES,
  DEFAULT_MENU_ITEMS,
  DEFAULT_PAYMENT_METHODS,
  DEFAULT_TABLES,
} from "@/data/restaurantDefaults";
import {
  connectTablesWebSocket,
  fetchCartQuote,
  fetchMenuData,
  fetchRestaurantConfig,
  fetchTablesState,
  holdDiningTable,
  releaseDiningTable,
} from "@/lib/restaurantService";
import type {
  AppPhase,
  CartItem,
  CartQuote,
  CouponOffer,
  DeliveryZone,
  DiningTable,
  LanguageCode,
  MansionZone,
  MansionZoneId,
  MenuItem,
  OrderMode,
  OrderRecord,
  PaymentMethodConfig,
  SavedAddress,
} from "@/types/restroverse";

interface GuestSessionContextValue {
  sessionId: string;
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  appPhase: AppPhase;
  setAppPhase: (phase: AppPhase) => void;
  activeZone: MansionZoneId;
  setActiveZone: (zone: MansionZoneId) => void;
  orderMode: OrderMode | null;
  setOrderMode: (mode: OrderMode) => void;

  // Restaurant data
  mansionZones: MansionZone[];
  deliveryZones: DeliveryZone[];
  menuCategories: string[];
  menuItems: MenuItem[];
  coupons: CouponOffer[];
  paymentMethods: PaymentMethodConfig[];
  isDevelopmentData: boolean;
  refreshMenu: () => Promise<void>;

  // Tables (Phase 3)
  tables: DiningTable[];
  selectedTableId: string | null;
  setSelectedTableId: (id: string | null) => void;
  heldTable: DiningTable | null;
  holdSecondsLeft: number;
  holdError: string | null;
  holdTable: (tableId: string) => Promise<boolean>;
  releaseHeldTable: () => Promise<void>;

  // Takeaway & Delivery (Phase 4)
  pickupSlot: string;
  setPickupSlot: (slot: string) => void;
  selectedDeliveryZone: DeliveryZone;
  setSelectedDeliveryZoneId: (id: string) => void;
  deliveryAddress: Omit<SavedAddress, "id" | "label">;
  setDeliveryAddress: React.Dispatch<React.SetStateAction<Omit<SavedAddress, "id" | "label">>>;
  savedAddresses: SavedAddress[];
  saveAddressWithConsent: (label: string) => void;

  // Guest Info (Phase 8 - optional consent saved)
  guestName: string;
  setGuestName: (n: string) => void;
  guestMobile: string;
  setGuestMobile: (m: string) => void;
  guestCount: number;
  setGuestCount: (c: number) => void;

  // Menu, Customization & Cart (Phases 5-7)
  recentlyViewedIds: string[];
  markDishViewed: (id: string) => void;
  editingDish: MenuItem | null;
  setEditingDish: (dish: MenuItem | null) => void;
  cart: CartItem[];
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  cartCount: number;
  cartSubtotal: number;
  appliedCoupon: string | null;
  setAppliedCoupon: (code: string | null) => void;
  cartQuote: CartQuote;
  addToCart: (item: MenuItem, customizations: Record<string, string>, qty?: number, specialInstructions?: string) => void;
  updateCartQty: (cartKey: string, delta: number) => void;
  removeFromCart: (cartKey: string) => void;
  replaceCartItem: (oldCartKey: string, item: MenuItem, customizations: Record<string, string>, qty: number, specialInstructions?: string) => void;
  clearCart: () => void;

  // Order & Tracking (Phases 8-10)
  activeOrder: OrderRecord | null;
  setActiveOrder: React.Dispatch<React.SetStateAction<OrderRecord | null>>;
  discoveredForgottenIds: string[];
}

const GuestSessionContext = createContext<GuestSessionContextValue | null>(null);

const CART_STORAGE_KEY = "rv_guest_cart_v2";
const ADDR_STORAGE_KEY = "rv_saved_addresses_v1";
const RECENT_STORAGE_KEY = "rv_recent_dishes_v1";
const FORGOTTEN_DISCOVERY_KEY = "rv_forgotten_discovered_v1";

export function GuestSessionProvider({ children }: { children: React.ReactNode }) {
  const [sessionId] = useState(() => {
    if (typeof window !== "undefined") {
      const existing = window.sessionStorage.getItem("rv_guest_session");
      if (existing) return existing;
      const created = `guest_${Math.random().toString(36).slice(2, 10)}`;
      window.sessionStorage.setItem("rv_guest_session", created);
      return created;
    }
    return "guest_ssr";
  });

  const [language, setLanguage] = useState<LanguageCode>("en");
  const [appPhase, setAppPhase] = useState<AppPhase>("entry");
  const [activeZone, setActiveZone] = useState<MansionZoneId>("facade");
  const [orderMode, setOrderMode] = useState<OrderMode | null>("dine-in");

  const [mansionZones, setMansionZones] = useState<MansionZone[]>(DEFAULT_MANSION_ZONES);
  const [deliveryZones, setDeliveryZones] = useState<DeliveryZone[]>(DEFAULT_DELIVERY_ZONES);
  const [menuCategories, setMenuCategories] = useState<string[]>(DEFAULT_MENU_CATEGORIES);
  const [menuItems, setMenuItems] = useState<MenuItem[]>(DEFAULT_MENU_ITEMS);
  const [coupons, setCoupons] = useState<CouponOffer[]>(DEFAULT_COUPONS);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethodConfig[]>(DEFAULT_PAYMENT_METHODS);
  const [isDevelopmentData, setIsDevelopmentData] = useState(true);

  const [tables, setTables] = useState<DiningTable[]>(DEFAULT_TABLES);
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null);
  const [holdError, setHoldError] = useState<string | null>(null);
  const [nowEpoch, setNowEpoch] = useState(() => Date.now() / 1000);

  const [pickupSlot, setPickupSlot] = useState("Ready in ~25 mins (ASAP)");
  const [selectedDeliveryZoneId, setSelectedDeliveryZoneId] = useState("karaikudi-core");
  const [deliveryAddress, setDeliveryAddress] = useState<Omit<SavedAddress, "id" | "label">>({
    zoneId: "karaikudi-core",
    house: "",
    street: "",
    area: "Karaikudi Heritage Quarter",
    city: "Karaikudi",
    landmark: "",
    pincode: "630001",
    phone: "",
  });
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);

  const [guestName, setGuestName] = useState("");
  const [guestMobile, setGuestMobile] = useState("");
  const [guestCount, setGuestCount] = useState(2);

  const [recentlyViewedIds, setRecentlyViewedIds] = useState<string[]>([]);
  const [discoveredForgottenIds, setDiscoveredForgottenIds] = useState<string[]>([]);
  const [editingDish, setEditingDish] = useState<MenuItem | null>(null);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [cartQuote, setCartQuote] = useState<CartQuote>({
    itemsSubtotal: 0,
    customizationCharges: 0,
    discount: 0,
    appliedCoupon: null,
    taxAmount: 0,
    deliveryFee: 0,
    finalPayable: 0,
    estimatedPrepMinutes: 0,
    minimumOrderMet: true,
    minimumOrderRequired: 0,
    source: "local-dev",
  });

  const [activeOrder, setActiveOrder] = useState<OrderRecord | null>(null);

  useEffect(() => {
    try {
      const c = window.localStorage.getItem(CART_STORAGE_KEY);
      if (c) setCart(JSON.parse(c));
      const a = window.localStorage.getItem(ADDR_STORAGE_KEY);
      if (a) setSavedAddresses(JSON.parse(a));
      const r = window.localStorage.getItem(RECENT_STORAGE_KEY);
      if (r) setRecentlyViewedIds(JSON.parse(r));
      const f = window.localStorage.getItem(FORGOTTEN_DISCOVERY_KEY);
      if (f) setDiscoveredForgottenIds(JSON.parse(f));
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart]);

  const refreshMenu = useCallback(async () => {
    const m = await fetchMenuData(true);
    setMenuCategories(m.categories);
    setMenuItems(m.items);
  }, []);

  useEffect(() => {
    fetchRestaurantConfig().then((cfg) => {
      setMansionZones(cfg.mansionZones);
      setDeliveryZones(cfg.deliveryZones);
      setCoupons(cfg.coupons);
      setPaymentMethods(cfg.paymentMethods);
      setIsDevelopmentData(cfg.isDevelopmentData);
    });
    refreshMenu();
    fetchTablesState().then((res) => setTables(res.tables));
    const disconnect = connectTablesWebSocket((updated) => setTables(updated));
    return disconnect;
  }, [refreshMenu]);

  useEffect(() => {
    const iv = window.setInterval(() => {
      const now = Date.now() / 1000;
      setNowEpoch(now);
      setTables((prev) => {
        let changed = false;
        const next = prev.map((t) => {
          if (t.status === "held" && (t.hold_expires_at ?? 0) <= now) {
            changed = true;
            const copy = { ...t, status: "available" as const };
            delete copy.held_by;
            delete copy.hold_expires_at;
            return copy;
          }
          return t;
        });
        return changed ? next : prev;
      });
    }, 1000);
    return () => window.clearInterval(iv);
  }, []);

  const selectedDeliveryZone = useMemo(
    () => deliveryZones.find((z) => z.id === selectedDeliveryZoneId) ?? deliveryZones[0],
    [deliveryZones, selectedDeliveryZoneId]
  );

  // Server-authoritative cart quote sync whenever cart, mode, zone, or coupon changes
  useEffect(() => {
    let active = true;
    fetchCartQuote(cart, orderMode, selectedDeliveryZone, appliedCoupon).then((q) => {
      if (active) setCartQuote(q);
    });
    return () => {
      active = false;
    };
  }, [cart, orderMode, selectedDeliveryZone, appliedCoupon]);

  const heldTable = useMemo(
    () => tables.find((t) => t.status === "held" && t.held_by === sessionId) ?? null,
    [tables, sessionId]
  );

  const holdSecondsLeft = useMemo(() => {
    if (!heldTable?.hold_expires_at) return 0;
    return Math.max(0, Math.floor(heldTable.hold_expires_at - nowEpoch));
  }, [heldTable, nowEpoch]);

  const holdTable = useCallback(
    async (tableId: string) => {
      setHoldError(null);
      const res = await holdDiningTable(tableId, sessionId);
      setTables(res.tables);
      if (!res.ok) {
        setHoldError(res.error || "Unable to hold table");
        return false;
      }
      setSelectedTableId(tableId);
      setOrderMode("dine-in");
      return true;
    },
    [sessionId]
  );

  const releaseHeldTable = useCallback(async () => {
    if (!heldTable) return;
    const updated = await releaseDiningTable(heldTable.id, sessionId);
    setTables(updated);
    if (selectedTableId === heldTable.id) setSelectedTableId(null);
  }, [heldTable, sessionId, selectedTableId]);

  const saveAddressWithConsent = useCallback(
    (label: string) => {
      const entry: SavedAddress = {
        id: `addr_${Date.now()}`,
        label: label.trim() || "Saved Address",
        ...deliveryAddress,
        zoneId: selectedDeliveryZoneId,
      };
      setSavedAddresses((prev) => {
        const next = [entry, ...prev].slice(0, 4);
        try {
          window.localStorage.setItem(ADDR_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
    },
    [deliveryAddress, selectedDeliveryZoneId]
  );

  const markDishViewed = useCallback(
    (id: string) => {
      setRecentlyViewedIds((prev) => {
        const next = [id, ...prev.filter((x) => x !== id)].slice(0, 6);
        try {
          window.localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
      const dish = menuItems.find((m) => m.id === id);
      if (dish && dish.categories.includes("Forgotten Flavours")) {
        setDiscoveredForgottenIds((prev) => {
          if (prev.includes(id)) return prev;
          const next = [...prev, id];
          try {
            window.localStorage.setItem(FORGOTTEN_DISCOVERY_KEY, JSON.stringify(next));
          } catch {
            // ignore
          }
          return next;
        });
      }
    },
    [menuItems]
  );

  const buildCartKey = (item: MenuItem, selectedCustomizations: Record<string, string>, specialInstructions?: string) => {
    const customKey = Object.entries(selectedCustomizations)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${k}:${v}`)
      .join("|");
    return `${item.id}::${customKey}::${(specialInstructions || "").trim()}`;
  };

  const addToCart = useCallback(
    (item: MenuItem, selectedCustomizations: Record<string, string>, qty = 1, specialInstructions?: string) => {
      const cartKey = buildCartKey(item, selectedCustomizations, specialInstructions);
      setCart((prev) => {
        const existing = prev.find((c) => c.cartKey === cartKey);
        if (existing) {
          return prev.map((c) => (c.cartKey === cartKey ? { ...c, quantity: c.quantity + qty } : c));
        }
        return [...prev, { cartKey, item, quantity: qty, selectedCustomizations, specialInstructions }];
      });
    },
    []
  );

  const replaceCartItem = useCallback(
    (oldCartKey: string, item: MenuItem, selectedCustomizations: Record<string, string>, qty: number, specialInstructions?: string) => {
      const newKey = buildCartKey(item, selectedCustomizations, specialInstructions);
      setCart((prev) =>
        prev.map((c) =>
          c.cartKey === oldCartKey
            ? { cartKey: newKey, item, quantity: qty, selectedCustomizations, specialInstructions }
            : c
        )
      );
    },
    []
  );

  const updateCartQty = useCallback((cartKey: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => (c.cartKey === cartKey ? { ...c, quantity: c.quantity + delta } : c))
        .filter((c) => c.quantity > 0)
    );
  }, []);

  const removeFromCart = useCallback((cartKey: string) => {
    setCart((prev) => prev.filter((c) => c.cartKey !== cartKey));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    setAppliedCoupon(null);
  }, []);

  const cartCount = useMemo(() => cart.reduce((sum, c) => sum + c.quantity, 0), [cart]);
  const cartSubtotal = cartQuote.itemsSubtotal + cartQuote.customizationCharges;

  return (
    <GuestSessionContext.Provider
      value={{
        sessionId,
        language,
        setLanguage,
        appPhase,
        setAppPhase,
        activeZone,
        setActiveZone,
        orderMode,
        setOrderMode,
        mansionZones,
        deliveryZones,
        menuCategories,
        menuItems,
        coupons,
        paymentMethods,
        isDevelopmentData,
        refreshMenu,
        tables,
        selectedTableId,
        setSelectedTableId,
        heldTable,
        holdSecondsLeft,
        holdError,
        holdTable,
        releaseHeldTable,
        pickupSlot,
        setPickupSlot,
        selectedDeliveryZone,
        setSelectedDeliveryZoneId,
        deliveryAddress,
        setDeliveryAddress,
        savedAddresses,
        saveAddressWithConsent,
        guestName,
        setGuestName,
        guestMobile,
        setGuestMobile,
        guestCount,
        setGuestCount,
        recentlyViewedIds,
        markDishViewed,
        editingDish,
        setEditingDish,
        cart,
        cartOpen,
        setCartOpen,
        cartCount,
        cartSubtotal,
        appliedCoupon,
        setAppliedCoupon,
        cartQuote,
        addToCart,
        updateCartQty,
        removeFromCart,
        replaceCartItem,
        clearCart,
        activeOrder,
        setActiveOrder,
        discoveredForgottenIds,
      }}
    >
      {children}
    </GuestSessionContext.Provider>
  );
}

export function useGuestSession() {
  const ctx = useContext(GuestSessionContext);
  if (!ctx) throw new Error("useGuestSession must be used inside GuestSessionProvider");
  return ctx;
}
