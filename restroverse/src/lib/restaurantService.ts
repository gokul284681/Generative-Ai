import {
  DEFAULT_COUPONS,
  DEFAULT_DELIVERY_ZONES,
  DEFAULT_MANSION_ZONES,
  DEFAULT_MENU_CATEGORIES,
  DEFAULT_MENU_ITEMS,
  DEFAULT_PAYMENT_METHODS,
  DEFAULT_TABLES,
} from "@/data/restaurantDefaults";
import type {
  CartItem,
  CartQuote,
  CouponOffer,
  DeliveryZone,
  DiningTable,
  MansionZone,
  MenuItem,
  OrderMode,
  OrderRecord,
  PaymentMethodConfig,
  PaymentMethodId,
} from "@/types/restroverse";

export const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";
const HOLD_TTL_SEC = 600;
const LOCAL_TABLES_KEY = "rv_dev_tables_v2";
const LOCAL_ORDERS_KEY = "rv_dev_orders_v2";

function getLocalTables(): DiningTable[] {
  if (typeof window === "undefined") return DEFAULT_TABLES;
  try {
    const raw = window.localStorage.getItem(LOCAL_TABLES_KEY);
    const list: DiningTable[] = raw ? JSON.parse(raw) : structuredClone(DEFAULT_TABLES);
    const now = Date.now() / 1000;
    let changed = false;
    const cleaned = list.map((t) => {
      if (t.status === "held" && (t.hold_expires_at ?? 0) <= now) {
        changed = true;
        const copy = { ...t, status: "available" as const };
        delete copy.held_by;
        delete copy.hold_expires_at;
        return copy;
      }
      return t;
    });
    if (changed || !raw) window.localStorage.setItem(LOCAL_TABLES_KEY, JSON.stringify(cleaned));
    return cleaned;
  } catch {
    return DEFAULT_TABLES;
  }
}

function saveLocalTables(tables: DiningTable[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LOCAL_TABLES_KEY, JSON.stringify(tables));
  } catch {
    // ignore
  }
}

export async function fetchRestaurantConfig(): Promise<{
  mansionZones: MansionZone[];
  deliveryZones: DeliveryZone[];
  coupons: CouponOffer[];
  paymentMethods: PaymentMethodConfig[];
  isDevelopmentData: boolean;
}> {
  try {
    const res = await fetch(`${API_BASE}/api/config`, { signal: AbortSignal.timeout(8000) });
    if (res.ok) {
      const data = await res.json();
      return {
        mansionZones: data.mansion_zones,
        deliveryZones: data.delivery_zones,
        coupons: data.coupons ?? DEFAULT_COUPONS,
        paymentMethods: data.payment_methods ?? DEFAULT_PAYMENT_METHODS,
        isDevelopmentData: Boolean(data.is_development_data),
      };
    }
  } catch {
    // Fallback
  }
  return {
    mansionZones: DEFAULT_MANSION_ZONES,
    deliveryZones: DEFAULT_DELIVERY_ZONES,
    coupons: DEFAULT_COUPONS,
    paymentMethods: DEFAULT_PAYMENT_METHODS,
    isDevelopmentData: true,
  };
}

export async function fetchMenuData(includeUnavailable = false): Promise<{
  categories: string[];
  items: MenuItem[];
  isDevelopmentData: boolean;
}> {
  try {
    const res = await fetch(`${API_BASE}/api/menu?include_unavailable=${includeUnavailable}`, {
      signal: AbortSignal.timeout(8000),
    });
    if (res.ok) {
      const data = await res.json();
      return {
        categories: data.categories,
        items: data.items,
        isDevelopmentData: Boolean(data.is_development_data),
      };
    }
  } catch {
    // Fallback
  }
  return {
    categories: DEFAULT_MENU_CATEGORIES,
    items: DEFAULT_MENU_ITEMS,
    isDevelopmentData: true,
  };
}

export async function fetchTablesState(): Promise<{ tables: DiningTable[]; usingBackend: boolean }> {
  try {
    const res = await fetch(`${API_BASE}/api/tables`, { signal: AbortSignal.timeout(1800) });
    if (res.ok) {
      const data = await res.json();
      return { tables: data.tables, usingBackend: true };
    }
  } catch {
    // Fallback
  }
  return { tables: getLocalTables(), usingBackend: false };
}

