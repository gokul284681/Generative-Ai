"use client";

import React, { useEffect, useState } from "react";
import { BarChart3, Send, Sparkles } from "lucide-react";
import { opsApi, type StaffRole } from "@/lib/opsService";

interface Phase18AnalyticsAIProps {
  role: StaffRole;
  outletId: string;
}

export function Phase18AnalyticsAI({ role, outletId }: Phase18AnalyticsAIProps) {
  const [stats, setStats] = useState<any>(null);
  const [question, setQuestion] = useState("Which Chettinad dishes sold the most and what is our gross sales?");
  const [aiReply, setAiReply] = useState<any>(null);
  const [asking, setAsking] = useState(false);

  useEffect(() => {
    opsApi.getAnalytics(role, outletId).then(setStats).catch(() => {});
  }, [role, outletId]);

  const handleAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim() || asking) return;
    setAsking(true);
    try {
      const res = await opsApi.askChefBrunoAI(role, question, outletId);
      setAiReply(res);
    } finally {
      setAsking(false);
    }
  };

  if (!stats) return <p className="text-xs text-[#cbb694]">Loading Persisted Business Intelligence...</p>;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-semibold text-[#faf5ec]">
          Phase 18 — Executive Analytics &amp; Chef Bruno AI Assistant
        </h2>
        <p className="text-xs text-[#cbb694]">
          Source: <strong>{stats.data_source}</strong> • Period: {stats.reporting_period}
        </p>
      </div>

      {/* Executive KPI Cards (100% Real Persisted Sums) */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Gross Sales", value: `₹${stats.gross_sales}` },
          { label: "Net Sales", value: `₹${stats.net_sales}` },
          { label: "Persisted Orders", value: stats.total_orders },
          { label: "Avg Order Value", value: `₹${stats.avg_order_value}` },
          { label: "Veg Revenue", value: `₹${stats.veg_vs_nonveg.veg}` },
          { label: "Non-Veg Revenue", value: `₹${stats.veg_vs_nonveg.nonveg}` },
          { label: "Forgotten Flavours", value: `₹${stats.forgotten_flavours_revenue}` },
          { label: "Inventory Value", value: `₹${stats.inventory_valuation}` },
        ].map((kpi) => (
          <div key={kpi.label} className="rounded-2xl border border-white/15 bg-[#1c120d] p-4">
            <p className="text-[10px] font-semibold tracking-wider text-[#cbb694] uppercase">{kpi.label}</p>
            <p className="mt-1 font-crest text-2xl font-bold text-[#e8c67e]">{kpi.value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Top Dishes & Channel Breakdown */}
        <div className="rounded-2xl border border-white/15 bg-[#1c120d] p-5 text-xs">
          <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-[#faf5ec]">
            <BarChart3 className="h-4 w-4 text-[#d8b162]" /> Persisted Dish &amp; Channel Breakdown
          </h3>
          <div className="mt-3 space-y-2">
            {stats.top_dishes.length === 0 ? (
              <p className="text-[#cbb694]">Place an order in Phases 1–10 or Staff POS to populate live dish analytics.</p>
            ) : (
              stats.top_dishes.map((d: any) => (
                <div key={d.name} className="flex items-center justify-between rounded-xl bg-black/25 px-3 py-2">
                  <span>{d.name} ({d.qty} sold)</span>
                  <span className="font-bold text-[#e8c67e]">₹{d.revenue}</span>
                </div>
              ))
            )}
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2 border-t border-white/10 pt-3 text-center">
            <div className="rounded-lg bg-white/5 p-2"><p className="text-[10px] text-[#cbb694]">Dine-In</p><p className="font-bold">₹{stats.mode_breakdown["dine-in"]}</p></div>
            <div className="rounded-lg bg-white/5 p-2"><p className="text-[10px] text-[#cbb694]">Takeaway</p><p className="font-bold">₹{stats.mode_breakdown.takeaway}</p></div>
            <div className="rounded-lg bg-white/5 p-2"><p className="text-[10px] text-[#cbb694]">Delivery</p><p className="font-bold">₹{stats.mode_breakdown.delivery}</p></div>
          </div>
        </div>

        {/* Chef Bruno AI Intelligence Assistant */}
        <div className="flex flex-col justify-between rounded-2xl border border-[#d8b162]/30 bg-[#1c120d] p-5 text-xs">
          <div>
            <h3 className="flex items-center gap-2 font-display text-xl font-semibold text-[#e8c67e]">
              <Sparkles className="h-4 w-4" /> Chef Bruno — Restaurant Intelligence Assistant
            </h3>
            <p className="mt-1 text-[11px] text-[#cbb694]">
              Queries real persisted database figures directly. Never invents financials or alters prices/refunds autonomously.
            </p>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {[
                "What are today's total sales?",
                "Which Chettinad dishes sold the most?",
                "Which forgotten recipes and veg dishes are performing?",
                "Which ingredients are running low?",
              ].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setQuestion(preset)}
                  className="rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-[10px] text-[#e8dcc8] hover:border-[#d8b162]"
                >
                  {preset}
                </button>
              ))}
            </div>

            {aiReply && (
              <div className="mt-4 rounded-2xl border border-[#d8b162]/30 bg-black/35 p-3.5">
                <p className="text-sm leading-relaxed text-[#faf5ec]">{aiReply.answer}</p>
                <p className="mt-2 text-[10px] text-[#cbb694]">
                  Source: {aiReply.data_source} • {new Date(aiReply.timestamp).toLocaleTimeString()}
                </p>
              </div>
            )}
          </div>

          <form onSubmit={handleAsk} className="mt-4 flex gap-2">
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              className="flex-1 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs text-[#faf5ec]"
              placeholder="Ask Chef Bruno about sales, stock, or heritage dishes..."
            />
            <button
              type="submit"
              disabled={asking}
              className="inline-flex items-center gap-1 rounded-full bg-[#d8b162] px-4 py-2 text-xs font-bold text-[#1a1008]"
            >
              <Send className="h-3.5 w-3.5" /> Ask
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
