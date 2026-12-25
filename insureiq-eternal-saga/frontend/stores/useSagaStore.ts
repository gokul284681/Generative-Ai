"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { resolveCharacterMeta } from "@/scenarios/CharacterArcRegistry";

export type ExperienceMode = "epic" | "immersive" | "professional" | "presentation";
export type QualityProfile = "ultra" | "high" | "balanced" | "performance" | "accessible";
export type ThemeMode = "dark" | "light";

export type ScenarioState =
  | "IDLE"
  | "WELCOME"
  | "READY"
  | "ACTION_STARTED"
  | "PROCESSING"
  | "SUCCESS"
  | "PARTIAL_SUCCESS"
  | "WARNING"
  | "FAILURE"
  | "RETRY"
  | "COMPLETED"
  | "CANCELLED";

export type FacialExpression =
  | "neutral"
  | "curious"
  | "focused"
  | "happy"
  | "concerned"
  | "surprised"
  | "frustrated"
  | "confident"
  | "celebrating"
  | "explaining";

export interface SagaUser {
  id: string;
  tenant_id: string;
  workspace_id?: string;
  email: string;
  username: string;
  full_name: string;
  role: string;
  mfa_enabled: boolean;
}

export interface WorkspaceOption {
  id: string;
  name: string;
  code: string;
  is_demo: boolean;
}

export interface ArcTriggerEvent {
  id: string;
  characterId: string;
  characterName: string;
  arcTitle: string;
  kanda: string;
  arc: string;
  actionLabel: string;
  xpGained: number;
  avatar: string;
  timestamp: number;
}

interface SagaState {
  token: string | null;
  user: SagaUser | null;
  workspaces: WorkspaceOption[];
  activeWorkspaceId: string;
  experienceMode: ExperienceMode;
  theme: ThemeMode;
  qualityProfile: QualityProfile;
  soundEnabled: boolean;
  ambienceVolume: number;
  uiVolume: number;
  reducedMotion: boolean;
  characterVisible: boolean;
  sidebarCollapsed: boolean;
  introSeen: boolean;
  hasHydrated: boolean;

  scenarioState: ScenarioState;
  activeCharacter: string;
  activeExpression: FacialExpression;
  scenarioMessage: string;
  gazeTarget: { x: number; y: number };

  xp: number;
  streak: number;
  completedQuests: string[];
  unlockedArcIds: string[];
  gamifyHudEnabled: boolean;
  activeArcTrigger: ArcTriggerEvent | null;
  arcHistory: ArcTriggerEvent[];

  setAuth: (token: string, user: SagaUser, workspaces?: WorkspaceOption[]) => void;
  logout: () => void;
  setWorkspace: (id: string) => void;
  setExperienceMode: (mode: ExperienceMode) => void;
  setTheme: (theme: ThemeMode) => void;
  setQualityProfile: (q: QualityProfile) => void;
  setSoundEnabled: (v: boolean) => void;
  setAmbienceVolume: (v: number) => void;
  setUiVolume: (v: number) => void;
  setReducedMotion: (v: boolean) => void;
  setCharacterVisible: (v: boolean) => void;
  setSidebarCollapsed: (v: boolean) => void;
  setIntroSeen: (v: boolean) => void;
  setHasHydrated: (v: boolean) => void;
  setScenario: (state: ScenarioState, character: string, expression: FacialExpression, message: string) => void;
  setGazeTarget: (x: number, y: number) => void;
  triggerCharacterArc: (opts: { characterId: string; actionLabel: string; xpGained?: number; questId?: string }) => void;
  dismissArcTrigger: () => void;
  setGamifyHudEnabled: (v: boolean) => void;
}

