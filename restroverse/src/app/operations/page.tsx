"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, RefreshCw, Shield } from "lucide-react";
import { fetchMenuData, fetchRestaurantConfig, fetchTablesState } from "@/lib/restaurantService";
import { connectOpsWebSocket, opsApi, type StaffProfile, type StaffRole } from "@/lib/opsService";
import { Phase11KDS } from "@/components/ops/Phase11KDS";
import { Phase12POS } from "@/components/ops/Phase12POS";
import { Phase13TablesOps } from "@/components/ops/Phase13TablesOps";
import { Phase14Billing } from "@/components/ops/Phase14Billing";
import { Phase15MenuAdmin } from "@/components/ops/Phase15MenuAdmin";
import { Phase16Inventory } from "@/components/ops/Phase16Inventory";
import { Phase17Workforce } from "@/components/ops/Phase17Workforce";
import { Phase18AnalyticsAI } from "@/components/ops/Phase18AnalyticsAI";

type OpsTab = "kds" | "pos" | "tables" | "billing" | "menu_admin" | "inventory" | "workforce" | "analytics";

const ROLE_ALLOWED_TABS: Record<StaffRole, OpsTab[]> = {
  Owner: ["kds", "pos", "tables", "billing", "menu_admin", "inventory", "workforce", "analytics"],
  Manager: ["kds", "pos", "tables", "billing", "menu_admin", "inventory", "workforce", "analytics"],
  Chef: ["kds"],
  Waiter: ["pos", "tables"],
  Cashier: ["pos", "tables", "billing"],
  Inventory: ["inventory"],
};

const QUICK_STAFF_ACCOUNTS = [
  { id: "emp_owner", label: "Owner (Annamalai)", pin: "1111", role: "Owner" },
  { id: "emp_mgr", label: "Manager (Lakshmi)", pin: "2222", role: "Manager" },
  { id: "emp_chef", label: "Head Chef (Chef Bruno)", pin: "3333", role: "Chef" },
  { id: "emp_cash", label: "Cashier (Senthil)", pin: "4444", role: "Cashier" },
  { id: "emp_wait1", label: "Waiter (Karthik)", pin: "5555", role: "Waiter" },
  { id: "emp_inv", label: "Inventory (Arumugam)", pin: "7777", role: "Inventory" },
];

