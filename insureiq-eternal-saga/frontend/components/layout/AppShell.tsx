"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  AlertTriangle,
  Archive,
  Award,
  BarChart3,
  BookOpen,
  Bot,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Compass,
  CopyCheck,
  FileSearch,
  Files,
  GitCompare,
  Layers,
  LogOut,
  Map,
  Menu,
  Moon,
  ScanText,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  Upload,
  UserCheck,
  Volume2,
  VolumeX,
  Workflow,
  X,
} from "lucide-react";
import { AnimatronicCharacterStage } from "@/characters/AnimatronicCharacterStage";
import { LivingEnvironmentCanvas } from "@/environments/LivingEnvironmentCanvas";
import { audioController } from "@/animations/AudioController";
import { StatusChip } from "@/design-system/components";
import { AskHanumanDrawer } from "@/components/layout/AskHanumanDrawer";
import { CharacterArcOverlay } from "@/components/gamify/CharacterArcOverlay";
import { GamifyQuestHud } from "@/components/gamify/GamifyQuestHud";
import { DestinationScenario, SCENARIO_REGISTRY, findScenarioByPath } from "@/scenarios/ScenarioEngine";
import { getApiBase } from "@/services/api";
import { ExperienceMode, QualityProfile, useSagaStore } from "@/stores/useSagaStore";

const ROUTE_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  "/dashboard": Compass,
  "/world-map": Map,
  "/upload": Upload,
  "/bulk-upload": Files,
  "/repository": Archive,
  "/classification": Layers,
  "/ocr": ScanText,
  "/extraction": FileSearch,
  "/comparison": GitCompare,
  "/validation": ShieldCheck,
  "/completeness": CheckSquare,
  "/duplicates": CopyCheck,
  "/quality-control": Award,
  "/underwriting": Sparkles,
  "/exceptions": AlertTriangle,
  "/human-review": UserCheck,
  "/agents": Bot,
  "/command-centre": Sparkles,
  "/storyboard": Compass,
  "/workflows": Workflow,
  "/knowledge": BookOpen,
  "/analytics": BarChart3,
  "/reports": Award,
  "/audit": Activity,
  "/admin": Settings,
};

const NAV_GROUPS: Array<{ label: string; professionalLabel: string; routes: string[] }> = [
  { label: "Kingdom Command", professionalLabel: "Command & Overview", routes: ["/dashboard", "/world-map", "/storyboard"] },
  { label: "Intake & Archive", professionalLabel: "Intake & Repository", routes: ["/upload", "/bulk-upload", "/repository"] },
  { label: "Document Intelligence", professionalLabel: "Document Intelligence", routes: ["/classification", "/ocr", "/extraction", "/knowledge"] },
  { label: "Verification & Quality", professionalLabel: "Verification & Quality", routes: ["/comparison", "/validation", "/completeness", "/duplicates", "/quality-control", "/exceptions"] },
  { label: "Decisions & Orchestration", professionalLabel: "Decisions & Orchestration", routes: ["/human-review", "/underwriting", "/agents", "/command-centre", "/workflows"] },
  { label: "Insights & Governance", professionalLabel: "Insights & Governance", routes: ["/analytics", "/reports", "/audit", "/admin"] },
];

