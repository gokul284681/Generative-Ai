"use client";

import React from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, Check } from "lucide-react";
import { apiFetch } from "@/services/api";
import { ModuleHeader } from "@/components/layout/ModuleHeader";

interface NotificationRow {
  id: string;
  title: string;
  message: string;
  severity: string;
  character_name: string;
  is_read: boolean;
  link_route: string;
  created_at: string;
}

export default function CommunicationsPage() {
  const qc = useQueryClient();
  const { data: notifs } = useQuery({
    queryKey: ["notifications"],
    queryFn: () => apiFetch<NotificationRow[]>("/platform/notifications"),
  });

  const readMut = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/platform/notifications/${id}/read`, { method: "PATCH" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notifications"] }),
  });

  return (
    <div className="space-y-6">
      <ModuleHeader
        title="Communication Centre & Notifications"
        subtitle="Donald Duck delivers real-time SLA warnings, QC exception alerts, and underwriting readiness updates."
        franchise="Mickey Mouse and Friends"
        characterName="Donald Duck"
        state="assistance"
      />

      <div className="space-y-3">
        {(notifs || []).map((n) => (
          <div
            key={n.id}
            className={`flex flex-col justify-between gap-3 rounded-2xl border p-4 text-xs sm:flex-row sm:items-center ${
              n.is_read
                ? "border-slate-800 bg-slate-900/40 opacity-70"
                : "border-blue-500/40 bg-white dark:bg-slate-900/90"
            }`}
          >
            <div>
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-blue-400" />
                <span className="font-bold">{n.title}</span>
                <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] text-slate-300">
                  {n.character_name}
                </span>
              </div>
              <p className="mt-1 text-slate-400">{n.message}</p>
            </div>
            <div className="flex items-center gap-2">
              <Link href={n.link_route} className="rounded-xl bg-blue-600 px-3 py-1.5 font-semibold text-white">
                Open Module
              </Link>
              {!n.is_read && (
                <button
                  onClick={() => readMut.mutate(n.id)}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-700 px-3 py-1.5"
                >
                  <Check className="h-3.5 w-3.5" /> Mark Read
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
