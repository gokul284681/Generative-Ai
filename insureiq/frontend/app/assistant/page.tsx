"use client";

import React, { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { BookOpen, Search, Send, ShieldCheck } from "lucide-react";
import { apiFetch } from "@/services/api";
import { useAppStore } from "@/stores/useAppStore";
import { ModuleHeader } from "@/components/layout/ModuleHeader";
import { CharacterAvatarRenderer } from "@/character-engine/CharacterAvatarRenderer";

interface Citation {
  chunk_id: string;
  source_title: string;
  page_number: number;
  category: string;
  relevance_score: number;
  excerpt: string;
}

interface RagResponse {
  answer: string;
  confidence: number;
  uncertainty_note: string;
  provider: string;
  citations: Citation[];
  advisory_only: boolean;
}

interface ChatMsg {
  role: "user" | "assistant";
  content: string;
  meta?: RagResponse;
}

const SAMPLE_PROMPTS = [
  "Explain the TIV variance for Apex Cold-Chain Logistics.",
  "What does InsureIQ Governance Rule 4.2 require for >5% TIV discrepancies?",
  "Summarize Pacific Precision Robotics 5-year loss run history.",
  "What is mandatory before quoting a sawmill or lumber risk?",
];

export default function AssistantPage() {
  const { triggerReaction } = useAppStore();
  const [query, setQuery] = useState("");
  const [submissionScope, setSubmissionScope] = useState<string>("");
  const [evidenceSearch, setEvidenceSearch] = useState("");
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      role: "assistant",
      content:
        "Greetings! I am Genie, your evidence-grounded InsureIQ AI Assistant. Every answer I provide retrieves indexed submission evidence or underwriting guidelines first—never fabricated.",
    },
  ]);

  const { data: evidenceResults } = useQuery({
    queryKey: ["rag-evidence", evidenceSearch],
    queryFn: () =>
      apiFetch<{ results: Citation[] }>(
        `/rag/evidence?q=${encodeURIComponent(evidenceSearch)}`
      ),
    enabled: evidenceSearch.trim().length > 2,
  });

  const askMut = useMutation({
    mutationFn: (qText: string) =>
      apiFetch<RagResponse>("/rag/query", {
        method: "POST",
        body: JSON.stringify({
          query: qText,
          submission_id: submissionScope || null,
        }),
      }),
    onMutate: () => {
      triggerReaction({
        event: "ai_question_submitted",
        character: "Genie",
        franchise: "Aladdin",
        state: "thinking",
        message: "Genie & Carpet are retrieving grounded submission evidence...",
      });
    },
    onSuccess: (res) => {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: res.answer, meta: res },
      ]);
      triggerReaction({
        event: "evidence_retrieved",
        character: "Carpet",
        franchise: "Aladdin",
        state: res.citations.length > 0 ? "discovering" : "warning",
        message: `Retrieved ${res.citations.length} source passage(s) with ${Math.round(
          res.confidence * 100
        )}% confidence.`,
      });
    },
  });

  function sendQuery(text: string) {
    if (!text.trim()) return;
    setMessages((prev) => [...prev, { role: "user", content: text }]);
    setQuery("");
    askMut.mutate(text);
  }

  return (
    <div className="space-y-6">
      <ModuleHeader
        title="InsureIQ AI Assistant & Evidence RAG"
        subtitle="Genie leads conversational intelligence, Carpet retrieves source passages, Aladdin explains uncertainty, and Jasmine governs knowledge."
        franchise="Aladdin"
        characterName="Genie"
        state={askMut.isPending ? "thinking" : "idle"}
        rightSlot={
          <select
            value={submissionScope}
            onChange={(e) => setSubmissionScope(e.target.value)}
            className="rounded-xl border border-slate-300 bg-transparent px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
          >
            <option value="">All Portfolio & Guidelines</option>
            <option value="sub_001">Scope: Apex Cold-Chain (sub_001)</option>
            <option value="sub_002">Scope: Pacific Robotics (sub_002)</option>
          </select>
        }
      />

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Conversational Assistant */}
        <div className="flex flex-col rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800/80 dark:bg-slate-900/70 lg:col-span-8">
          <div className="mb-3 flex flex-wrap gap-1.5">
            {SAMPLE_PROMPTS.map((p) => (
              <button
                key={p}
                onClick={() => sendQuery(p)}
                className="rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-1 text-[11px] font-medium text-cyan-400 hover:bg-cyan-500/20"
              >
                {p}
              </button>
            ))}
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto py-3" style={{ maxHeight: 460 }}>
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`rounded-2xl p-4 text-xs ${
                  m.role === "user"
                    ? "ml-auto max-w-xl bg-indigo-600 text-white"
                    : "border border-slate-200/70 bg-slate-50 dark:border-slate-800 dark:bg-slate-950/70"
                }`}
              >
                <div className="whitespace-pre-wrap leading-relaxed">{m.content}</div>
                {m.meta && (
                  <div className="mt-3 space-y-2 border-t border-slate-800 pt-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span className="inline-flex items-center gap-1 font-semibold text-cyan-400">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        Confidence: {Math.round(m.meta.confidence * 100)}% • {m.meta.provider}
                      </span>
                      <span className="text-slate-400">{m.meta.uncertainty_note}</span>
                    </div>
                    {m.meta.citations.length > 0 && (
                      <div className="grid gap-2 md:grid-cols-2">
                        {m.meta.citations.map((c) => (
                          <div
                            key={c.chunk_id}
                            className="rounded-xl border border-cyan-500/30 bg-slate-900/90 p-2.5 text-[11px]"
                          >
                            <div className="font-semibold text-cyan-300">
                              <BookOpen className="mr-1 inline h-3 w-3" />
                              {c.source_title} (p.{c.page_number})
                            </div>
                            <div className="mt-1 line-clamp-3 text-slate-300">{c.excerpt}</div>
                            <div className="mt-1 font-mono text-[10px] text-slate-400">
                              Relevance: {Math.round(c.relevance_score * 100)}%
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendQuery(query);
            }}
            className="mt-3 flex gap-2 border-t border-slate-200 pt-3 dark:border-slate-800"
          >
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ask Genie about submission evidence, loss runs, or underwriting guidelines..."
              className="flex-1 rounded-xl border border-slate-300 bg-transparent px-3.5 py-2.5 text-xs dark:border-slate-700"
            />
            <button
              type="submit"
              disabled={askMut.isPending || !query.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-cyan-500 disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" /> Ask Genie
            </button>
          </form>
        </div>

        {/* Carpet Evidence Retrieval + Jasmine Governance */}
        <div className="space-y-4 lg:col-span-4">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800/80 dark:bg-slate-900/70">
            <div className="flex items-center gap-3">
              <CharacterAvatarRenderer characterName="Carpet" franchise="Aladdin" state="searching" size="sm" />
              <div>
                <div className="text-xs font-bold">Carpet — Evidence Retrieval</div>
                <div className="text-[11px] text-slate-400">Direct semantic/lexical passage lookup</div>
              </div>
            </div>
            <div className="relative mt-3">
              <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                value={evidenceSearch}
                onChange={(e) => setEvidenceSearch(e.target.value)}
                placeholder="Search indexed evidence (e.g., sprinkler, TIV)..."
                className="w-full rounded-xl border border-slate-700 bg-slate-950 py-1.5 pl-8 pr-3 text-xs text-white"
              />
            </div>
            <div className="mt-3 space-y-2">
              {(evidenceResults?.results || []).map((c) => (
                <div key={c.chunk_id} className="rounded-xl border border-slate-800 p-2.5 text-[11px]">
                  <div className="font-semibold text-cyan-400">{c.source_title}</div>
                  <p className="mt-1 text-slate-300">{c.excerpt}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800/80 dark:bg-slate-900/70">
            <div className="flex items-center gap-3">
              <CharacterAvatarRenderer characterName="Princess Jasmine" franchise="Aladdin" state="idle" size="sm" />
              <div className="text-xs">
                <div className="font-bold">Princess Jasmine — Knowledge Governance</div>
                <div className="text-slate-400">Citation-mandatory policy active.</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