export function AppShell({
  children,
  title,
  description,
  actions,
}: {
  children: React.ReactNode;
  title?: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const scenario: DestinationScenario = useMemo(() => findScenarioByPath(pathname), [pathname]);

  const {
    token,
    hasHydrated,
    user,
    workspaces,
    activeWorkspaceId,
    setWorkspace,
    experienceMode,
    setExperienceMode,
    theme,
    setTheme,
    qualityProfile,
    setQualityProfile,
    soundEnabled,
    setSoundEnabled,
    characterVisible,
    setCharacterVisible,
    sidebarCollapsed,
    setSidebarCollapsed,
    scenarioState,
    scenarioMessage,
    setScenario,
    setGazeTarget,
    logout,
  } = useSagaStore();

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [commandSearch, setCommandSearch] = useState("");
  const [companionOpen, setCompanionOpen] = useState(true);
  const [liveToast, setLiveToast] = useState<{ type: string; detail: string } | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  useEffect(() => {
    setScenario("WELCOME", scenario.character, "happy", scenario.welcomeLine);
    audioController.syncAmbience();
  }, [scenario, setScenario]);

  // Live SSE BackendEventBridge subscription
  useEffect(() => {
    if (!token || typeof window === "undefined" || typeof EventSource === "undefined") return;
    const url = `${getApiBase()}/events/stream?token=${encodeURIComponent(token)}`;
    const es = new EventSource(url);
    es.onmessage = (msg) => {
      try {
        const evt = JSON.parse(msg.data);
        const et: string = evt.event_type || "";
        const fname = evt.payload?.filename || evt.payload?.document_id || "";
        if (et === "DOCUMENT_STORED" || et === "EXTRACTION_COMPLETED" || et === "UNDERWRITING_DECISION_RECORDED") {
          setScenario("SUCCESS", scenario.character, "celebrating", `${et.replace(/_/g, " ")} ${fname}`.trim());
          setLiveToast({ type: et, detail: fname ? `Processed: ${fname}` : "Backend event verified" });
        } else if (et === "DOCUMENT_VALIDATION_FAILED") {
          setScenario("FAILURE", scenario.character, "concerned", evt.payload?.reason || "Validation failed");
          setLiveToast({ type: et, detail: evt.payload?.reason || "Validation failed" });
        }
      } catch {
        // Ignore keepalive / malformed SSE comments
      }
    };
    return () => es.close();
  }, [token, scenario.character, setScenario]);

  useEffect(() => {
    if (!liveToast) return;
    const t = setTimeout(() => setLiveToast(null), 4500);
    return () => clearTimeout(t);
  }, [liveToast]);

  // Require login on protected operational routes (wait for persisted store hydration first)
  useEffect(() => {
    if (hasHydrated && !token && pathname !== "/" && pathname !== "/login") {
      router.replace("/login");
    }
  }, [hasHydrated, token, pathname, router]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen((o) => !o);
      }
      if (e.key === "Escape") {
        setCommandOpen(false);
        setMobileNavOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (experienceMode === "professional" || qualityProfile === "accessible") return;
    const nx = (e.clientX / window.innerWidth) * 2 - 1;
    const ny = (e.clientY / window.innerHeight) * 2 - 1;
    setGazeTarget(nx, ny);
  };

  const filteredCommands = SCENARIO_REGISTRY.filter(
    (item) =>
      item.title.toLowerCase().includes(commandSearch.toLowerCase()) ||
      item.kingdom.toLowerCase().includes(commandSearch.toLowerCase()) ||
      item.characterName.toLowerCase().includes(commandSearch.toLowerCase())
  );

  return (
    <div className="relative flex min-h-screen flex-col" onMouseMove={handleMouseMove}>
      <LivingEnvironmentCanvas environmentId={scenario.environmentId} />

      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-paleBlue/20 bg-sapphireDeep/90 px-4 py-2 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1720px] items-center justify-between gap-2 lg:flex-nowrap">
          <div className="flex shrink-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="rounded-lg border border-paleBlue/25 p-1.5 text-iceBlue hover:bg-royalIndigo/60 lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            <Link href="/dashboard" className="flex shrink-0 items-center gap-2">
              <img
                src="/assets/brand/insureiq_logo_emblem.png"
                alt="INSUREIQ Emblem"
                className="h-9 w-9 shrink-0 rounded-xl border border-sagaGold/55 bg-midnight/80 object-cover shadow-md"
              />
              <div className="whitespace-nowrap">
                <div className="font-display text-sm font-bold tracking-wider text-sagaWhite">INSUREIQ</div>
                <div className="text-[9px] uppercase tracking-[0.16em] text-sagaGold">
                  {experienceMode === "professional" ? "Enterprise Platform" : "The Eternal Saga"}
                </div>
              </div>
            </Link>

            {workspaces.length > 0 && (
              <select
                aria-label="Active workspace"
                value={activeWorkspaceId}
                onChange={(e) => setWorkspace(e.target.value)}
                className="hidden max-w-[235px] rounded-lg border border-paleBlue/25 bg-sapphireDeep/90 px-2.5 py-1 text-xs text-iceBlue xl:block"
              >
                {workspaces.map((ws) => (
                  <option key={ws.id} value={ws.id}>
                    {ws.is_demo ? `[DEMO] ${ws.name}` : ws.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-paleBlue/25 bg-sapphireDeep/80 px-2.5 py-1.5 text-xs text-iceBlue hover:border-sagaGold/50"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Search</span>
              <kbd className="hidden rounded bg-midnight px-1.5 py-0.5 text-[10px] text-paleBlue xl:inline">Ctrl+K</kbd>
            </button>

            <GamifyQuestHud />

            <select
              aria-label="Experience mode"
              value={experienceMode}
              onChange={(e) => setExperienceMode(e.target.value as ExperienceMode)}
              className="rounded-lg border border-paleBlue/25 bg-sapphireDeep/90 px-2 py-1.5 text-xs text-iceBlue"
            >
              <option value="epic">Epic Mode</option>
              <option value="immersive">Immersive Mode</option>
              <option value="professional">Professional Mode</option>
              <option value="presentation">Presentation Mode</option>
            </select>

            <select
              aria-label="Rendering quality"
              value={qualityProfile}
              onChange={(e) => setQualityProfile(e.target.value as QualityProfile)}
              className="hidden rounded-lg border border-paleBlue/25 bg-sapphireDeep/90 px-2 py-1.5 text-xs text-iceBlue 2xl:block"
            >
              <option value="ultra">Quality: Ultra</option>
              <option value="high">Quality: High</option>
              <option value="balanced">Quality: Balanced</option>
              <option value="performance">Quality: Performance</option>
              <option value="accessible">Quality: Accessible</option>
            </select>

            <button
              type="button"
              onClick={() => {
                const next = !soundEnabled;
                setSoundEnabled(next);
                setTimeout(() => audioController.syncAmbience(), 20);
              }}
              className="rounded-lg border border-paleBlue/25 bg-sapphireDeep/80 p-1.5 text-iceBlue hover:border-sagaGold/50"
              aria-label={soundEnabled ? "Mute saga audio" : "Enable saga audio"}
              title={soundEnabled ? "Mute audio" : "Enable subtle saga audio"}
            >
              {soundEnabled ? <Volume2 className="h-4 w-4 text-sagaGold" /> : <VolumeX className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              className="rounded-lg border border-paleBlue/25 bg-sapphireDeep/80 p-1.5 text-iceBlue hover:border-sagaGold/50"
              aria-label="Toggle theme"
              title="Toggle Dark / Light Theme"
            >
              {theme === "dark" ? <Sun className="h-4 w-4 text-sagaGold" /> : <Moon className="h-4 w-4" />}
            </button>

            {user && (
              <div className="flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-paleBlue/20 bg-sapphireDeep/80 px-2.5 py-1">
                <div className="hidden text-right sm:block">
                  <div className="max-w-[140px] truncate text-xs font-medium text-sagaWhite">{user.full_name}</div>
                  <div className="text-[10px] uppercase tracking-wider text-sagaGold">{user.role}</div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    router.push("/login");
                  }}
                  className="rounded p-1 text-iceBlue/80 hover:bg-royalIndigo hover:text-sagaWhite"
                  aria-label="Sign out"
                  title="Sign out"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {experienceMode === "presentation" && (
        <div className="border-b border-sagaGold/40 bg-royalIndigo/70 px-4 py-1.5 text-center text-xs text-sagaWhite">
          <span className="mr-2 rounded bg-sagaGold px-1.5 py-0.5 font-semibold text-midnight">PRESENTATION MODE</span>
          <span>
            Destination #{scenario.id}: <strong>{scenario.kingdom}</strong> — Guided by{" "}
            <strong>{scenario.characterName}</strong>. Demo workspaces are clearly labelled.
          </span>
        </div>
      )}

      <div className="mx-auto flex w-full max-w-[1720px] flex-1 gap-4 px-3 py-4 sm:px-4">
        {/* Left Collapsible Sidebar */}
        <aside
          className={`hidden shrink-0 flex-col rounded-2xl border border-paleBlue/20 bg-sapphireDeep/75 p-3 backdrop-blur-md transition-all lg:flex ${
            sidebarCollapsed ? "w-16" : "w-64"
          }`}
        >
          <div className="mb-3 flex items-center justify-between px-1">
            {!sidebarCollapsed && (
              <span className="text-[11px] font-semibold uppercase tracking-widest text-paleBlue">
                {experienceMode === "professional" ? "24 Modules" : "24 Destinations"}
              </span>
            )}
            <button
              type="button"
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              className="rounded-md p-1 text-iceBlue hover:bg-royalIndigo/60"
              aria-label="Toggle sidebar width"
            >
              {sidebarCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </button>
          </div>

          <nav className="flex-1 space-y-4 overflow-y-auto pr-1" aria-label="Primary application navigation">
            {NAV_GROUPS.map((grp) => (
              <div key={grp.label}>
                {!sidebarCollapsed && (
                  <div className="mb-1 px-2 text-[10px] font-semibold uppercase tracking-widest text-paleBlue/70">
                    {experienceMode === "professional" ? grp.professionalLabel : grp.label}
                  </div>
                )}
                <div className="space-y-0.5">
                  {grp.routes.map((rt) => {
                    const item =
                      rt === "/storyboard"
                        ? { route: "/storyboard", title: "Sacred Journey", professionalTitle: "Domain Storyboard" }
                        : rt === "/command-centre"
                        ? { route: "/command-centre", title: "Live Command Centre", professionalTitle: "Agent Telemetry" }
                        : rt === "/reports"
                        ? { route: "/reports", title: "Royal Reports", professionalTitle: "Executive Reports" }
                        : SCENARIO_REGISTRY.find((s) => s.route === rt);
                    if (!item) return null;
                    const displayTitle = experienceMode === "professional" ? item.professionalTitle : item.title;
                    const Icon = ROUTE_ICONS[rt] || Compass;
                    const active = pathname === rt || (rt === "/repository" && pathname.startsWith("/workspace/"));
                    return (
                      <Link
                        key={rt}
                        href={rt}
                        onClick={() => audioController.playTone("click")}
                        title={displayTitle}
                        className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-all ${
                          active
                            ? "border border-sagaGold/70 bg-gradient-to-r from-sagaGold/25 via-electricBlue/35 to-transparent text-sagaWhite shadow-[0_0_16px_rgba(213,183,124,0.2)]"
                            : "text-iceBlue/85 hover:bg-royalIndigo/55 hover:text-sagaWhite"
                        }`}
                      >
                        <Icon className={`h-4 w-4 shrink-0 ${active ? "text-sagaGold" : "text-paleBlue"}`} />
                        {!sidebarCollapsed && <span className="truncate">{displayTitle}</span>}
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>

          {!sidebarCollapsed && (
            <div className="mt-3 border-t border-paleBlue/15 pt-2.5 text-[11px] text-iceBlue/70">
              <Link href="/" className="block hover:text-sagaGold">
                {experienceMode === "professional" ? "Platform Introduction" : "Replay Cosmic Opening"}
              </Link>
            </div>
          )}
        </aside>

        {/* Main Operational Workspace */}
        <main className="min-w-0 flex-1 space-y-4">
          <div className="glass-panel relative flex flex-wrap items-center justify-between gap-3 overflow-hidden rounded-2xl px-5 py-4">
            {experienceMode !== "professional" && theme === "dark" && (
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-0 opacity-30">
                <img
                  src={
                    scenario.route === "/upload"
                      ? "/assets/backgrounds/05b_hanuman_sanjeevani_mission.png"
                      : scenario.route === "/extraction"
                      ? "/assets/backgrounds/kanda_05_sundara_leap.png"
                      : scenario.route === "/classification" || scenario.route === "/ocr"
                      ? "/assets/backgrounds/03_dandakaranya_classification.png"
                      : scenario.route === "/workflows" || scenario.route === "/bulk-upload"
                      ? "/assets/backgrounds/kanda_06_ram_setu.png"
                      : scenario.route === "/agents" || scenario.route === "/command-centre"
                      ? "/assets/backgrounds/05_ai_command_centre.png"
                      : scenario.route === "/exceptions" || scenario.route === "/duplicates" || scenario.route === "/quality-control"
                      ? "/assets/backgrounds/04_lanka_exceptions.png"
                      : scenario.route === "/reports" || scenario.route === "/analytics" || scenario.route === "/audit"
                      ? "/assets/backgrounds/kanda_07_return_ayodhya.png"
                      : "/assets/backgrounds/02_ayodhya_dashboard.png"
                  }
                  alt=""
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-midnight/95 via-midnight/85 to-midnight/65" />
              </div>
            )}
            <div className="relative z-10 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-[11px] uppercase tracking-wider text-paleBlue">
                {experienceMode === "professional" ? (
                  <>
                    <span>Module: {scenario.category}</span>
                    <span>·</span>
                    <span>Destination {scenario.id}/24</span>
                  </>
                ) : (
                  <>
                    <span>Kingdom: {scenario.kingdom}</span>
                    <span>·</span>
                    <span>Guide: {scenario.characterName}</span>
                    <span>·</span>
                    <span>Destination {scenario.id}/24</span>
                  </>
                )}
              </div>
              <h1 className="mt-1 font-display text-xl font-bold tracking-wide text-sagaWhite sm:text-2xl">
                {experienceMode === "professional" ? scenario.professionalTitle : title || scenario.title}
              </h1>
              <p className="mt-0.5 text-xs text-iceBlue/80">{description || scenario.description}</p>
            </div>
            <div className="relative z-10 flex flex-wrap items-center gap-2">
              {actions}
              {experienceMode !== "professional" && (
                <button
                  type="button"
                  onClick={() => setCompanionOpen((o) => !o)}
                  className="rounded-lg border border-paleBlue/25 bg-royalIndigo/50 px-3 py-1.5 text-xs text-iceBlue hover:border-sagaGold/50"
                >
                  {companionOpen ? "Hide Guardian" : "Show Guardian"}
                </button>
              )}
            </div>
          </div>

          {children}
        </main>

        {/* Contextual Character & Scenario Companion Panel */}
        {companionOpen && experienceMode !== "professional" && (
          <aside className="hidden w-72 shrink-0 flex-col gap-3 xl:flex">
            <div className="glass-panel rounded-2xl p-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-sagaGold">
                  {scenario.characterName}
                </span>
                <button
                  type="button"
                  onClick={() => setCharacterVisible(!characterVisible)}
                  className="text-[11px] text-paleBlue hover:text-sagaWhite"
                >
                  {characterVisible ? "3D On" : "3D Off"}
                </button>
              </div>
              {characterVisible ? (
                <AnimatronicCharacterStage character={scenario.character} height={225} compact />
              ) : (
                <div className="rounded-xl border border-paleBlue/20 bg-midnight/60 p-4 text-xs text-iceBlue">
                  3D Guardian minimized for focused workspace review.
                </div>
              )}
              <div className="mt-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-paleBlue/80">Scenario State</span>
                  <StatusChip
                    label={scenarioState}
                    tone={
                      scenarioState === "SUCCESS" || scenarioState === "COMPLETED"
                        ? "success"
                        : scenarioState === "FAILURE"
                        ? "error"
                        : scenarioState === "WARNING" || scenarioState === "PARTIAL_SUCCESS"
                        ? "warning"
                        : scenarioState === "PROCESSING"
                        ? "processing"
                        : "info"
                    }
                    spin={scenarioState === "PROCESSING"}
                  />
                </div>
                <p className="rounded-lg border border-paleBlue/15 bg-midnight/50 p-2.5 text-xs leading-relaxed text-iceBlue">
                  {scenarioMessage}
                </p>
              </div>
            </div>

            <div className="glass-panel rounded-2xl p-4 text-xs text-iceBlue/85">
              <div className="font-semibold text-sagaWhite">Human Governance Principle</div>
              <p className="mt-1 leading-relaxed text-iceBlue/75">
                AI agents extract, classify, validate, and advise with source citations. Consequential underwriting
                approval and policy binding remain strictly under human authority.
              </p>
            </div>
          </aside>
        )}
      </div>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-midnight/80 backdrop-blur-sm" onClick={() => setMobileNavOpen(false)} />
          <div className="relative z-10 flex w-72 flex-col border-r border-paleBlue/25 bg-sapphireDeep p-4">
            <div className="mb-4 flex items-center justify-between">
              <span className="font-display text-sm font-bold text-sagaGold">INSUREIQ NAVIGATION</span>
              <button type="button" onClick={() => setMobileNavOpen(false)} aria-label="Close navigation">
                <X className="h-5 w-5 text-iceBlue" />
              </button>
            </div>
            <div className="flex-1 space-y-1 overflow-y-auto">
              {SCENARIO_REGISTRY.map((item) => (
                <Link
                  key={item.route}
                  href={item.route}
                  onClick={() => setMobileNavOpen(false)}
                  className={`block rounded-lg px-3 py-2 text-xs ${
                    pathname === item.route ? "bg-electricBlue text-sagaWhite" : "text-iceBlue hover:bg-royalIndigo"
                  }`}
                >
                  {item.id}. {item.title}
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Command Palette */}
      {commandOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-midnight/75 pt-20 backdrop-blur-sm">
          <div className="glass-panel w-full max-w-xl rounded-2xl p-4">
            <div className="flex items-center gap-2 border-b border-paleBlue/20 pb-3">
              <Search className="h-4 w-4 text-sagaGold" />
              <input
                autoFocus
                value={commandSearch}
                onChange={(e) => setCommandSearch(e.target.value)}
                placeholder="Jump to any of the 24 kingdoms, modules, or guardians..."
                className="w-full bg-transparent text-sm text-sagaWhite outline-none placeholder:text-paleBlue/60"
              />
              <button type="button" onClick={() => setCommandOpen(false)} className="text-xs text-paleBlue">
                ESC
              </button>
            </div>
            <div className="mt-3 max-h-80 space-y-1 overflow-y-auto">
              {filteredCommands.map((item) => (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => {
                    setCommandOpen(false);
                    setCommandSearch("");
                    router.push(item.route);
                  }}
                  className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs hover:bg-royalIndigo/65"
                >
                  <div>
                    <div className="font-medium text-sagaWhite">{item.title}</div>
                    <div className="text-[11px] text-paleBlue">{item.kingdom} · {item.characterName}</div>
                  </div>
                  <span className="rounded bg-midnight/70 px-2 py-0.5 text-[10px] text-sagaGold">{item.route}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
      <AskHanumanDrawer />
      <CharacterArcOverlay />

      {liveToast && (
        <div
          role="status"
          className="fixed bottom-4 left-4 z-40 flex items-center gap-2 rounded-xl border border-sagaGold/65 bg-midnight/90 px-3.5 py-2 text-xs text-sagaWhite shadow-xl backdrop-blur-md"
        >
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          <span className="font-mono text-sagaGold">{liveToast.type}</span>
          <span className="text-iceBlue">{liveToast.detail}</span>
        </div>
      )}
    </div>
  );
}