export async function holdDiningTable(
  tableId: string,
  sessionId: string
): Promise<{ ok: boolean; table?: DiningTable; error?: string; tables: DiningTable[] }> {
  try {
    const res = await fetch(`${API_BASE}/api/tables/${tableId}/hold`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ session_id: sessionId }),
      signal: AbortSignal.timeout(2000),
    });
    if (res.ok) {
      const data = await res.json();
      const latest = await fetchTablesState();
      return { ok: true, table: data.table, tables: latest.tables };
    }
    const err = await res.json().catch(() => ({ detail: "Unable to hold table" }));
    const latest = await fetchTablesState();
    return { ok: false, error: err.detail || "Table unavailable", tables: latest.tables };
  } catch {
    const tables = getLocalTables();
    const target = tables.find((t) => t.id === tableId);
    if (!target) return { ok: false, error: "Table not found", tables };
    if (["occupied", "reserved", "cleaning", "out_of_service"].includes(target.status)) {
      return { ok: false, error: `Table ${target.number} is ${target.status}`, tables };
    }
    if (target.status === "held" && target.held_by !== sessionId) {
      return { ok: false, error: `Table ${target.number} is held by another guest`, tables };
    }
    const now = Date.now() / 1000;
    const updated = tables.map((t) => {
      if (t.id === tableId) {
        return { ...t, status: "held" as const, held_by: sessionId, hold_expires_at: now + HOLD_TTL_SEC };
      }
      if (t.status === "held" && t.held_by === sessionId) {
        const clean = { ...t, status: "available" as const };
        delete clean.held_by;
        delete clean.hold_expires_at;
        return clean;
      }
      return t;
    });
    saveLocalTables(updated);
    return { ok: true, table: updated.find((t) => t.id === tableId), tables: updated };
  }
}

export async function releaseDiningTable(tableId: string, sessionId: string): Promise<DiningTable[]> {
  try {
    const res = await fetch(`${API_BASE}/api/tables/${tableId}/release`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ session_id: sessionId }),
      signal: AbortSignal.timeout(1800),
    });
    if (res.ok) {
      const latest = await fetchTablesState();
      return latest.tables;
    }
  } catch {
    // Fallback
  }
  const tables = getLocalTables().map((t) => {
    if (t.id === tableId && t.status === "held" && t.held_by === sessionId) {
      const clean = { ...t, status: "available" as const };
      delete clean.held_by;
      delete clean.hold_expires_at;
      return clean;
    }
    return t;
  });
  saveLocalTables(tables);
  return tables;
}

export async function fetchCartQuote(
  cart: CartItem[],
  orderMode: OrderMode | null,
  deliveryZone: DeliveryZone,
  couponCode: string | null
): Promise<CartQuote> {
  if (cart.length === 0) {
    return {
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
    };
  }
  try {
    const res = await fetch(`${API_BASE}/api/cart/quote`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        order_mode: orderMode ?? "dine-in",
        delivery_zone_id: deliveryZone.id,
        coupon_code: couponCode,
        items: cart.map((c) => ({
          item_id: c.item.id,
          quantity: c.quantity,
          customizations: c.selectedCustomizations,
          special_instructions: c.specialInstructions,
        })),
      }),
      signal: AbortSignal.timeout(2000),
    });
    if (res.ok) return await res.json();
  } catch {
    // Local deterministic fallback quote
  }

  let itemsSubtotal = 0;
  let customizationCharges = 0;
  let maxPrep = 10;
  cart.forEach((c) => {
    itemsSubtotal += c.item.price * c.quantity;
    let extra = 0;
    Object.values(c.selectedCustomizations).forEach((v) => {
      const m = v.match(/\+₹(\d+)/);
      if (m) extra += Number(m[1]);
    });
    customizationCharges += extra * c.quantity;
    maxPrep = Math.max(maxPrep, c.item.prepTime);
  });
  const gross = itemsSubtotal + customizationCharges;
  let discount = 0;
  let appliedCoupon: string | null = null;
  if (couponCode) {
    const offer = DEFAULT_COUPONS.find((o) => o.code === couponCode.trim().toUpperCase());
    if (offer && gross >= offer.minSubtotal) {
      appliedCoupon = offer.code;
      discount =
        offer.discountType === "percent"
          ? Math.min(Math.round((gross * offer.value) / 100), offer.maxDiscount ?? 9999)
          : offer.value;
    }
  }
  const taxable = Math.max(0, gross - discount);
  const taxAmount = Math.round(taxable * 0.05);
  const deliveryFee = orderMode === "delivery" && deliveryZone.serviceable ? deliveryZone.delivery_fee : 0;
  const minimumOrderRequired = orderMode === "delivery" ? deliveryZone.min_order : 0;
  const minimumOrderMet = orderMode !== "delivery" || (deliveryZone.serviceable && gross >= minimumOrderRequired);
  return {
    itemsSubtotal,
    customizationCharges,
    discount,
    appliedCoupon,
    taxAmount,
    deliveryFee,
    finalPayable: taxable + taxAmount + deliveryFee,
    estimatedPrepMinutes: maxPrep + (orderMode === "delivery" ? 10 : 0),
    minimumOrderMet,
    minimumOrderRequired,
    source: "local-dev",
  };
}

