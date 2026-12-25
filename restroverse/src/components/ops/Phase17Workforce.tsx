"use client";

import React, { useEffect, useState } from "react";
import { Building2, CheckCircle2, UserCheck } from "lucide-react";
import { opsApi, type StaffRole } from "@/lib/opsService";

interface Phase17WorkforceProps {
  role: StaffRole;
  activeOutlet: string;
  onChangeOutlet: (id: string) => void;
}

export function Phase17Workforce({ role, activeOutlet, onChangeOutlet }: Phase17WorkforceProps) {
  const [data, setData] = useState<any>(null);

  const load = async () => {
    const res = await opsApi.getWorkforce(role);
    setData(res);
  };

  useEffect(() => {
    load();
  }, [role]);

  if (!data) return <p className="text-xs text-[#cbb694]">Loading Workforce &amp; Outlets...</p>;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-semibold text-[#faf5ec]">
          Phase 17 — Workforce, Shifts &amp; Multi-Outlet Management
        </h2>
        <p className="text-xs text-[#cbb694]">
          Role-based staff directory, live attendance check-in/out, multi-outlet selector, and immutable audit trail.
        </p>
      </div>

      {/* Multi-Outlet Switcher */}
      <div className="grid gap-3 sm:grid-cols-3">
        {data.outlets.map((o: any) => (
          <button
            key={o.id}
            type="button"
            onClick={() => onChangeOutlet(o.id)}
            className={`rounded-2xl border p-4 text-left transition-all ${
              activeOutlet === o.id ? "border-[#d8b162] bg-[#d8b162]/15" : "border-white/15 bg-[#1c120d]"
            }`}
          >
            <div className="flex items-center justify-between">
              <Building2 className="h-4 w-4 text-[#d8b162]" />
              {activeOutlet === o.id && <CheckCircle2 className="h-4 w-4 text-emerald-400" />}
            </div>
            <p className="mt-2 font-display text-lg font-semibold text-[#faf5ec]">{o.name}</p>
            <p className="text-xs text-[#cbb694]">{o.address}, {o.city}</p>
          </button>
        ))}
      </div>

      {/* Staff Directory & Attendance */}
      <div className="rounded-2xl border border-white/15 bg-[#1c120d] p-4 overflow-x-auto">
        <h3 className="font-display text-lg font-semibold text-[#e8c67e]">Staff Roster &amp; Live Attendance</h3>
        <table className="mt-2 w-full text-left text-xs">
          <thead className="border-b border-white/10 text-[#cbb694]">
            <tr><th className="py-2">Name</th><th className="py-2">Role</th><th className="py-2">Department</th><th className="py-2">Shift</th><th className="py-2">Attendance</th></tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {data.employees.map((e: any) => (
              <tr key={e.id}>
                <td className="py-2.5 font-semibold text-[#faf5ec]">{e.name}</td>
                <td className="py-2.5 text-[#e8c67e]">{e.role}</td>
                <td className="py-2.5 text-[#cbb694]">{e.department}</td>
                <td className="py-2.5 text-[#cbb694]">{e.shift_label}</td>
                <td className="py-2.5">
                  <button
                    type="button"
                    onClick={async () => {
                      const upd = await opsApi.toggleAttendance(role, e.id);
                      setData(upd);
                    }}
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold ${
                      e.checked_in ? "bg-emerald-500/20 text-emerald-200" : "border border-white/15 bg-white/5 text-[#cbb694]"
                    }`}
                  >
                    <UserCheck className="h-3 w-3" /> {e.checked_in ? "Checked In" : "Check In"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Audit Log */}
      <div className="rounded-2xl border border-white/15 bg-[#1c120d] p-4 text-xs">
        <h3 className="font-display text-lg font-semibold text-[#e8c67e]">Recent Operational Audit Logs</h3>
        <div className="mt-2 space-y-1 max-h-40 overflow-y-auto text-[11px] text-[#cbb694]">
          {data.audit_logs.map((a: any) => (
            <div key={a.id} className="flex justify-between border-b border-white/5 py-1">
              <span>[{a.role}] {a.action} → {a.entity}: {a.details}</span>
              <span>{new Date(a.created_at).toLocaleTimeString()}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
