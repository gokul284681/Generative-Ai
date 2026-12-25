"use client";

import React, { useState } from "react";
import Link from "next/link";
import { MessageSquare, Send, X } from "lucide-react";
import { apiFetch } from "@/services/api";
import { useSagaStore } from "@/stores/useSagaStore";

export function AskHanumanDrawer() {
  const { token, experienceMode } = useSagaStore();
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Array<{ q: string; a: string; citations: any[] }>>([]);

  if (!token || experienceMode === "professional") return null;

  const sendQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim() || loading) return;
    const qText = question.trim();
    setQuestion("");
    setLoading(true);
    try {
      const res = await apiFetch<any>("/knowledge/ask", {
        method: "POST",
        body: JSON.stringify({ query: qText, top_k: 3 }),
      });
      setMessages((prev) => [...prev, { q: qText, a: res.answer, citations: res.citations || [] }]);
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        { q: qText, a: err?.message || "Unable to reach knowledge archive.", citations: [] },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-4 right-4 z-40">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="insureiq-glass flex items-center gap-2.5 rounded-full border border-sagaGold/70 px-4 py-2 shadow-[0_0_24px_rgba(0,212,255,0.3)]"
        >
          <img
            src="/assets/characters/06_hanuman_assistant_avatar.png"
            alt="Hanuman Assistant"
            className="h-8 w-8 rounded-full border border-sagaGold object-cover"
          />
          <span className="text-xs font-semibold text-sagaWhite">Ask Hanuman</span>
          <MessageSquare className="h-3.5 w-3.5 text-sagaGold" />
        </button>
      ) : (
        <div className="insureiq-glass flex w-80 flex-col overflow-hidden rounded-2xl border border-cyan-400/45 shadow-2xl sm:w-96">
          <div className="flex items-center justify-between border-b border-paleBlue/20 bg-royalIndigo/70 px-3.5 py-2.5">
            <div className="flex items-center gap-2.5">
              <img
                src="/assets/characters/06_hanuman_assistant_avatar.png"
                alt="Hanuman Assistant"
                className="h-9 w-9 rounded-full border border-sagaGold object-cover"
              />
              <div>
                <div className="text-xs font-semibold text-sagaWhite">Ask Hanuman &amp; Jambavan</div>
                <div className="text-[10px] text-cyan-300">Evidence-Grounded RAG Assistant</div>
              </div>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close Ask Hanuman drawer" className="text-iceBlue hover:text-white">
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="max-h-72 space-y-2.5 overflow-y-auto p-3 text-xs">
            {messages.length === 0 && (
              <div className="rounded-xl border border-paleBlue/20 bg-midnight/70 p-2.5 text-iceBlue">
                Ask about any commercial insurance policy, loss run, or underwriting guideline. Responses cite verified archive pages.
              </div>
            )}
            {messages.map((m, i) => (
              <div key={i} className="space-y-1.5">
                <div className="rounded-lg bg-electricBlue/35 p-2 font-medium text-sagaWhite">Q: {m.q}</div>
                <div className="rounded-lg border border-paleBlue/15 bg-midnight/75 p-2 text-iceBlue">
                  <p className="whitespace-pre-wrap">{m.a.replace(/\*\*/g, "")}</p>
                  {m.citations.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {m.citations.map((c) => (
                        <span key={c.chunk_id} className="rounded bg-royalIndigo/70 px-1.5 py-0.5 text-[10px] text-sagaGold">
                          {c.source_title} p.{c.page_number}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={sendQuestion} className="flex items-center gap-1.5 border-t border-paleBlue/20 bg-midnight/85 p-2.5">
            <input
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask about Cold Storage, limits..."
              className="flex-1 rounded-lg border border-paleBlue/25 bg-sapphireDeep px-2.5 py-1.5 text-xs text-sagaWhite outline-none"
            />
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-electricBlue p-2 text-white hover:bg-sapphire disabled:opacity-50"
              aria-label="Send question"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
            <Link href="/knowledge" className="px-1.5 text-[10px] text-sagaGold hover:underline">
              Full
            </Link>
          </form>
        </div>
      )}
    </div>
  );
}
