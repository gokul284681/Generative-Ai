import { API_BASE } from "@/lib/restaurantService";
import type { DiningTable, OrderRecord } from "@/types/restroverse";

export type StaffRole = "Owner" | "Manager" | "Chef" | "Cashier" | "Waiter" | "Inventory";

export interface StaffProfile {
  id: string;
  outlet_id: string;
  name: string;
  role: StaffRole;
  department: string;
  contact: string;
  checked_in: number;
  shift_label: string;
}

async function opsFetch<T>(path: string, role: StaffRole, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      "X-Staff-Role": role,
      ...(init?.headers || {}),
    },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: `HTTP ${res.status}` }));
    throw new Error(err.detail || `Request failed: ${res.status}`);
  }
  return res.json();
}

export const opsApi = {
  login: (employee_id: string, pin_code: string) =>
    opsFetch<{ employee: StaffProfile }>("/api/staff/login", "Owner", {
      method: "POST",
      body: JSON.stringify({ employee_id, pin_code }),
    }),

  listOrders: (role: StaffRole, outletId?: string) =>
    opsFetch<{ orders: OrderRecord[] }>(
      `/api/ops/orders${outletId ? `?outlet_id=${outletId}` : ""}`,
      role
    ),

  kdsTransition: (role: StaffRole, orderRef: string, action: string, reason?: string, priority?: string) =>
    opsFetch<{ order: OrderRecord }>(`/api/kds/orders/${orderRef}/transition`, role, {
      method: "POST",
      body: JSON.stringify({ action, reason, priority }),
    }),

  kdsItemStatus: (role: StaffRole, itemRowId: number, item_status: string) =>
    opsFetch<{ order: OrderRecord }>(`/api/kds/items/${itemRowId}/status`, role, {
      method: "POST",
      body: JSON.stringify({ item_status }),
    }),

  tableAction: (
    role: StaffRole,
    tableId: string,
    payload: { action: string; waiter?: string; target_table_id?: string }
  ) =>
    opsFetch<{ tables: DiningTable[] }>(`/api/ops/tables/${tableId}/action`, role, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  recordPayment: (role: StaffRole, orderRef: string, amount: number, method: string) =>
    opsFetch<{ order: OrderRecord }>(`/api/billing/orders/${orderRef}/pay`, role, {
      method: "POST",
      body: JSON.stringify({ amount, method }),
    }),

  issueRefund: (role: StaffRole, orderRef: string, amount: number, reason: string) =>
    opsFetch<{ order: OrderRecord }>(`/api/billing/orders/${orderRef}/refund`, role, {
      method: "POST",
      body: JSON.stringify({ amount, reason }),
    }),

  getShifts: (role: StaffRole) =>
    opsFetch<{ shifts: any[]; transactions: any[] }>("/api/billing/shifts", role),

  manageShift: (role: StaffRole, action: string, amount?: number, cashier_name?: string) =>
    opsFetch<{ shifts: any[] }>("/api/billing/shifts", role, {
      method: "POST",
      body: JSON.stringify({ action, amount, cashier_name }),
    }),

  upsertMenu: (role: StaffRole, payload: any) =>
    opsFetch<{ item: any }>("/api/admin/menu", role, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getInventory: (role: StaffRole) => opsFetch<any>("/api/inventory", role),

  moveStock: (
    role: StaffRole,
    payload: { ingredient_id: string; delta_qty: number; movement_type: string; note: string; to_outlet?: string }
  ) =>
    opsFetch<any>("/api/inventory/move", role, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  createPO: (role: StaffRole, payload: { supplier_id: string; ingredient_id: string; qty: number; total_cost: number }) =>
    opsFetch<any>("/api/inventory/purchase-orders", role, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  receivePO: (role: StaffRole, poId: string) =>
    opsFetch<any>(`/api/inventory/purchase-orders/${poId}/receive`, role, { method: "POST" }),

  getWorkforce: (role: StaffRole) => opsFetch<any>("/api/workforce", role),

  toggleAttendance: (role: StaffRole, empId: string) =>
    opsFetch<any>(`/api/workforce/${empId}/checkin`, role, { method: "POST" }),

  getAnalytics: (role: StaffRole, outletId = "karaikudi") =>
    opsFetch<any>(`/api/analytics/summary?outlet_id=${outletId}`, role),

  askChefBrunoAI: (role: StaffRole, question: string, outlet_id = "karaikudi") =>
    opsFetch<any>("/api/ai/ask", role, {
      method: "POST",
      body: JSON.stringify({ question, outlet_id }),
    }),
};

export function connectOpsWebSocket(onOrder: (order: OrderRecord) => void): () => void {
  if (typeof window === "undefined") return () => {};
  let closed = false;
  let ws: WebSocket | null = null;
  try {
    ws = new WebSocket(API_BASE.replace(/^http/, "ws") + "/ws/operations");
    ws.onmessage = (evt) => {
      if (closed) return;
      try {
        const msg = JSON.parse(evt.data);
        if (msg.type === "ops_order_update" && msg.order) onOrder(msg.order);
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
