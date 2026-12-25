"use client";

import { create } from "zustand";
import { AnimationStateId, CharacterReaction, ScreenMappingItem } from "@/character-engine/types";

export interface UserSession {
  id: string;
  email: string;
  full_name: string;
  role: "underwriter" | "qc_analyst" | "broker_ops" | "auditor" | "admin";
  department: string;
  xp: number;
  level: number;
  preferences?: {
    theme?: "light" | "dark";
    reduced_motion?: boolean;
    character_companions?: boolean;
  };
}

interface AppState {
  user: UserSession | null;
  token: string | null;
  theme: "light" | "dark";
  reducedMotion: boolean;
  companionsVisible: boolean;
  companionsMinimized: boolean;
  screenMappings: ScreenMappingItem[];
  activeReaction: CharacterReaction;
  setAuth: (user: UserSession, token: string) => void;
  logout: () => void;
  setTheme: (theme: "light" | "dark") => void;
  setReducedMotion: (val: boolean) => void;
  setCompanionsVisible: (val: boolean) => void;
  setCompanionsMinimized: (val: boolean) => void;
  setScreenMappings: (mappings: ScreenMappingItem[]) => void;
  triggerReaction: (reaction: Partial<CharacterReaction> & { state: AnimationStateId }) => void;
}

export const useAppStore = create<AppState>((set) => ({
  user: null,
  token: null,
  theme: "dark",
  reducedMotion: false,
  companionsVisible: true,
  companionsMinimized: false,
  screenMappings: [],
  activeReaction: {
    event: "idle",
    character: "Mickey Mouse",
    franchise: "Mickey Mouse and Friends",
    state: "idle",
    message: "InsureIQ unified character experience engine active.",
    timestamp: new Date().toISOString(),
  },
  setAuth: (user, token) => {
    if (typeof window !== "undefined") {
      localStorage.setItem("insureiq_token", token);
      localStorage.setItem("insureiq_user", JSON.stringify(user));
    }
    set({
      user,
      token,
      theme: user.preferences?.theme || "dark",
      reducedMotion: user.preferences?.reduced_motion || false,
      companionsVisible: user.preferences?.character_companions ?? true,
    });
  },
  logout: () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem("insureiq_token");
      localStorage.removeItem("insureiq_user");
    }
    set({ user: null, token: null });
  },
  setTheme: (theme) => set({ theme }),
  setReducedMotion: (reducedMotion) => set({ reducedMotion }),
  setCompanionsVisible: (companionsVisible) => set({ companionsVisible }),
  setCompanionsMinimized: (companionsMinimized) => set({ companionsMinimized }),
  setScreenMappings: (screenMappings) => set({ screenMappings }),
  triggerReaction: (reaction) =>
    set((prev) => ({
      activeReaction: {
        ...prev.activeReaction,
        ...reaction,
        timestamp: new Date().toISOString(),
      },
    })),
}));