export default function OperationsPortalPage() {
  const [staff, setStaff] = useState<StaffProfile | null>(null);
  const [empId, setEmpId] = useState("emp_owner");
  const [pin, setPin] = useState("1111");
  const [loginErr, setLoginErr] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<OpsTab>("kds");
  const [activeOutlet, setActiveOutlet] = useState("karaikudi");
  const [orders, setOrders] = useState<any[]>([]);
  const [tables, setTables] = useState<any[]>([]);
  const [menuItems, setMenuItems] = useState<any[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [stations, setStations] = useState<any[]>([]);

  const loadAll = useCallback(async (role: StaffRole) => {
    try {
      const [ords, tbls, menu, cfg] = await Promise.all([
        opsApi.listOrders(role),
        fetchTablesState(),
        fetchMenuData(true),
        fetchRestaurantConfig(),
      ]);
      setOrders(ords.orders);
      setTables(tbls.tables);
      setMenuItems(menu.items);
      setCategories(menu.categories);
      setStations((cfg as any).kitchen_stations || [
        { id: "st_main", code: "MAIN", name: "Main Kitchen" },
        { id: "st_curry", code: "CURRY", name: "Chettinad Curry" },
        { id: "st_biryani", code: "RICE", name: "Rice & Biryani" },
        { id: "st_tiffin", code: "TIFFIN", name: "Tiffin" },
        { id: "st_beverage", code: "BEV", name: "Beverage" },
        { id: "st_dessert", code: "SWEET", name: "Sweets" },
      ]);
    } catch {
      // ignore if backend warming up
    }
  }, []);

  useEffect(() => {
    if (!staff) return;
    loadAll(staff.role);
    const disconnect = connectOpsWebSocket(() => loadAll(staff.role));
    return disconnect;
  }, [staff, loadAll]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginErr(null);
    try {
      const res = await opsApi.login(empId, pin);
      setStaff(res.employee);
      const allowed = ROLE_ALLOWED_TABS[res.employee.role];
      setActiveTab(allowed[0]);
    } catch (err: any) {
      setLoginErr(err.message || "Authentication failed");
    }
  };

  if (!staff) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#140d09] px-4 py-12 text-[#faf5ec]">
        <div className="w-full max-w-md rounded-3xl border border-[#d8b162]/30 bg-[#1c120d] p-7 shadow-2xl">
          <div className="flex items-center justify-between">
            <span className="font-crest text-lg font-bold tracking-[0.2em] text-[#e8c67e]">RESTROVERSE</span>
            <Link href="/" className="text-xs text-[#cbb694] hover:text-[#e8c67e]">← Customer Mansion</Link>
          </div>
          <h1 className="mt-4 font-display text-3xl font-semibold">Staff &amp; Management Portal</h1>
          <p className="mt-1 text-xs text-[#cbb694]">
            Role-based access across KDS, POS, Table Management, Billing, Menu Admin, Inventory, Workforce &amp; BI.
          </p>

          <form onSubmit={handleLogin} className="mt-5 space-y-3">
            <div>
              <label className="mb-1 block text-xs text-[#cbb694]">Staff Account</label>
              <select
                value={empId}
                onChange={(e) => {
                  const found = QUICK_STAFF_ACCOUNTS.find((a) => a.id === e.target.value);
                  setEmpId(e.target.value);
                  if (found) setPin(found.pin);
                }}
                className="w-full rounded-xl border border-white/15 bg-[#140d09] px-3.5 py-2.5 text-xs text-[#faf5ec]"
              >
                {QUICK_STAFF_ACCOUNTS.map((a) => (
                  <option key={a.id} value={a.id}>{a.label} — PIN {a.pin}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#cbb694]">Staff PIN</label>
              <input
                type="password"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-xs text-[#faf5ec]"
              />
            </div>
            {loginErr && <p className="text-xs text-red-300">{loginErr}</p>}
            <button type="submit" className="w-full rounded-full bg-[#d8b162] py-3 text-xs font-bold tracking-wider text-[#1a1008] uppercase">
              Sign In to Operations
            </button>
          </form>
        </div>
      </div>
    );
  }

  const allowedTabs = ROLE_ALLOWED_TABS[staff.role];
  const TAB_META: Array<{ id: OpsTab; label: string }> = [
    { id: "kds", label: "11. Kitchen (KDS)" },
    { id: "pos", label: "12. Staff POS" },
    { id: "tables", label: "13. Tables" },
    { id: "billing", label: "14. Cashier Billing" },
    { id: "menu_admin", label: "15. Menu Admin" },
    { id: "inventory", label: "16. Inventory" },
    { id: "workforce", label: "17. Workforce" },
    { id: "analytics", label: "18. BI & AI" },
  ];

  return (
    <div className="min-h-screen bg-[#140d09] text-[#faf5ec]">
      {/* Top Operations Header */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#18100c]/95 px-4 py-3 backdrop-blur-md sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link href="/" className="inline-flex items-center gap-1 rounded-full border border-white/15 px-3 py-1 text-xs text-[#cbb694] hover:text-[#e8c67e]">
              <ArrowLeft className="h-3.5 w-3.5" /> Mansion
            </Link>
            <span className="font-crest text-base font-bold tracking-[0.2em] text-[#e8c67e]">RESTROVERSE OPS</span>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#d8b162]/40 bg-[#d8b162]/10 px-3 py-1 text-[#e8c67e]">
              <Shield className="h-3.5 w-3.5" /> {staff.name} ({staff.role})
            </span>
            <button type="button" onClick={() => loadAll(staff.role)} className="rounded-full border border-white/15 p-1.5 hover:border-[#d8b162]" aria-label="Refresh">
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
            <button type="button" onClick={() => setStaff(null)} className="rounded-full border border-white/15 px-3 py-1 text-[#cbb694] hover:text-white">
              Switch Role
            </button>
          </div>
        </div>

        <nav className="no-scrollbar mx-auto mt-3 flex max-w-7xl gap-1.5 overflow-x-auto pb-1">
          {TAB_META.filter((t) => allowedTabs.includes(t.id)).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                activeTab === t.id ? "bg-[#d8b162] text-[#1a1008]" : "border border-white/10 bg-white/5 text-[#e8dcc8] hover:border-[#d8b162]/45"
              }`}
            >
              {t.label}
            </button>
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-8">
        {activeTab === "kds" && <Phase11KDS role={staff.role} orders={orders} stations={stations} onRefresh={() => loadAll(staff.role)} />}
        {activeTab === "pos" && <Phase12POS role={staff.role} orders={orders} tables={tables} menuItems={menuItems} onRefresh={() => loadAll(staff.role)} />}
        {activeTab === "tables" && <Phase13TablesOps role={staff.role} tables={tables} onRefresh={() => loadAll(staff.role)} />}
        {activeTab === "billing" && <Phase14Billing role={staff.role} orders={orders} onRefresh={() => loadAll(staff.role)} />}
        {activeTab === "menu_admin" && <Phase15MenuAdmin role={staff.role} menuItems={menuItems} categories={categories} onMenuUpdated={() => loadAll(staff.role)} />}
        {activeTab === "inventory" && <Phase16Inventory role={staff.role} />}
        {activeTab === "workforce" && <Phase17Workforce role={staff.role} activeOutlet={activeOutlet} onChangeOutlet={setActiveOutlet} />}
        {activeTab === "analytics" && <Phase18AnalyticsAI role={staff.role} outletId={activeOutlet} />}
      </main>
    </div>
  );
}