export async function createGuestOrder(payload: {
  idempotencyKey: string;
  sessionId: string;
  orderMode: OrderMode;
  customerName: string;
  mobileNumber: string;
  tableId?: string;
  guestCount?: number;
  pickupSlot?: string;
  deliveryZoneId?: string;
  deliveryAddress?: Record<string, string>;
  couponCode?: string | null;
  cart: CartItem[];
  paymentMethod: PaymentMethodId;
}): Promise<{ ok: boolean; order?: OrderRecord; error?: string }> {
  try {
    const res = await fetch(`${API_BASE}/api/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        idempotency_key: payload.idempotencyKey,
        session_id: payload.sessionId,
        order_mode: payload.orderMode,
        customer_name: payload.customerName,
        mobile_number: payload.mobileNumber,
        table_id: payload.tableId,
        guest_count: payload.guestCount,
        pickup_slot: payload.pickupSlot,
        delivery_zone_id: payload.deliveryZoneId,
        delivery_address: payload.deliveryAddress,
        coupon_code: payload.couponCode,
        payment_method: payload.paymentMethod,
        items: payload.cart.map((c) => ({
          item_id: c.item.id,
          quantity: c.quantity,
          customizations: c.selectedCustomizations,
          special_instructions: c.specialInstructions,
        })),
      }),
      signal: AbortSignal.timeout(3000),
    });
    if (res.ok) {
      const data = await res.json();
      return { ok: true, order: data.order };
    }
    const err = await res.json().catch(() => ({ detail: "Order creation failed" }));
    return { ok: false, error: err.detail || "Order rejected" };
  } catch {
    // Local dev fallback
    const ref = `RV-DEV-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
    const quote = await fetchCartQuote(
      payload.cart,
      payload.orderMode,
      DEFAULT_DELIVERY_ZONES.find((z) => z.id === payload.deliveryZoneId) ?? DEFAULT_DELIVERY_ZONES[0],
      payload.couponCode ?? null
    );
    const localOrder: OrderRecord = {
      orderRef: ref,
      sessionId: payload.sessionId,
      orderMode: payload.orderMode,
      customerName: payload.customerName,
      mobileNumber: payload.mobileNumber,
      tableNumber: payload.tableId,
      guestCount: payload.guestCount,
      pickupSlot: payload.pickupSlot,
      items: payload.cart.map((c) => ({
        itemId: c.item.id,
        name: c.item.name,
        tamilName: c.item.tamilName,
        quantity: c.quantity,
        unitPrice: c.item.price,
        lineTotal: c.item.price * c.quantity,
        customizations: c.selectedCustomizations,
        specialInstructions: c.specialInstructions,
      })),
      quote,
      paymentMethod: payload.paymentMethod,
      paymentStatus: ["pay_at_table", "pay_at_counter", "cash_on_delivery"].includes(payload.paymentMethod)
        ? "pay_on_arrival"
        : "pending",
      stages: [
        { key: "received", label: "Order Received", tamilLabel: "ஆர்டர் பெறப்பட்டது", completed: true, isConfirmedOperationalEvent: true },
        { key: "accepted", label: "Accepted by Kitchen", tamilLabel: "சமையலறை ஏற்றுக்கொண்டது", completed: true, isConfirmedOperationalEvent: true },
        { key: "prep_started", label: "Spice Roasting & Prep", tamilLabel: "மசாலா தயாரிப்பு", completed: false, isConfirmedOperationalEvent: false },
        { key: "ready", label: "Ready", tamilLabel: "தயார்", completed: false, isConfirmedOperationalEvent: false },
      ],
      currentStageIndex: 1,
      createdAt: new Date().toISOString(),
    };
    try {
      window.localStorage.setItem(LOCAL_ORDERS_KEY, JSON.stringify(localOrder));
    } catch {
      // ignore
    }
    return { ok: true, order: localOrder };
  }
}

export async function processSandboxPayment(payload: {
  idempotencyKey: string;
  orderRef: string;
  paymentMethod: PaymentMethodId;
  simulateOutcome: "success" | "fail" | "cancel";
}): Promise<{ status: "success" | "failed" | "cancelled"; transactionRef: string; message: string; order?: OrderRecord }> {
  try {
    const res = await fetch(`${API_BASE}/api/payments/process`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        idempotency_key: payload.idempotencyKey,
        order_ref: payload.orderRef,
        payment_method: payload.paymentMethod,
        simulate_outcome: payload.simulateOutcome,
      }),
      signal: AbortSignal.timeout(3000),
    });
    if (res.ok) return await res.json();
  } catch {
    // Fallback
  }
  const txnRef = `TXN-LOCAL-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
  const resolvedStatus =
    payload.simulateOutcome === "success"
      ? "success"
      : payload.simulateOutcome === "fail"
        ? "failed"
        : "cancelled";
  return {
    status: resolvedStatus,
    transactionRef: txnRef,
    message:
      payload.simulateOutcome === "success"
        ? "Confirmed in Local Development Mode"
        : payload.simulateOutcome === "fail"
          ? "Simulated decline — retry or pick another method"
          : "Cancelled by guest",
  };
}

export async function fetchOrderStatus(orderRef: string): Promise<OrderRecord | null> {
  try {
    const res = await fetch(`${API_BASE}/api/orders/${orderRef}`, { signal: AbortSignal.timeout(2000) });
    if (res.ok) {
      const data = await res.json();
      return data.order;
    }
  } catch {
    // fallback
  }
  return null;
}

export async function advanceOrderStage(orderRef: string): Promise<OrderRecord | null> {
  try {
    const res = await fetch(`${API_BASE}/api/orders/${orderRef}/advance`, { method: "POST", signal: AbortSignal.timeout(2000) });
    if (res.ok) {
      const data = await res.json();
      return data.order;
    }
  } catch {
    // fallback
  }
  return null;
}

export async function submitOrderFeedback(orderRef: string, rating: number, comment: string): Promise<OrderRecord | null> {
  try {
    const res = await fetch(`${API_BASE}/api/orders/${orderRef}/feedback`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rating, comment }),
      signal: AbortSignal.timeout(2000),
    });
    if (res.ok) {
      const data = await res.json();
      return data.order;
    }
  } catch {
    // fallback
  }
  return null;
}

export function connectTablesWebSocket(onUpdate: (tables: DiningTable[]) => void): () => void {
  if (typeof window === "undefined") return () => {};
  let closed = false;
  let ws: WebSocket | null = null;
  try {
    ws = new WebSocket(API_BASE.replace(/^http/, "ws") + "/ws/tables");
    ws.onmessage = (evt) => {
      if (closed) return;
      try {
        const parsed = JSON.parse(evt.data);
        if (parsed.type === "tables_update" && Array.isArray(parsed.tables)) onUpdate(parsed.tables);
      } catch {
        // ignore
      }
    };
  } catch {
    // ignore
  }
  return () => {
    closed = true;
    ws?.close();
  };
}

export function connectOrderWebSocket(orderRef: string, onUpdate: (order: OrderRecord) => void): () => void {
  if (typeof window === "undefined") return () => {};
  let closed = false;
  let ws: WebSocket | null = null;
  try {
    ws = new WebSocket(API_BASE.replace(/^http/, "ws") + `/ws/orders/${orderRef}`);
    ws.onmessage = (evt) => {
      if (closed) return;
      try {
        const parsed = JSON.parse(evt.data);
        if (parsed.type === "order_update" && parsed.order) onUpdate(parsed.order);
      } catch {
        // ignore
      }
    };
  } catch {
    // ignore
  }
  return () => {
    closed = true;
    ws?.close();
  };
}
