"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, Lock, Mail, ArrowRight } from "lucide-react";
import { apiFetch } from "@/services/api";
import { useAppStore, UserSession } from "@/stores/useAppStore";
import { CharacterAvatarRenderer } from "@/character-engine/CharacterAvatarRenderer";

const DEMO_ACCOUNTS = [
  { label: "Underwriter (Alex Morgan)", email: "alex.morgan@insureiq.io" },
  { label: "QC Analyst (Priya Nair)", email: "priya.nair@insureiq.io" },
  { label: "Broker Ops (Marcus Chen)", email: "marcus.chen@insureiq.io" },
  { label: "Auditor (Elena Rostova)", email: "elena.rostova@insureiq.io" },
  { label: "Admin (Jordan Vance)", email: "admin@insureiq.io" },
];

export default function LoginPage() {
  const router = useRouter();
  const { setAuth, triggerReaction } = useAppStore();
  const [email, setEmail] = useState("alex.morgan@insureiq.io");
  const [password, setPassword] = useState("InsureIQ!2026");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await apiFetch<{ access_token: string; user: UserSession }>(
        "/auth/login",
        {
          method: "POST",
          body: JSON.stringify({ email, password }),
        }
      );
      setAuth(res.user, res.access_token);
      triggerReaction({
        event: "user_logged_in",
        character: "Mickey Mouse",
        franchise: "Mickey Mouse and Friends",
        state: "welcome",
        message: `Welcome, ${res.user.full_name}! Mickey & Minnie have prepared your InsureIQ dashboard.`,
      });
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-950 via-indigo-950/60 to-slate-950 p-6 text-slate-100">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-3xl border border-slate-800 bg-slate-900/90 shadow-2xl backdrop-blur md:grid-cols-2">
        {/* Left Brand & Mickey Welcome Stage */}
        <div className="flex flex-col justify-between bg-gradient-to-br from-indigo-600/20 via-slate-900 to-cyan-600/10 p-8">
          <div>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 font-black text-white">
                IQ
              </div>
              <div>
                <h1 className="text-lg font-bold tracking-tight">INSUREIQ</h1>
                <p className="text-xs text-slate-400">
                  Unified Commercial Insurance & AI Platform
                </p>
              </div>
            </div>

            <div className="mt-8 flex items-center gap-4 rounded-2xl border border-blue-500/30 bg-slate-950/70 p-4">
              <CharacterAvatarRenderer
                characterName="Mickey Mouse"
                franchise="Mickey Mouse and Friends"
                state="welcome"
                size="lg"
              />
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-blue-400">
                  Mickey Mouse & Friends • Core Host
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">
                  Welcome to InsureIQ. Sign in once to access submissions, document
                  OCR, QC investigation, underwriting intelligence, AI agents, and analytics.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-8 space-y-2 text-xs text-slate-400">
            <div className="flex items-center gap-2 text-emerald-400">
              <ShieldCheck className="h-4 w-4" />
              <span>Role-Based Governance • AI Never Auto-Binds Coverage</span>
            </div>
            <p>
              9 integrated character universes • 331 catalogued character records •
              Interactive placeholders ready for licensed assets.
            </p>
          </div>
        </div>

        {/* Right Sign-in Form */}
        <div className="p-8">
          <h2 className="text-xl font-bold">Enterprise Sign In</h2>
          <p className="mt-1 text-xs text-slate-400">
            Single unified authentication across all InsureIQ modules.
          </p>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Corporate Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2 pl-9 pr-3 text-sm text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2 pl-9 pr-3 text-sm text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            {error && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-2.5 text-xs text-rose-300">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-60"
            >
              {loading ? "Authenticating..." : "Sign In to InsureIQ"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="mt-6 border-t border-slate-800 pt-4">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Quick Role Switch (Demo Password: InsureIQ!2026)
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword("InsureIQ!2026");
                  }}
                  className="rounded-lg border border-slate-700/80 bg-slate-800/60 px-2.5 py-1 text-[11px] text-slate-300 hover:border-indigo-500 hover:text-white"
                >
                  {acc.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
