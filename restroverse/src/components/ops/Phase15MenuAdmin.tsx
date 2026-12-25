"use client";

import React, { useState } from "react";
import { Plus, Save } from "lucide-react";
import { opsApi, type StaffRole } from "@/lib/opsService";
import type { MenuItem } from "@/types/restroverse";

interface Phase15MenuAdminProps {
  role: StaffRole;
  menuItems: MenuItem[];
  categories: string[];
  onMenuUpdated: () => Promise<void>;
}

export function Phase15MenuAdmin({ role, menuItems, categories, onMenuUpdated }: Phase15MenuAdminProps) {
  const [name, setName] = useState("");
  const [tamilName, setTamilName] = useState("");
  const [price, setPrice] = useState("245");
  const [category, setCategory] = useState(categories[0] || "Chettinad Specialities");
  const [origin, setOrigin] = useState("Chettinad Heritage");
  const [isVeg, setIsVeg] = useState(true);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const handleToggleAvail = async (item: MenuItem) => {
    setErr(null);
    setMsg(null);
    try {
      await opsApi.upsertMenu(role, {
        ...item,
        available: !item.available,
        stationId: (item as any).stationId || "st_main",
      });
      setMsg(`Updated availability for ${item.name}`);
      await onMenuUpdated();
    } catch (e: any) {
      setErr(e.message);
    }
  };

  const handlePriceBump = async (item: MenuItem, delta: number) => {
    setErr(null);
    setMsg(null);
    try {
      await opsApi.upsertMenu(role, {
        ...item,
        price: Math.max(20, item.price + delta),
        stationId: (item as any).stationId || "st_main",
      });
      setMsg(`Updated ${item.name} price to ₹${item.price + delta} (audited)`);
      await onMenuUpdated();
    } catch (e: any) {
      setErr(e.message);
    }
  };

  const handleCreateDish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setErr(null);
    setMsg(null);
    try {
      await opsApi.upsertMenu(role, {
        name: name.trim(),
        tamilName: tamilName.trim() || name.trim(),
        categories: [category],
        regionalOrigin: origin,
        heritageClassification: "Regional Variation",
        description: `Authentic freshly prepared ${name.trim()} crafted in our Chettinad heritage kitchen.`,
        price: Number(price) || 245,
        isVeg,
        spiceLevel: "Medium",
        prepTime: 18,
        available: true,
        seasonalOnly: false,
        stationId: isVeg ? "st_main" : "st_curry",
        image: isVeg ? "/images/menu/veg-roast.png" : "/images/menu/chettinad-chicken.png",
      });
      setMsg(`Created "${name}" & synced immediately to Customer Menu and Staff POS!`);
      setName("");
      setTamilName("");
      await onMenuUpdated();
    } catch (e: any) {
      setErr(e.message);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-semibold text-[#faf5ec]">
          Phase 15 — Menu, Pricing &amp; Heritage Configuration Admin
        </h2>
        <p className="text-xs text-[#cbb694]">
          Every price edit or availability toggle updates SQLite immediately across Customer Menu &amp; Staff POS with audit logging.
        </p>
      </div>

      {err && <div className="rounded-xl border border-red-400/40 bg-red-500/15 px-4 py-2 text-xs text-red-200">{err}</div>}
      {msg && <div className="rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-4 py-2 text-xs text-emerald-200">{msg}</div>}

      {/* Create New Dish Form */}
      <form onSubmit={handleCreateDish} className="grid gap-3 rounded-2xl border border-white/15 bg-[#1c120d] p-4 sm:grid-cols-6">
        <input
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="English Dish Name *"
          className="sm:col-span-2 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs text-[#faf5ec]"
        />
        <input
          type="text"
          value={tamilName}
          onChange={(e) => setTamilName(e.target.value)}
          placeholder="தமிழ் பெயர் (Optional)"
          className="rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs text-[#faf5ec]"
        />
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="rounded-xl border border-white/15 bg-[#140d09] px-2.5 py-2 text-xs">
          {categories.map((c) => <option key={c}>{c}</option>)}
        </select>
        <input
          type="number"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          placeholder="₹ Price"
          className="rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs text-[#faf5ec]"
        />
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsVeg((v) => !v)}
            className={`rounded-xl border px-2.5 py-2 text-[11px] font-semibold ${isVeg ? "border-emerald-400 text-emerald-300" : "border-red-400 text-red-300"}`}
          >
            {isVeg ? "Veg" : "Non-Veg"}
          </button>
          <button type="submit" className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-[#d8b162] px-3 py-2 text-xs font-bold text-[#1a1008]">
            <Plus className="h-3.5 w-3.5" /> Add
          </button>
        </div>
        <div className="sm:col-span-6 flex items-center gap-3 text-[11px] text-[#cbb694]">
          <span>Regional Origin:</span>
          {["Chettinad Heritage", "Tamil Nadu Regional", "Chettinad-Inspired Contemporary"].map((o) => (
            <button
              key={o}
              type="button"
              onClick={() => setOrigin(o)}
              className={`rounded-full px-3 py-0.5 ${origin === o ? "bg-[#8d3326] text-white" : "bg-white/5"}`}
            >
              {o}
            </button>
          ))}
        </div>
      </form>

      {/* Catalogue Table */}
      <div className="rounded-2xl border border-white/15 bg-[#1c120d] p-4 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-white/10 text-[#cbb694]">
            <tr>
              <th className="py-2 pr-3">Dish (EN / தமிழ்)</th>
              <th className="py-2 pr-3">Origin</th>
              <th className="py-2 pr-3">Price</th>
              <th className="py-2 pr-3">Status</th>
              <th className="py-2">Admin Controls</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {menuItems.map((it) => (
              <tr key={it.id}>
                <td className="py-2.5 pr-3">
                  <p className="font-semibold text-[#faf5ec]">{it.name}</p>
                  <p className="text-[10px] text-[#d8b162]">{it.tamilName}</p>
                </td>
                <td className="py-2.5 pr-3 text-[#cbb694]">{it.regionalOrigin}</td>
                <td className="py-2.5 pr-3 font-bold text-[#e8c67e]">₹{it.price}</td>
                <td className="py-2.5 pr-3">
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${it.available ? "bg-emerald-500/20 text-emerald-200" : "bg-amber-500/20 text-amber-200"}`}>
                    {it.available ? "Active" : "Unavailable / Seasonal"}
                  </span>
                </td>
                <td className="py-2.5 flex flex-wrap gap-1.5">
                  <button type="button" onClick={() => handlePriceBump(it, 10)} className="rounded border border-white/15 px-2 py-1 hover:border-[#d8b162]">+₹10</button>
                  <button type="button" onClick={() => handlePriceBump(it, -10)} className="rounded border border-white/15 px-2 py-1 hover:border-[#d8b162]">−₹10</button>
                  <button type="button" onClick={() => handleToggleAvail(it)} className="inline-flex items-center gap-1 rounded bg-white/10 px-2.5 py-1 hover:bg-[#d8b162] hover:text-[#1a1008]">
                    <Save className="h-3 w-3" /> {it.available ? "Pause" : "Activate"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