export const useSagaStore = create<SagaState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      workspaces: [],
      activeWorkspaceId: "",
      experienceMode: "epic",
      theme: "dark",
      qualityProfile: "high",
      soundEnabled: false,
      ambienceVolume: 0.25,
      uiVolume: 0.45,
      reducedMotion: false,
      characterVisible: true,
      sidebarCollapsed: false,
      introSeen: false,
      hasHydrated: false,

      scenarioState: "IDLE",
      activeCharacter: "rama",
      activeExpression: "neutral",
      scenarioMessage: "Ayodhya Command Ready.",
      gazeTarget: { x: 0, y: 0 },

      xp: 120,
      streak: 1,
      completedQuests: [],
      unlockedArcIds: ["rama"],
      gamifyHudEnabled: true,
      activeArcTrigger: null,
      arcHistory: [],

      setAuth: (token, user, workspaces = []) =>
        set({
          token,
          user,
          workspaces,
          activeWorkspaceId: user.workspace_id || workspaces[0]?.id || "",
        }),
      logout: () => set({ token: null, user: null, workspaces: [], activeWorkspaceId: "" }),
      setWorkspace: (id) => set({ activeWorkspaceId: id }),
      setExperienceMode: (experienceMode) => set({ experienceMode }),
      setTheme: (theme) => set({ theme }),
      setQualityProfile: (qualityProfile) => set({ qualityProfile }),
      setSoundEnabled: (soundEnabled) => set({ soundEnabled }),
      setAmbienceVolume: (ambienceVolume) => set({ ambienceVolume }),
      setUiVolume: (uiVolume) => set({ uiVolume }),
      setReducedMotion: (reducedMotion) => set({ reducedMotion }),
      setCharacterVisible: (characterVisible) => set({ characterVisible }),
      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
      setIntroSeen: (introSeen) => set({ introSeen }),
      setHasHydrated: (hasHydrated) => set({ hasHydrated }),
      setScenario: (scenarioState, activeCharacter, activeExpression, scenarioMessage) =>
        set((prev) => {
          const shouldTriggerArc =
            prev.gamifyHudEnabled &&
            prev.experienceMode !== "professional" &&
            (scenarioState === "SUCCESS" || scenarioState === "COMPLETED" || scenarioState === "ACTION_STARTED" || scenarioState === "WARNING");

          if (!shouldTriggerArc) {
            return { scenarioState, activeCharacter, activeExpression, scenarioMessage };
          }
          const now = Date.now();
          const last = prev.activeArcTrigger;
          if (last && last.actionLabel === scenarioMessage && now - last.timestamp < 1800) {
            return { scenarioState, activeCharacter, activeExpression, scenarioMessage };
          }
          const meta = resolveCharacterMeta(activeCharacter);
          const reward = scenarioState === "COMPLETED" || scenarioState === "SUCCESS" ? 25 : 10;
          const evt: ArcTriggerEvent = {
            id: `${now}-${meta.id}`,
            characterId: meta.id,
            characterName: meta.name,
            arcTitle: meta.title,
            kanda: meta.kanda,
            arc: meta.arc,
            actionLabel: scenarioMessage,
            xpGained: reward,
            avatar: meta.avatar,
            timestamp: now,
          };
          const unlocked = prev.unlockedArcIds.includes(meta.id) ? prev.unlockedArcIds : [...prev.unlockedArcIds, meta.id];
          return {
            scenarioState,
            activeCharacter,
            activeExpression,
            scenarioMessage,
            xp: prev.xp + reward,
            streak: scenarioState === "WARNING" ? prev.streak : prev.streak + 1,
            unlockedArcIds: unlocked,
            activeArcTrigger: evt,
            arcHistory: [evt, ...prev.arcHistory].slice(0, 12),
          };
        }),
      setGazeTarget: (x, y) => set({ gazeTarget: { x, y } }),
      triggerCharacterArc: ({ characterId, actionLabel, xpGained = 40, questId }) =>
        set((prev) => {
          const meta = resolveCharacterMeta(characterId);
          const now = Date.now();
          const alreadyDone = questId ? prev.completedQuests.includes(questId) : false;
          const bonus = questId && !alreadyDone ? xpGained : Math.min(xpGained, 25);
          const evt: ArcTriggerEvent = {
            id: `${now}-${meta.id}`,
            characterId: meta.id,
            characterName: meta.name,
            arcTitle: meta.title,
            kanda: meta.kanda,
            arc: meta.arc,
            actionLabel,
            xpGained: bonus,
            avatar: meta.avatar,
            timestamp: now,
          };
          return {
            xp: prev.xp + bonus,
            streak: prev.streak + 1,
            completedQuests: questId && !alreadyDone ? [...prev.completedQuests, questId] : prev.completedQuests,
            unlockedArcIds: prev.unlockedArcIds.includes(meta.id) ? prev.unlockedArcIds : [...prev.unlockedArcIds, meta.id],
            activeArcTrigger: evt,
            arcHistory: [evt, ...prev.arcHistory].slice(0, 12),
          };
        }),
      dismissArcTrigger: () => set({ activeArcTrigger: null }),
      setGamifyHudEnabled: (gamifyHudEnabled) => set({ gamifyHudEnabled }),
    }),
    {
      name: "insureiq-eternal-saga-store",
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
      partialize: (s) => ({
        token: s.token,
        user: s.user,
        workspaces: s.workspaces,
        activeWorkspaceId: s.activeWorkspaceId,
        experienceMode: s.experienceMode,
        theme: s.theme,
        qualityProfile: s.qualityProfile,
        soundEnabled: s.soundEnabled,
        ambienceVolume: s.ambienceVolume,
        uiVolume: s.uiVolume,
        reducedMotion: s.reducedMotion,
        characterVisible: s.characterVisible,
        sidebarCollapsed: s.sidebarCollapsed,
        introSeen: s.introSeen,
        xp: s.xp,
        streak: s.streak,
        completedQuests: s.completedQuests,
        unlockedArcIds: s.unlockedArcIds,
        gamifyHudEnabled: s.gamifyHudEnabled,
      }),
    }
  )
);
