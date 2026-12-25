"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, Send } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { GlassPanel, StatusChip } from "@/design-system/components";
import { audioController } from "@/animations/AudioController";
import { apiFetch } from "@/services/api";
import { useSagaStore } from "@/stores/useSagaStore";

interface ChatTurn {
  question: string;
  answer: string;
  evidence_found: boolean;
  citations: any[];
  diagnostics: any;
}

export default function KnowledgeAssistantPage() {
  const { setScenario, triggerCharacterArc } = useSagaStore();
  const [query, setQuery] = useState("What sprinkler and deductible requirements apply to Cold Storage warehouses?");
  const [docFilter, setDocFilter] = useState("");
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState<ChatTurn[]>([]);

  const { data: sources } = useQuery({
    queryKey: ["rag-sources"],
    queryFn: () => apiFetch<{ items: any[] }>("/knowledge/sources"),
  });

  const ask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    setScenario("PROCESSING", "jambavan", "focused", "Jambavan searching authorized library scrolls...");
    try {
      const res = await apiFetch<any>("/knowledge/ask", {
        method: "POST",
        body: JSON.stringify({ query, document_id: docFilter || null, top_k: 5 }),
      });
      setHistory((prev) => [{ question: query, ...res }, ...prev]);
      setScenario(
        res.evidence_found ? "SUCCESS" : "WARNING",
        "jambavan",
        res.evidence_found ? "explaining" : "concerned",
        res.evidence_found ? "Verified citations retrieved." : "No verified evidence found for query."
      );
      if (res.evidence_found) {
        triggerCharacterArc({
          characterId: "jambavan",
          actionLabel: `Infinite Library RAG Cited ${res.citations?.length || 0} Sources`,
          xpGained: 45,
          questId: "jambavan_rag",
        });
      }
      audioController.playTone(res.evidence_found ? "bell" : "warning");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppShell
      title="Jambavan's Infinite Library (Knowledge & RAG)"
      description="Permission-aware, evidence-grounded retrieval with verifiable page citations and transparent absence reporting."
    >
      <div className="grid gap-4 lg:grid-cols-12">
        <GlassPanel className="lg:col-span-4" title="Authorized Knowledge Sources">
          <div className="space-y-2 text-xs">
            <button
              type="button"
              onClick={() => setDocFilter("")}
              className={`w-full rounded-xl border p-2.5 text-left ${
                docFilter === "" ? "border-sagaGold bg-electricBlue/35 text-sagaWhite" : "border-paleBlue/20 bg-midnight/60 text-iceBlue"
              }`}
            >
              All Authorized Sources ({sources?.items?.length || 0})
            </button>
            {(sources?.items || []).map((s) => (
              <div
                key={s.id}
                onClick={() => s.document_id && setDocFilter(s.document_id)}
                className={`cursor-pointer rounded-xl border p-2.5 ${
                  s.document_id && docFilter === s.document_id
                    ? "border-sagaGold bg-electricBlue/35 text-sagaWhite"
                    : "border-paleBlue/15 bg-midnight/50 text-iceBlue"
                }`}
              >
                <div className="flex items-center gap-1.5 font-medium">
                  <BookOpen className="h-3.5 w-3.5 text-sagaGold" />
                  <span className="truncate">{s.title}</span>
                </div>
                <div className="mt-1 text-[10px] uppercase text-paleBlue">{s.source_type}</div>
              </div>
            ))}
          </div>
        </GlassPanel>

        <GlassPanel className="lg:col-span-8" title="Evidence-Grounded Consultation">
          <form onSubmit={ask} className="flex flex-wrap gap-2">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ask about policy coverages, limits, loss runs, or underwriting guidelines..."
              className="flex-1 rounded-xl border border-paleBlue/30 bg-midnight/80 px-3.5 py-2.5 text-xs text-sagaWhite outline-none focus:border-sagaGold"
            />
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-xl bg-electricBlue px-4 py-2.5 text-xs font-semibold text-sagaWhite hover:bg-sapphire"
            >
              <Send className="h-3.5 w-3.5" /> {loading ? "Retrieving..." : "Ask Jambavan"}
            </button>
          </form>

          <div className="mt-4 space-y-4">
            {history.map((turn, idx) => (
              <div key={idx} className="rounded-2xl border border-paleBlue/25 bg-midnight/65 p-4 text-xs">
                <div className="flex items-center justify-between gap-2 border-b border-paleBlue/15 pb-2">
                  <span className="font-semibold text-sagaGold">Q: {turn.question}</span>
                  <StatusChip label={turn.evidence_found ? "EVIDENCE VERIFIED" : "NO EVIDENCE FOUND"} tone={turn.evidence_found ? "success" : "warning"} />
                </div>
                <p className="mt-3 whitespace-pre-wrap leading-relaxed text-sagaWhite">{turn.answer}</p>

                {turn.citations.length > 0 && (
                  <div className="mt-3 space-y-2 border-t border-paleBlue/15 pt-3">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-paleBlue">Source Citations</div>
                    {turn.citations.map((c) => (
                      <div key={c.chunk_id} className="rounded-lg border border-paleBlue/15 bg-sapphireDeep/75 p-2.5">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-semibold text-sagaGold">
                            {c.source_title} · Page {c.page_number}
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-paleBlue">Score {c.score}</span>
                            {c.document_id && (
                              <Link href={`/workspace/${c.document_id}`} className="text-iceBlue underline">
                                Open Doc
                              </Link>
                            )}
                          </div>
                        </div>
                        <p className="mt-1 font-mono text-[11px] text-iceBlue/85">{c.snippet}</p>
                      </div>
                    ))}
                  </div>
                )}

                <div className="mt-2 text-[10px] text-paleBlue/75">
                  Diagnostics: scanned {turn.diagnostics?.chunks_scanned} chunks across {turn.diagnostics?.authorized_sources} authorized sources ({turn.diagnostics?.provider}).
                </div>
              </div>
            ))}
          </div>
        </GlassPanel>
      </div>
    </AppShell>
  );
}
