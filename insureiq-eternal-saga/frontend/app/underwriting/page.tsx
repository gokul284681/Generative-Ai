"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ShieldAlert, Sparkles } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { GlassPanel, StatusChip } from "@/design-system/components";
import { audioController } from "@/animations/AudioController";
import { apiFetch } from "@/services/api";
import { useSagaStore } from "@/stores/useSagaStore";

export default function UnderwritingPage() {
  const { setScenario, triggerCharacterArc } = useSagaStore();
  const [subId, setSubId] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  const { data: subs } = useQuery({
    queryKey: ["uw-subs"],
    queryFn: async () => {
      const res = await apiFetch<{ items: any[] }>("/submissions");
      if (!subId && res.items.length > 0) setSubId(res.items[0].id);
      return res;
    },
  });

  const { data: packet, refetch } = useQuery({
    queryKey: ["uw-packet", subId],
    enabled: Boolean(subId),
    queryFn: () => apiFetch<any>(`/underwriting/submissions/${subId}`),
  });

  const submitDecision = async (decision: "approve" | "refer" | "decline" | "bind") => {
    if (!subId) return;
    setError("");
    setFeedback("");
    setScenario("PROCESSING", "rama", "focused", `Recording human underwriting decision (${decision})...`);
    try {
      const res = await apiFetch<any>(`/underwriting/submissions/${subId}/decision`, {
        method: "POST",
        body: JSON.stringify({ decision, notes, actor_type: "human" }),
      });
      setFeedback(`Human decision recorded: ${res.underwriting_decision} (status=${res.status}).`);
      setScenario("SUCCESS", "sita", "celebrating", "Authorized human underwriting decision audited.");
      triggerCharacterArc({
        characterId: "sita",
        actionLabel: `Human Underwriting Decision Recorded (${res.underwriting_decision})`,
        xpGained: 80,
        questId: "dharma_underwriting",
      });
      audioController.playTone("success");
      refetch();
    } catch (err: any) {
      setError(err?.message || "Decision blocked by governance guardrails.");
      setScenario("WARNING", "rama", "concerned", err?.message || "Decision blocked.");
      audioController.playTone("warning");
    }
  };

  return (
    <AppShell
      title="Royal Council of Decisions (Underwriting Assistance)"
      description="Evidence-grounded AI observations alongside strictly human-controlled approval, referral, declination, and binding."
      actions={
        <select
          aria-label="Select underwriting submission"
          value={subId}
          onChange={(e) => {
            setSubId(e.target.value);
            setError("");
            setFeedback("");
          }}
          className="rounded-lg border border-paleBlue/25 bg-sapphireDeep px-3 py-1.5 text-xs text-sagaWhite"
        >
          {(subs?.items || []).map((s) => (
            <option key={s.id} value={s.id}>
              {s.submission_number} — {s.insured_name}
            </option>
          ))}
        </select>
      }
    >
      {packet && (
        <div className="grid gap-4 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <GlassPanel
              title={`${packet.submission.submission_number} · ${packet.submission.insured_name}`}
              subtitle={`${packet.submission.line_of_business} · ${packet.submission.effective_date} to ${packet.submission.expiration_date}`}
              rightSlot={<StatusChip label={packet.submission.underwriting_decision} tone={packet.submission.underwriting_decision === "human_bind" ? "success" : "review"} />}
            >
              <div className="grid gap-3 text-xs sm:grid-cols-3">
                <div className="rounded-xl border border-paleBlue/20 bg-midnight/60 p-3">
                  <div className="text-paleBlue">Total Insured Value</div>
                  <div className="mt-1 font-mono text-base font-semibold text-sagaGold">
                    ${Number(packet.submission.total_insured_value || 0).toLocaleString()}
                  </div>
                </div>
                <div className="rounded-xl border border-paleBlue/20 bg-midnight/60 p-3">
                  <div className="text-paleBlue">Completeness</div>
                  <div className="mt-1 font-mono text-base font-semibold text-sagaWhite">
                    {packet.submission.completeness_score ?? 0}%
                  </div>
                </div>
                <div className="rounded-xl border border-paleBlue/20 bg-midnight/60 p-3">
                  <div className="text-paleBlue">Documents</div>
                  <div className="mt-1 font-mono text-base font-semibold text-sagaWhite">{packet.document_count}</div>
                </div>
              </div>

              <div className="mt-4 rounded-xl border border-sagaGold/35 bg-royalIndigo/35 p-4 text-xs">
                <div className="mb-2 flex items-center gap-1.5 font-semibold text-sagaGold">
                  <Sparkles className="h-4 w-4" /> AI Advisory Observations (Non-Binding)
                </div>
                <ul className="list-disc space-y-1 pl-4 text-iceBlue">
                  {packet.ai_observations.map((obs: string, idx: number) => (
                    <li key={idx}>{obs}</li>
                  ))}
                </ul>
                <p className="mt-2 text-[11px] text-paleBlue/80">{packet.ai_governance_notice}</p>
              </div>
            </GlassPanel>

            <GlassPanel title="Extracted Coverage & Risk Summary">
              <div className="grid gap-2 sm:grid-cols-2">
                {packet.extracted_summary.map((item: any, idx: number) => (
                  <div key={idx} className="rounded-lg border border-paleBlue/15 bg-midnight/55 p-2.5 text-xs">
                    <div className="text-paleBlue">{item.field} (Pg {item.page})</div>
                    <div className="mt-0.5 font-mono text-sagaWhite">{item.value}</div>
                  </div>
                ))}
              </div>
            </GlassPanel>
          </div>

          <GlassPanel className="lg:col-span-5" title="Authorized Human Decision Console">
            {!packet.can_bind && (
              <div className="mb-4 rounded-xl border border-rose-500/45 bg-rose-500/15 p-3 text-xs text-rose-200">
                <div className="flex items-center gap-1.5 font-semibold">
                  <ShieldAlert className="h-4 w-4" /> Binding Blocked by Lanka Exceptions
                </div>
                {packet.blocking_exceptions.map((e: any) => (
                  <div key={e.id} className="mt-1">
                    • [{e.severity}] {e.title}
                  </div>
                ))}
                <Link href="/exceptions" className="mt-2 inline-block text-sagaGold underline">
                  Resolve Exceptions in Lanka →
                </Link>
              </div>
            )}

            <label className="mb-1 block text-xs text-iceBlue">Underwriter Rationale &amp; Conditions</label>
            <textarea
              rows={4}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Document underwriting reasoning, subjectivities, or loss-control requirements..."
              className="w-full rounded-xl border border-paleBlue/25 bg-midnight/75 p-3 text-xs text-sagaWhite"
            />

            {error && <p className="mt-3 text-xs text-rose-300">{error}</p>}
            {feedback && <p className="mt-3 text-xs text-emerald-300">{feedback}</p>}

            <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
              <button type="button" onClick={() => submitDecision("approve")} className="rounded-xl bg-electricBlue py-2.5 font-semibold text-white hover:bg-sapphire">
                Human Approve
              </button>
              <button type="button" onClick={() => submitDecision("bind")} className="rounded-xl bg-emerald-600 py-2.5 font-semibold text-white hover:bg-emerald-500">
                Bind Coverage
              </button>
              <button type="button" onClick={() => submitDecision("refer")} className="rounded-xl border border-amber-400/50 bg-amber-500/15 py-2.5 font-semibold text-amber-200">
                Refer for Info
              </button>
              <button type="button" onClick={() => submitDecision("decline")} className="rounded-xl border border-rose-500/50 bg-rose-500/15 py-2.5 font-semibold text-rose-200">
                Decline Risk
              </button>
            </div>
          </GlassPanel>
        </div>
      )}
    </AppShell>
  );
}
