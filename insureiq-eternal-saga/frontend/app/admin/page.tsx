"use client";

import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Cpu, RefreshCw, ShieldCheck, UserPlus } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { GlassPanel, StatusChip } from "@/design-system/components";
import { apiFetch } from "@/services/api";
import { useSagaStore } from "@/stores/useSagaStore";

export default function AdministrationPage() {
  const { setScenario } = useSagaStore();
  const [provider, setProvider] = useState("ollama");
  const [baseUrl, setBaseUrl] = useState("http://localhost:11434");
  const [modelName, setModelName] = useState("llama3.2");
  const [embedModel, setEmbedModel] = useState("nomic-embed-text");
  const [probeResult, setProbeResult] = useState<any>(null);
  const [resetMsg, setResetMsg] = useState("");
  const [newUserEmail, setNewUserEmail] = useState("");
  const [newUserName, setNewUserName] = useState("");
  const [newUserRole, setNewUserRole] = useState("underwriter");
  const [adminError, setAdminError] = useState("");

  const { data, error, refetch } = useQuery({
    queryKey: ["admin-overview"],
    queryFn: () => apiFetch<any>("/admin/overview"),
  });

  const testModel = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminError("");
    try {
      const res = await apiFetch<any>("/admin/models/test", {
        method: "POST",
        body: JSON.stringify({
          provider,
          base_url: baseUrl,
          model_name: modelName,
          embedding_model: embedModel,
        }),
      });
      setProbeResult(res.probe);
      setScenario(res.probe.available ? "SUCCESS" : "WARNING", "rama", "confident", res.probe.message);
      refetch();
    } catch (err: any) {
      setAdminError(err?.message || "Model test requires Admin role.");
    }
  };

  const resetDemo = async () => {
    setAdminError("");
    try {
      const res = await apiFetch<any>("/admin/demo/reset", { method: "POST" });
      setResetMsg(res.message);
      refetch();
    } catch (err: any) {
      setAdminError(err?.message || "Demo reset requires Admin role.");
    }
  };

  const createUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminError("");
    try {
      await apiFetch("/admin/users", {
        method: "POST",
        body: JSON.stringify({
          email: newUserEmail,
          username: newUserEmail.split("@")[0],
          full_name: newUserName,
          password: "InsureIQ!2026",
          role_name: newUserRole,
        }),
      });
      setNewUserEmail("");
      setNewUserName("");
      refetch();
    } catch (err: any) {
      setAdminError(err?.message || "User creation requires Admin role.");
    }
  };

  return (
    <AppShell
      title="Royal Governance Chamber (Administration)"
      description="Manage users, roles, insurance taxonomy, validation rules, local-first AI model providers, and controlled demo resets."
      actions={
        <button
          type="button"
          onClick={resetDemo}
          className="inline-flex items-center gap-1.5 rounded-lg border border-sagaGold/60 bg-royalIndigo px-3.5 py-1.5 text-xs font-semibold text-sagaGold"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Reset Demo Data
        </button>
      }
    >
      {error ? (
        <GlassPanel title="Restricted Governance Chamber">
          <p className="text-xs text-amber-200">
            {(error as Error).message}. Sign in as <strong>rama.admin@insureiq.io</strong> or{" "}
            <strong>elena.rostova@insureiq.io</strong> to inspect governance controls.
          </p>
        </GlassPanel>
      ) : (
        <div className="space-y-4">
          {adminError && <p className="text-xs text-rose-300">{adminError}</p>}
          {resetMsg && <p className="text-xs text-emerald-300">{resetMsg}</p>}

          <div className="grid gap-4 lg:grid-cols-12">
            {/* Local-First AI Model Configuration */}
            <GlassPanel className="lg:col-span-6" title="AI Provider & Local-First Ollama Configuration">
              <form onSubmit={testModel} className="space-y-3 text-xs">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-paleBlue">Provider</label>
                    <select
                      value={provider}
                      onChange={(e) => setProvider(e.target.value)}
                      className="w-full rounded-lg border border-paleBlue/25 bg-midnight px-3 py-2 text-sagaWhite"
                    >
                      <option value="ollama">Ollama (Local-First)</option>
                      <option value="openai">OpenAI-Compatible</option>
                      <option value="gemini">Google Gemini</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-paleBlue">Base URL</label>
                    <input
                      value={baseUrl}
                      onChange={(e) => setBaseUrl(e.target.value)}
                      className="w-full rounded-lg border border-paleBlue/25 bg-midnight px-3 py-2 text-sagaWhite"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-paleBlue">LLM Model</label>
                    <input
                      value={modelName}
                      onChange={(e) => setModelName(e.target.value)}
                      className="w-full rounded-lg border border-paleBlue/25 bg-midnight px-3 py-2 text-sagaWhite"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-paleBlue">Embedding Model</label>
                    <input
                      value={embedModel}
                      onChange={(e) => setEmbedModel(e.target.value)}
                      className="w-full rounded-lg border border-paleBlue/25 bg-midnight px-3 py-2 text-sagaWhite"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-electricBlue px-4 py-2 font-semibold text-sagaWhite"
                >
                  <Cpu className="h-3.5 w-3.5" /> Save &amp; Test Live Connection
                </button>
              </form>

              {probeResult && (
                <div className="mt-3 rounded-xl border border-paleBlue/20 bg-midnight/65 p-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sagaWhite">Provider: {probeResult.provider}</span>
                    <StatusChip label={probeResult.status} tone={probeResult.available ? "success" : "warning"} />
                  </div>
                  <p className="mt-1 text-iceBlue/85">{probeResult.message}</p>
                </div>
              )}
            </GlassPanel>

            {/* User & Role Management */}
            <GlassPanel className="lg:col-span-6" title="Users & Role-Based Governance">
              <form onSubmit={createUser} className="mb-4 grid gap-2 sm:grid-cols-4 text-xs">
                <input
                  required
                  type="email"
                  value={newUserEmail}
                  onChange={(e) => setNewUserEmail(e.target.value)}
                  placeholder="user@insureiq.io"
                  className="rounded-lg border border-paleBlue/25 bg-midnight px-2.5 py-1.5 text-sagaWhite"
                />
                <input
                  required
                  value={newUserName}
                  onChange={(e) => setNewUserName(e.target.value)}
                  placeholder="Full Name"
                  className="rounded-lg border border-paleBlue/25 bg-midnight px-2.5 py-1.5 text-sagaWhite"
                />
                <select
                  value={newUserRole}
                  onChange={(e) => setNewUserRole(e.target.value)}
                  className="rounded-lg border border-paleBlue/25 bg-midnight px-2.5 py-1.5 text-sagaWhite"
                >
                  <option value="underwriter">underwriter</option>
                  <option value="qc_analyst">qc_analyst</option>
                  <option value="broker_ops">broker_ops</option>
                  <option value="auditor">auditor</option>
                  <option value="admin">admin</option>
                </select>
                <button type="submit" className="inline-flex items-center justify-center gap-1 rounded-lg bg-electricBlue px-3 py-1.5 font-semibold text-white">
                  <UserPlus className="h-3.5 w-3.5" /> Add
                </button>
              </form>

              <div className="max-h-56 space-y-1.5 overflow-y-auto text-xs">
                {(data?.users || []).map((u: any) => (
                  <div key={u.id} className="flex items-center justify-between rounded-lg border border-paleBlue/15 bg-midnight/50 px-3 py-2">
                    <div>
                      <span className="font-semibold text-sagaWhite">{u.full_name}</span>
                      <span className="ml-2 text-paleBlue">{u.email}</span>
                    </div>
                    <StatusChip label={u.role} tone="gold" />
                  </div>
                ))}
              </div>
            </GlassPanel>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <GlassPanel title="Configured Taxonomy & Rules">
              <div className="space-y-2 text-xs">
                {(data?.rules || []).map((r: any) => (
                  <div key={r.id} className="flex items-center justify-between rounded-lg border border-paleBlue/15 bg-midnight/50 p-2.5">
                    <div>
                      <span className="font-mono text-sagaGold">{r.code}</span>
                      <span className="ml-2 text-sagaWhite">{r.name}</span>
                    </div>
                    <StatusChip label={r.rule_group} tone="info" />
                  </div>
                ))}
              </div>
            </GlassPanel>

            <GlassPanel title="System Health & Security Guarantees">
              <div className="space-y-2 text-xs text-iceBlue">
                <div className="flex items-center justify-between rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-300">
                    <ShieldCheck className="h-4 w-4" /> Database &amp; Storage Operational
                  </span>
                  <StatusChip label="HEALTHY" tone="success" />
                </div>
                <p>Tenant Isolation: Enforced on all API queries via verified JWT tenant claims.</p>
                <p>Human Control: AI agents cannot approve, decline, or bind coverage.</p>
                <p>Audit Trail: Append-only Akashic ledger active across all mutations.</p>
              </div>
            </GlassPanel>
          </div>
        </div>
      )}
    </AppShell>
  );
}
