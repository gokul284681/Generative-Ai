"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Bot,
  Clock,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { GlassPanel, SkeletonBlock, StatusChip } from "@/design-system/components";
import { apiFetch, getApiBase } from "@/services/api";
import { useSagaStore } from "@/stores/useSagaStore";

const ORBITAL_AGENTS = [
  { name: "Rama", role: "Orchestrator", img: "/assets/characters/avatar_rama.png", pos: "top-1 left-1/2 -translate-x-1/2" },
  { name: "Hanuman", role: "Extractor", img: "/assets/characters/06_hanuman_assistant_avatar.png", pos: "top-16 left-2" },
  { name: "Lakshmana", role: "Validator", img: "/assets/characters/avatar_lakshmana.png", pos: "top-16 right-2" },
  { name: "Jatayu", role: "Quality Guard", img: "/assets/characters/avatar_jatayu.png", pos: "bottom-2 left-5" },
  { name: "Jambavan", role: "Knowledge", img: "/assets/characters/avatar_jambavan.png", pos: "bottom-2 right-5" },
];

export default function DashboardPage() {
  const router = useRouter();
  const { activeWorkspaceId, setScenario, experienceMode, theme, token } = useSagaStore();
  const [statusFilter, setStatusFilter] = useState("");
  const [quickPrompt, setQuickPrompt] = useState("");

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["dashboard", activeWorkspaceId, statusFilter],
    queryFn: async () => {
      const qs = new URLSearchParams();
      if (activeWorkspaceId) qs.set("workspace_id", activeWorkspaceId);
      if (statusFilter) qs.set("status", statusFilter);
      const res = await apiFetch<any>(`/analytics/dashboard?${qs.toString()}`);
      setScenario("READY", "rama", "confident", "Ayodhya KPIs illuminated from live database.");
      return res;
    },
  });

  const kpis = data?.kpis || {};
  const totalDocs = kpis.total_documents ?? 0;
  const processedDocs = kpis.processed_documents ?? 0;
  const pendingDocs = kpis.pending_documents ?? 0;
  const openExceptions = kpis.open_exceptions ?? 0;
  const humanReview = kpis.human_review_queue ?? 0;
  const clsPct =
    kpis.avg_classification_confidence !== null && kpis.avg_classification_confidence !== undefined
      ? `${Math.round(kpis.avg_classification_confidence * 100)}%`
      : "—";

  const journeyStages = [
    { label: "Upload", status: totalDocs > 0 ? `${totalDocs} Stored` : "Ready", active: totalDocs > 0, iconImg: "/assets/icons/icon_upload.png", route: "/upload" },
    { label: "OCR", status: processedDocs > 0 ? `${processedDocs} Scanned` : "Pending", active: processedDocs > 0, iconImg: "/assets/icons/icon_ocr.png", route: "/ocr" },
    { label: "Classification", status: clsPct !== "—" ? `${clsPct} Avg` : "Pending", active: totalDocs > 0, iconImg: "/assets/icons/icon_classification.png", route: "/classification" },
    { label: "Extraction", status: `${kpis.total_extracted_fields ?? 0} Fields`, active: (kpis.total_extracted_fields ?? 0) > 0, iconImg: "/assets/icons/icon_extraction.png", route: "/extraction" },
    { label: "Validation", status: openExceptions > 0 ? `${openExceptions} Alert` : "Verified", active: true, warn: openExceptions > 0, iconImg: "/assets/icons/icon_validation.png", route: "/validation" },
    { label: "QC", status: `${kpis.qc_passed ?? 0}/${kpis.qc_reviews_total ?? 0} Pass`, active: (kpis.qc_reviews_total ?? 0) > 0, iconImg: "/assets/icons/icon_analytics.png", route: "/quality-control" },
    { label: "Completion", status: humanReview > 0 ? `${humanReview} Review` : "Ready", active: humanReview === 0 && totalDocs > 0, iconImg: "/assets/icons/icon_ai_agent.png", route: "/underwriting" },
  ];

  const downloadSummaryCsv = async () => {
    const res = await fetch(`${getApiBase()}/analytics/export.csv`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "insureiq_dashboard_summary.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AppShell
      title="Ayodhya Royal Command Chamber"
      description="Live commercial insurance operations, submission queues, AI agent telemetry, and governance alerts."
      actions={
        <div className="flex items-center gap-2">
          <select
            aria-label="Filter dashboard by processing status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-paleBlue/25 bg-sapphireDeep px-2.5 py-1.5 text-xs text-iceBlue"
          >
            <option value="">All Document Statuses</option>
            <option value="completed">Completed</option>
            <option value="processing">Processing</option>
            <option value="queued">Queued</option>
            <option value="failed">Failed</option>
          </select>
          <button
            type="button"
            onClick={() => refetch()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-paleBlue/25 bg-royalIndigo/60 px-3 py-1.5 text-xs text-sagaWhite hover:border-sagaGold/60"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
        </div>
      }
    >
      {isLoading ? (
        <SkeletonBlock rows={6} />
      ) : error ? (
        <GlassPanel title="Command Chamber Unavailable">
          <p className="text-xs text-rose-300">{(error as Error).message}</p>
        </GlassPanel>
      ) : (
        <div className="space-y-4">
          {experienceMode !== "professional" && theme === "dark" && (
            <section className="relative overflow-hidden rounded-2xl border border-sagaGold/45 shadow-[0_18px_48px_-12px_rgba(8,13,37,0.9)]">
              <img
                src="/assets/backgrounds/02_ayodhya_dashboard.png"
                alt="Ayodhya Citadel and Guardians"
                className="h-56 w-full object-cover object-left sm:h-64"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-midnight/20 via-midnight/65 to-midnight/95" />
              <div className="absolute inset-0 flex flex-col items-end justify-center p-6 text-right sm:p-8">
                <div className="max-w-md space-y-2.5">
                  <div className="inline-flex items-center gap-1.5 rounded-full border border-sagaGold/55 bg-midnight/75 px-3 py-0.5 text-[11px] font-medium text-sagaGold">
                    <Sparkles className="h-3 w-3" /> Living Enterprise Kingdom
                  </div>
                  <h2 className="font-display text-2xl font-bold tracking-wide text-sagaWhite sm:text-3xl">
                    Welcome to INSUREIQ
                  </h2>
                  <p className="text-xs leading-relaxed text-iceBlue/90 sm:text-sm">
                    Where Ancient Wisdom Meets Intelligent Commercial Insurance. Every stage below reflects real verified backend records.
                  </p>
                  <div className="flex flex-wrap justify-end gap-2 pt-1">
                    <Link
                      href="/world-map"
                      className="btn-gold-shimmer inline-flex items-center gap-2 rounded-full border border-sagaGold/80 px-5 py-2 text-xs shadow-lg transition hover:brightness-110"
                    >
                      <span>Explore Your Kingdom</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                    <Link
                      href="/storyboard"
                      className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/50 bg-midnight/80 px-4 py-2 text-xs text-cyan-200 hover:border-sagaGold"
                    >
                      <span>7 Kandas Storyboard</span>
                    </Link>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* Row 2: Document Processing Journey (8 cols) + Key Metrics 2x2 Medallion Grid (4 cols) */}
          <div className="grid gap-4 xl:grid-cols-12">
            <GlassPanel
              className="min-w-0 xl:col-span-8"
              title="Document Processing Journey"
              subtitle="Click any stage node to enter its live workspace"
              rightSlot={<StatusChip label={`Live · ${totalDocs} Docs`} tone="success" />}
            >
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
                {journeyStages.map((st) => (
                  <Link
                    key={st.label}
                    href={st.route}
                    className={`group relative flex flex-col items-center rounded-xl border p-3 text-center transition hover:-translate-y-0.5 ${
                      st.warn
                        ? "border-amber-400/55 bg-amber-500/10"
                        : st.active
                        ? "border-sapphire/50 bg-royalIndigo/40 hover:border-sagaGold"
                        : "border-paleBlue/20 bg-midnight/50"
                    }`}
                  >
                    <div
                      className={`flex h-11 w-11 items-center justify-center overflow-hidden rounded-full border p-1 shadow-inner ${
                        st.warn
                          ? "border-amber-400 bg-amber-500/20"
                          : st.active
                          ? "pipeline-step-active border-sagaGold/70 bg-electricBlue/30"
                          : "border-paleBlue/30 bg-midnight"
                      }`}
                    >
                      <img src={st.iconImg} alt={st.label} className="h-full w-full rounded-full object-cover" />
                    </div>
                    <span className="mt-2 text-xs font-semibold text-sagaWhite">{st.label}</span>
                    <span className="mt-0.5 text-[10px] text-iceBlue/80">{st.status}</span>
                  </Link>
                ))}
              </div>
            </GlassPanel>

            <GlassPanel className="min-w-0 xl:col-span-4" title="Key Metrics" subtitle="Live database counters">
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => router.push("/repository")}
                  className="rounded-xl border border-paleBlue/25 bg-midnight/55 p-3 text-left transition hover:border-sagaGold"
                >
                  <div className="text-[11px] text-paleBlue">Documents Processed</div>
                  <div className="tabular-nums mt-1 text-xl font-bold text-sagaWhite">
                    {processedDocs}/{totalDocs}
                  </div>
                  <div className="mt-0.5 text-[10px] text-emerald-300">{pendingDocs} pending</div>
                </button>

                <button
                  type="button"
                  onClick={() => router.push("/classification")}
                  className="rounded-xl border border-paleBlue/25 bg-midnight/55 p-3 text-left transition hover:border-sagaGold"
                >
                  <div className="text-[11px] text-paleBlue">Avg Cls Confidence</div>
                  <div className="tabular-nums mt-1 text-xl font-bold text-sagaGold">{clsPct}</div>
                  <div className="mt-0.5 text-[10px] text-iceBlue/75">{kpis.total_extracted_fields ?? 0} fields</div>
                </button>

                <button
                  type="button"
                  onClick={() => router.push("/exceptions")}
                  className="rounded-xl border border-paleBlue/25 bg-midnight/55 p-3 text-left transition hover:border-sagaGold"
                >
                  <div className="text-[11px] text-paleBlue">Open Exceptions</div>
                  <div className="tabular-nums mt-1 text-xl font-bold text-amber-300">{openExceptions}</div>
                  <div className="mt-0.5 text-[10px] text-iceBlue/75">SLA Watchtower</div>
                </button>

                <button
                  type="button"
                  onClick={() => router.push("/human-review")}
                  className="rounded-xl border border-paleBlue/25 bg-midnight/55 p-3 text-left transition hover:border-sagaGold"
                >
                  <div className="text-[11px] text-paleBlue">Human Review</div>
                  <div className="tabular-nums mt-1 text-xl font-bold text-sagaWhite">{humanReview}</div>
                  <div className="mt-0.5 text-[10px] text-iceBlue/75">Verification queue</div>
                </button>
              </div>
            </GlassPanel>
          </div>

          {/* Row 3: 4-Panel Command Grid */}
          <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-4">
            {/* 1. AI Agent Command Centre Constellation */}
            <GlassPanel
              title="AI Agent Command Centre"
              rightSlot={
                <Link href="/command-centre" className="text-xs text-sagaGold hover:underline">
                  View All →
                </Link>
              }
            >
              <div className="relative mx-auto h-56 w-full max-w-[280px] rounded-xl border border-sapphire/30 bg-midnight/60">
                <div className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-sagaGold/65 bg-electricBlue/35 shadow-[0_0_28px_rgba(98,134,214,0.6)]">
                  <Bot className="h-6 w-6 text-sagaGold" />
                </div>
                {ORBITAL_AGENTS.map((ag) => (
                  <Link
                    key={ag.name}
                    href="/agents"
                    className={`absolute ${ag.pos} flex flex-col items-center text-center transition hover:scale-105`}
                  >
                    <img
                      src={ag.img}
                      alt={ag.name}
                      className="h-10 w-10 rounded-full border-2 border-sagaGold/75 object-cover shadow-md"
                    />
                    <span className="mt-0.5 text-[10px] font-semibold text-sagaWhite">{ag.name}</span>
                    <span className="text-[9px] text-paleBlue">{ag.role}</span>
                  </Link>
                ))}
              </div>
            </GlassPanel>

            {/* 2. Recent Activities & Submissions */}
            <GlassPanel
              title="Recent Activities"
              rightSlot={
                <Link href="/audit" className="text-xs text-sagaGold hover:underline">
                  View All →
                </Link>
              }
            >
              <div className="space-y-2.5 text-xs">
                {(data?.recent_submissions || []).slice(0, 3).map((s: any) => (
                  <Link
                    key={s.id}
                    href="/underwriting"
                    className="flex items-center justify-between gap-2 rounded-xl border border-paleBlue/15 bg-midnight/55 p-2.5 hover:border-sagaGold/50"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-semibold text-sagaWhite">
                        {s.submission_number} · {s.insured_name}
                      </div>
                      <div className="text-[10px] text-paleBlue">
                        Completeness: {s.completeness_score ?? 0}%
                      </div>
                    </div>
                    <StatusChip
                      label={s.underwriting_decision === "pending_human_review" ? "Pending Review" : s.underwriting_decision}
                      tone={s.underwriting_decision === "human_bind" ? "success" : "review"}
                    />
                  </Link>
                ))}
                {(data?.notifications || []).slice(0, 2).map((n: any) => (
                  <Link
                    key={n.id}
                    href={n.link_route || "/exceptions"}
                    className="flex items-start gap-2 rounded-xl border border-amber-400/30 bg-amber-500/10 p-2.5"
                  >
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
                    <div className="min-w-0">
                      <div className="truncate font-semibold text-sagaWhite">{n.title}</div>
                      <p className="line-clamp-1 text-[11px] text-iceBlue/80">{n.message}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </GlassPanel>

            {/* 3. Quick Actions 6-Tile Launchpad with Alpha-Cutout 3D Icons */}
            <GlassPanel title="Quick Actions" subtitle="Jump straight into operations">
              <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
                <Link href="/upload" className="flex flex-col items-center justify-center rounded-xl border border-paleBlue/20 bg-midnight/55 p-2.5 hover:border-sagaGold">
                  <img src="/assets/icons/icon_upload.png" alt="Upload" className="mb-1 h-7 w-7 rounded-lg object-contain" />
                  <span className="text-sagaWhite">Upload Docs</span>
                </Link>
                <Link href="/workflows" className="flex flex-col items-center justify-center rounded-xl border border-paleBlue/20 bg-midnight/55 p-2.5 hover:border-sagaGold">
                  <img src="/assets/icons/icon_workflow.png" alt="Workflows" className="mb-1 h-7 w-7 rounded-lg object-contain" />
                  <span className="text-sagaWhite">Track Bridge</span>
                </Link>
                <Link href="/knowledge" className="flex flex-col items-center justify-center rounded-xl border border-paleBlue/20 bg-midnight/55 p-2.5 hover:border-sagaGold">
                  <img src="/assets/icons/icon_ai_agent.png" alt="RAG Knowledge" className="mb-1 h-7 w-7 rounded-lg object-contain" />
                  <span className="text-sagaWhite">Ask RAG</span>
                </Link>
                <Link href="/analytics" className="flex flex-col items-center justify-center rounded-xl border border-paleBlue/20 bg-midnight/55 p-2.5 hover:border-sagaGold">
                  <img src="/assets/icons/icon_analytics.png" alt="Analytics" className="mb-1 h-7 w-7 rounded-lg object-contain" />
                  <span className="text-sagaWhite">Analytics</span>
                </Link>
                <Link href="/exceptions" className="flex flex-col items-center justify-center rounded-xl border border-paleBlue/20 bg-midnight/55 p-2.5 hover:border-sagaGold">
                  <img src="/assets/icons/icon_exception.png" alt="Exceptions" className="mb-1 h-7 w-7 rounded-lg object-contain" />
                  <span className="text-sagaWhite">Exceptions</span>
                </Link>
                <button
                  type="button"
                  onClick={downloadSummaryCsv}
                  className="flex flex-col items-center justify-center rounded-xl border border-paleBlue/20 bg-midnight/55 p-2.5 hover:border-sagaGold"
                >
                  <img src="/assets/ui/holographic_document.png" alt="Export CSV" className="mb-1 h-7 w-7 rounded-lg object-contain" />
                  <span className="text-sagaWhite">Export CSV</span>
                </button>
              </div>

              <div className="mt-3 space-y-1.5 border-t border-paleBlue/15 pt-2.5 text-xs">
                {(data?.category_distribution || []).slice(0, 3).map((c: any) => (
                  <div key={c.category} className="flex items-center justify-between">
                    <span className="capitalize text-iceBlue">{c.category.replace("_", " ")}</span>
                    <span className="tabular-nums font-semibold text-sagaGold">{c.count}</span>
                  </div>
                ))}
              </div>
            </GlassPanel>

            {/* 4. Ask Hanuman Interactive Assistant Card */}
            <GlassPanel
              title="Ask Hanuman"
              subtitle="Document Intelligence & RAG"
              rightSlot={
                <Link href="/repository" className="inline-flex items-center gap-0.5 text-xs text-paleBlue hover:text-sagaGold">
                  Workspace <ArrowUpRight className="h-3 w-3" />
                </Link>
              }
            >
              <div className="flex flex-col justify-between gap-3">
                <div className="flex items-center gap-3">
                  <img
                    src="/assets/characters/06_hanuman_assistant_avatar.png"
                    alt="Hanuman Document Intelligence Guardian"
                    className="h-16 w-16 shrink-0 rounded-2xl border border-sagaGold/60 object-cover shadow-md"
                  />
                  <div className="rounded-2xl rounded-tl-sm border border-sapphire/40 bg-royalIndigo/40 p-2.5 text-xs text-sagaWhite">
                    &ldquo;How can I assist you with policy extraction or underwriting evidence today?&rdquo;
                  </div>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    router.push("/knowledge");
                  }}
                  className="space-y-2"
                >
                  <input
                    value={quickPrompt}
                    onChange={(e) => setQuickPrompt(e.target.value)}
                    placeholder="Ask about Cold Storage, limits, or rules..."
                    className="w-full rounded-xl border border-paleBlue/25 bg-midnight/75 px-3 py-2 text-xs text-sagaWhite outline-none focus:border-sagaGold"
                  />
                  <button
                    type="submit"
                    className="flex w-full items-center justify-center gap-2 rounded-full border border-sagaGold/60 bg-gradient-to-r from-electricBlue to-royalIndigo py-2 text-xs font-semibold text-white hover:brightness-110"
                  >
                    <Clock className="h-3.5 w-3.5 text-sagaGold" />
                    <span>Open Jambavan &amp; Hanuman RAG →</span>
                  </button>
                </form>
              </div>
            </GlassPanel>
          </div>
        </div>
      )}
    </AppShell>
  );
}
