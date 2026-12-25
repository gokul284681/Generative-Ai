"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, KeyRound, Lock, ShieldAlert, Sparkles } from "lucide-react";
import { AnimatronicCharacterStage } from "@/characters/AnimatronicCharacterStage";
import { AnimatedHeroBackground } from "@/components/AnimatedHeroBackground";
import { audioController } from "@/animations/AudioController";
import { StatusChip } from "@/design-system/components";
import { apiFetch, getApiBase } from "@/services/api";
import { useSagaStore } from "@/stores/useSagaStore";

const DEMO_PERSONAS = [
  { role: "Admin", email: "rama.admin@insureiq.io" },
  { role: "Underwriter", email: "alex.morgan@insureiq.io" },
  { role: "QC Analyst", email: "priya.nair@insureiq.io" },
  { role: "Broker Ops", email: "marcus.chen@insureiq.io" },
  { role: "Auditor", email: "elena.rostova@insureiq.io" },
];

export default function LoginGatewayPage() {
  const router = useRouter();
  const { setAuth, setScenario, triggerCharacterArc, scenarioState, reducedMotion, experienceMode } = useSagaStore();

  const [identifier, setIdentifier] = useState("alex.morgan@insureiq.io");
  const [password, setPassword] = useState("InsureIQ!2026");
  const [showPw, setShowPw] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [arrowPhase, setArrowPhase] = useState<"idle" | "drawing" | "hit" | "miss">("idle");
  const [show3dStage, setShow3dStage] = useState(false);

  const [mfaChallenge, setMfaChallenge] = useState<string | null>(null);
  const [mfaCode, setMfaCode] = useState("");
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotMsg, setForgotMsg] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!identifier.trim() || !password.trim()) {
      setError("Please provide both email/username and password.");
      setArrowPhase("miss");
      setScenario("FAILURE", "rama", "concerned", "Credentials incomplete.");
      return;
    }

    setLoading(true);
    setArrowPhase("drawing");
    setScenario("PROCESSING", "rama", "focused", "Drawing the Kodanda arrow — verifying credentials...");
    audioController.playTone("servo");

    try {
      const res = await apiFetch<any>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ identifier, password, remember_me: rememberMe }),
      });

      if (res.mfa_required) {
        setMfaChallenge(res.challenge_token);
        setArrowPhase("idle");
        setScenario("WARNING", "rama", "curious", "Multi-factor verification required to unlock the gateway.");
        setLoading(false);
        return;
      }

      const meData = await fetch(`${getApiBase()}/auth/me`, {
        headers: { Authorization: `Bearer ${res.access_token}` },
      }).then((r) => r.json());

      setAuth(res.access_token, res.user, meData?.workspaces || []);
      setArrowPhase("hit");
      setScenario("SUCCESS", "rama", "celebrating", "Adversary vanquished — Victory! Entering the Kingdom.");
      triggerCharacterArc({
        characterId: "rama",
        actionLabel: "Kodanda Arrow Struck the Challenger — Victory Pride!",
        xpGained: 50,
        questId: "royal_gateway",
      });
      audioController.playTone("success");

      setTimeout(() => {
        router.push("/dashboard");
      }, reducedMotion ? 150 : 1250);
    } catch (err: any) {
      setArrowPhase("miss");
      setError(err?.message || "Access Denied — Invalid credentials.");
      setScenario("FAILURE", "rama", "frustrated", "Arrow deflected — Access Denied at Kingdom Gate.");
      audioController.playTone("error");
    } finally {
      setLoading(false);
    }
  };

  const handleMfaSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mfaChallenge) return;
    setLoading(true);
    setError("");
    try {
      const res = await apiFetch<any>("/auth/mfa/verify", {
        method: "POST",
        body: JSON.stringify({ challenge_token: mfaChallenge, code: mfaCode }),
      });
      setAuth(res.access_token, res.user, []);
      setArrowPhase("hit");
      setScenario("SUCCESS", "rama", "celebrating", "MFA verified — Gateway opened.");
      router.push("/dashboard");
    } catch (err: any) {
      setArrowPhase("miss");
      setError(err?.message || "Invalid MFA code.");
    } finally {
      setLoading(false);
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiFetch<any>("/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({ email: forgotEmail }),
      });
      setForgotMsg(res.message);
    } catch (err: any) {
      setForgotMsg(err?.message || "Unable to submit request.");
    }
  };

  return (
    <AnimatedHeroBackground
      imageSrc={
        arrowPhase === "hit"
          ? "/assets/backgrounds/01b_login_success_bullseye.png"
          : "/assets/backgrounds/login_rama_archery_ayodhya.jpg"
      }
      overlayGradient="linear-gradient(90deg, rgba(6,11,25,0.18) 0%, rgba(6,11,25,0.68) 55%, rgba(6,11,25,0.92) 100%)"
    >
      <div className="flex min-h-screen flex-col justify-center px-4 py-8">

      <div className="relative z-10 mx-auto grid w-full max-w-6xl items-center gap-8 lg:grid-cols-12">
        {/* Left: Rama Drawing Kodanda vs The Challenger — Victory or Access Denied */}
        <div className="flex flex-col justify-between space-y-5 lg:col-span-6">
          <div className="inline-flex w-fit items-center gap-2 rounded-full border border-sagaGold/55 bg-midnight/80 px-3.5 py-1 text-xs font-medium text-sagaGold backdrop-blur-md">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Destination 2 · Royal Archery Duel at Ayodhya Gate</span>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <img
                src="/assets/brand/insureiq_logo_emblem.png"
                alt="INSUREIQ Emblem"
                className="h-12 w-12 rounded-2xl border border-sagaGold/65 bg-midnight/85 object-cover shadow-lg"
              />
              <div>
                <h2 className="font-display text-3xl font-bold tracking-wide text-sagaWhite drop-shadow sm:text-4xl">
                  INSUREIQ
                </h2>
                <p className="text-[11px] uppercase tracking-[0.18em] text-sagaGold">The Eternal Saga</p>
              </div>
            </div>
            <p className="max-w-md rounded-xl border border-paleBlue/15 bg-midnight/55 p-3 text-sm text-iceBlue backdrop-blur-sm">
              Valid credentials unleash the golden arrow to vanquish the adversary and open Ayodhya in victory. Invalid attempts trigger Access Denied.
            </p>
          </div>

          {/* Optional Interactive 3D Stage Toggle */}
          {show3dStage && (
            <div className="max-w-sm">
              <AnimatronicCharacterStage character="rama" height={225} compact />
            </div>
          )}

          {/* Creative Archery Trajectory Duel: Rama vs Adversary */}
          <div className="glass-panel max-w-lg rounded-2xl border border-sagaGold/45 bg-midnight/80 p-4 shadow-2xl">
            <div className="mb-3 flex items-center justify-between text-xs">
              <span className="font-semibold text-sagaGold">Kingdom Gate Trial</span>
              <StatusChip
                label={
                  arrowPhase === "hit"
                    ? "VICTORY · ENTER THE KINGDOM"
                    : arrowPhase === "miss"
                    ? "ACCESS DENIED · DEFLECTED"
                    : arrowPhase === "drawing"
                    ? "ARROW IN FLIGHT..."
                    : "AIMING AT CHALLENGER"
                }
                tone={
                  arrowPhase === "hit"
                    ? "success"
                    : arrowPhase === "miss"
                    ? "error"
                    : arrowPhase === "drawing"
                    ? "processing"
                    : "gold"
                }
                spin={arrowPhase === "drawing"}
              />
            </div>

            <div className="flex items-center gap-3">
              {/* Archer: Rama */}
              <div className="flex flex-col items-center gap-1">
                <img
                  src="/assets/characters/avatar_rama.png"
                  alt="Lord Rama"
                  className={`h-11 w-11 rounded-full border-2 object-cover transition ${
                    arrowPhase === "hit"
                      ? "border-sagaGold shadow-[0_0_18px_rgba(245,183,49,0.9)]"
                      : "border-cyan-400/70"
                  }`}
                />
                <span className="text-[10px] font-semibold text-sagaGold">Rama</span>
              </div>

              {/* Arrow Flight Channel */}
              <div className="relative flex h-12 flex-1 items-center overflow-hidden rounded-xl border border-paleBlue/25 bg-sapphireDeep/90 px-2.5">
                <div
                  className={`relative h-1.5 rounded-full transition-all duration-500 ${
                    arrowPhase === "hit"
                      ? "w-[96%] bg-gradient-to-r from-sagaGold via-amber-300 to-emerald-400 shadow-[0_0_20px_rgba(245,183,49,0.95)]"
                      : arrowPhase === "miss"
                      ? "w-[46%] bg-gradient-to-r from-amber-400 to-rose-500 shadow-[0_0_12px_rgba(244,63,94,0.8)]"
                      : arrowPhase === "drawing"
                      ? "w-[32%] bg-gradient-to-r from-cyan-400 to-sagaGold"
                      : "w-10 bg-sagaGold/80"
                  }`}
                >
                  <span
                    className={`absolute -right-2 -top-1.5 text-sm leading-none ${
                      arrowPhase === "miss" ? "text-rose-400" : "text-sagaGold"
                    }`}
                  >
                    ➤
                  </span>
                </div>

                {arrowPhase === "miss" && (
                  <div className="ml-2 rounded border border-rose-500/60 bg-rose-500/20 px-1.5 py-0.5 text-[9px] font-bold uppercase text-rose-200">
                    Blocked!
                  </div>
                )}
                {arrowPhase === "hit" && (
                  <div className="ml-auto rounded border border-emerald-400/60 bg-emerald-500/25 px-1.5 py-0.5 text-[9px] font-bold uppercase text-emerald-200">
                    Vanquished!
                  </div>
                )}
              </div>

              {/* Adversary / Enemy Target: Ravana */}
              <div className="flex flex-col items-center gap-1">
                <div className="relative">
                  <img
                    src="/assets/characters/avatar_ravana.png"
                    alt="Gate Challenger"
                    className={`h-11 w-11 rounded-full border-2 object-cover transition-all duration-500 ${
                      arrowPhase === "hit"
                        ? "scale-90 border-emerald-400 opacity-35 grayscale"
                        : arrowPhase === "miss"
                        ? "scale-105 border-rose-500 shadow-[0_0_16px_rgba(244,63,94,0.8)]"
                        : "border-rose-400/70"
                    }`}
                  />
                  {arrowPhase === "hit" && (
                    <span className="absolute inset-0 flex items-center justify-center rounded-full bg-sagaGold/30 text-xs font-black text-sagaGold">
                      ✓
                    </span>
                  )}
                </div>
                <span className="text-[10px] font-semibold text-rose-300">
                  {arrowPhase === "hit" ? "Defeated" : "Enemy Gate"}
                </span>
              </div>
            </div>

            {arrowPhase === "hit" && (
              <div className="mt-3 rounded-xl border border-emerald-400/50 bg-emerald-500/15 px-3 py-2 text-center text-xs font-bold tracking-wide text-emerald-200">
                VICTORY! The Enemy Has Fallen — Entering the Kingdom of INSUREIQ...
              </div>
            )}
            {arrowPhase === "miss" && (
              <div className="mt-3 rounded-xl border border-rose-500/50 bg-rose-500/15 px-3 py-2 text-center text-xs font-bold tracking-wide text-rose-200">
                ACCESS DENIED! Arrow Deflected — Verify Credentials to Strike True.
              </div>
            )}

            <div className="mt-2.5 flex items-center justify-between text-[11px] text-iceBlue/75">
              <span>State: {scenarioState}</span>
              <button
                type="button"
                onClick={() => setShow3dStage((s) => !s)}
                className="text-sagaGold hover:underline"
              >
                {show3dStage ? "Hide 3D Rig Preview" : "Inspect 3D Rama Rig"}
              </button>
            </div>
          </div>
        </div>

        {/* Right: Floating Sapphire-Bordered Glassmorphism Login Card */}
        <div className="glass-panel rounded-3xl border border-sapphire/50 p-7 shadow-[0_0_50px_rgba(54,86,168,0.28)] lg:col-span-6">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <div className="font-display text-2xl font-bold tracking-wide text-sagaWhite">Enter INSUREIQ</div>
              <p className="mt-1 text-xs text-iceBlue/85">Smart Commercial Insurance · Powered by Evidence-Grounded AI</p>
            </div>
            <Link
              href="/"
              className="rounded-lg border border-paleBlue/30 px-2.5 py-1 text-xs text-paleBlue hover:border-sagaGold hover:text-sagaGold"
            >
              Cosmic Intro
            </Link>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-4 flex items-start gap-2 rounded-xl border border-rose-500/45 bg-rose-500/15 p-3 text-xs text-rose-200"
            >
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
              <span>{error}</span>
            </div>
          )}

          {!mfaChallenge ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label htmlFor="identifier" className="mb-1.5 block text-xs font-medium text-iceBlue">
                  Email or Username
                </label>
                <input
                  id="identifier"
                  type="text"
                  autoComplete="username"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  className="w-full rounded-xl border border-sapphire/40 bg-midnight/85 px-4 py-3 text-sm text-sagaWhite outline-none transition focus:border-sagaGold focus:shadow-[0_0_16px_rgba(213,183,124,0.25)]"
                  placeholder="alex.morgan@insureiq.io"
                />
              </div>

              <div>
                <label htmlFor="password" className="mb-1.5 block text-xs font-medium text-iceBlue">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPw ? "text" : "password"}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-xl border border-sapphire/40 bg-midnight/85 px-4 py-3 pr-10 text-sm text-sagaWhite outline-none transition focus:border-sagaGold focus:shadow-[0_0_16px_rgba(213,183,124,0.25)]"
                    placeholder="Enter password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw(!showPw)}
                    aria-label={showPw ? "Hide password" : "Show password"}
                    className="absolute right-3 top-3 text-paleBlue hover:text-sagaWhite"
                  >
                    {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs">
                <label className="flex items-center gap-2 text-iceBlue">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded border-paleBlue/40"
                  />
                  Remember session (7 days)
                </label>
                <button
                  type="button"
                  onClick={() => setForgotOpen(!forgotOpen)}
                  className="text-paleBlue hover:text-sagaGold"
                >
                  Forgot password?
                </button>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-sagaGold/70 bg-gradient-to-r from-electricBlue via-sapphire/90 to-royalIndigo py-3 text-sm font-semibold text-white shadow-[0_0_24px_rgba(54,86,168,0.5)] transition hover:brightness-110 disabled:opacity-60"
              >
                <Lock className="h-4 w-4 text-sagaGold" />
                <span>{loading ? "Authenticating Gateway..." : "Login & Unlock Kingdom"}</span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleMfaSubmit} className="space-y-4">
              <div className="rounded-xl border border-sagaGold/40 bg-sagaGold/10 p-3 text-xs text-sagaGold">
                Enter your 6-digit TOTP verification code to complete sign-in.
              </div>
              <input
                type="text"
                maxLength={6}
                value={mfaCode}
                onChange={(e) => setMfaCode(e.target.value)}
                placeholder="000000"
                className="w-full rounded-xl border border-paleBlue/30 bg-midnight/80 px-4 py-3 text-center font-mono text-lg tracking-widest text-sagaWhite"
              />
              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-electricBlue py-2.5 text-sm font-semibold text-white"
              >
                <KeyRound className="h-4 w-4" />
                Verify MFA &amp; Enter
              </button>
            </form>
          )}

          {forgotOpen && (
            <form onSubmit={handleForgot} className="mt-4 space-y-2 rounded-xl border border-paleBlue/20 bg-midnight/60 p-3">
              <div className="text-xs font-medium text-sagaWhite">Password Recovery Request</div>
              <div className="flex gap-2">
                <input
                  type="email"
                  required
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  placeholder="your.email@insureiq.io"
                  className="flex-1 rounded-lg border border-paleBlue/30 bg-sapphireDeep px-3 py-1.5 text-xs text-sagaWhite"
                />
                <button type="submit" className="rounded-lg bg-electricBlue px-3 py-1.5 text-xs text-white">
                  Send
                </button>
              </div>
              {forgotMsg && <p className="text-[11px] text-emerald-300">{forgotMsg}</p>}
            </form>
          )}

          {/* Demo Accounts Quick-Fill */}
          <div className="mt-6 border-t border-paleBlue/15 pt-4">
            <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-sagaGold">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Demo Personas (Password: InsureIQ!2026)</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {DEMO_PERSONAS.map((p) => (
                <button
                  key={p.email}
                  type="button"
                  onClick={() => {
                    setIdentifier(p.email);
                    setPassword("InsureIQ!2026");
                    setError("");
                  }}
                  className={`rounded-lg border px-2.5 py-1 text-xs transition ${
                    identifier === p.email
                      ? "border-sagaGold bg-sagaGold/20 text-sagaGold"
                      : "border-paleBlue/25 bg-midnight/65 text-iceBlue hover:border-paleBlue/60"
                  }`}
                >
                  {p.role}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
      </div>
    </AnimatedHeroBackground>
  );
}
