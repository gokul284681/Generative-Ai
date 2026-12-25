import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  INITIAL_BADGES,
  INITIAL_BATCHES,
  INITIAL_EXCEPTIONS,
  INITIAL_EXTRACTED_FIELDS,
  INITIAL_MISSIONS,
  INITIAL_QC_QUEUE,
  INITIAL_XP_HISTORY,
  ROLE_PROFILES,
  SUBMISSIONS,
  getLevelForXp,
} from '../data/mockUniverse';
import type {
  BadgeItem,
  BatchJob,
  DailyMission,
  ExceptionItem,
  ExtractedField,
  QCQueueItem,
  RoleId,
  ScreenId,
  SubmissionRecord,
  XPHistoryEntry,
} from '../types/iiu';
import { playFeedbackTone } from '../utils/sound';

interface XPToastItem {
  id: string;
  message: string;
  xp?: number;
  tone: 'xp' | 'badge' | 'info' | 'warning';
}

interface UniverseContextValue {
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  reducedMotion: boolean;
  toggleReducedMotion: () => void;
  soundEnabled: boolean;
  toggleSound: () => void;
  gamificationEnabled: boolean;
  setGamificationEnabled: (v: boolean) => void;
  celebrationsEnabled: boolean;
  setCelebrationsEnabled: (v: boolean) => void;
  aiConfidenceGate: number;
  setAiConfidenceGate: (v: number) => void;
  activeRole: RoleId;
  setActiveRole: (role: RoleId) => void;
  activeScreen: ScreenId;
  setActiveScreen: (screen: ScreenId) => void;
  xp: number;
  streakDays: number;
  levelInfo: ReturnType<typeof getLevelForXp>;
  badges: BadgeItem[];
  missions: DailyMission[];
  xpHistory: XPHistoryEntry[];
  submissions: SubmissionRecord[];
  addSubmission: (sub: SubmissionRecord) => void;
  batches: BatchJob[];
  setBatches: React.Dispatch<React.SetStateAction<BatchJob[]>>;
  extractedFields: ExtractedField[];
  updateField: (
    fieldId: string,
    patch: Partial<ExtractedField>,
    award?: { xp: number; action: string; evidenceRef: string; category: XPHistoryEntry['category'] },
  ) => void;
  qcQueue: QCQueueItem[];
  updateQCItem: (
    id: string,
    status: QCQueueItem['status'],
    comment?: string,
    awardXp?: boolean,
  ) => void;
  exceptions: ExceptionItem[];
  resolveException: (id: string) => void;
  awardXP: (
    xpAmount: number,
    action: string,
    evidenceRef: string,
    category: XPHistoryEntry['category'],
    celebrate?: boolean,
  ) => void;
  notify: (message: string, tone?: XPToastItem['tone']) => void;
  toasts: XPToastItem[];
  confettiKey: number;
  triggerCelebration: () => void;
  soundNotify: (kind: 'upload' | 'complete' | 'badge' | 'notify') => void;
}

const UniverseContext = createContext<UniverseContextValue | null>(null);

export const UniverseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  });
  const [soundEnabled, setSoundEnabled] = useState<boolean>(false);
  const [gamificationEnabled, setGamificationEnabled] = useState<boolean>(true);
  const [celebrationsEnabled, setCelebrationsEnabled] = useState<boolean>(true);
  const [aiConfidenceGate, setAiConfidenceGate] = useState<number>(88);

  const [activeRole, setActiveRole] = useState<RoleId>('doc_processor');
  const [activeScreen, setActiveScreen] = useState<ScreenId>('dashboard');

  const [xp, setXp] = useState<number>(2180);
  const [streakDays] = useState<number>(14);
  const [badges, setBadges] = useState<BadgeItem[]>(INITIAL_BADGES);
  const [missions, setMissions] = useState<DailyMission[]>(INITIAL_MISSIONS);
  const [xpHistory, setXpHistory] = useState<XPHistoryEntry[]>(INITIAL_XP_HISTORY);

  const [submissions, setSubmissions] = useState<SubmissionRecord[]>(SUBMISSIONS);
  const [batches, setBatches] = useState<BatchJob[]>(INITIAL_BATCHES);
  const [extractedFields, setExtractedFields] = useState<ExtractedField[]>(INITIAL_EXTRACTED_FIELDS);
  const [qcQueue, setQcQueue] = useState<QCQueueItem[]>(INITIAL_QC_QUEUE);
  const [exceptions, setExceptions] = useState<ExceptionItem[]>(INITIAL_EXCEPTIONS);

  const [toasts, setToasts] = useState<XPToastItem[]>([]);
  const [confettiKey, setConfettiKey] = useState<number>(0);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  useEffect(() => {
    const root = document.documentElement;
    if (reducedMotion) {
      root.classList.add('reduced-motion');
    } else {
      root.classList.remove('reduced-motion');
    }
  }, [reducedMotion]);

  const levelInfo = useMemo(() => getLevelForXp(xp), [xp]);

  const pushToast = (toast: Omit<XPToastItem, 'id'>) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3600);
  };

  const soundNotify = (kind: 'upload' | 'complete' | 'badge' | 'notify') => {
    playFeedbackTone(soundEnabled, kind);
  };

  const triggerCelebration = () => {
    if (!reducedMotion && celebrationsEnabled && gamificationEnabled) {
      setConfettiKey((k) => k + 1);
    }
  };

  const notify = (message: string, tone: XPToastItem['tone'] = 'info') => {
    pushToast({ message, tone });
  };

  const awardXP: UniverseContextValue['awardXP'] = (
    xpAmount,
    action,
    evidenceRef,
    category,
    celebrate = false,
  ) => {
    const roleScope = ROLE_PROFILES[activeRole].gamificationScope;
    if (!gamificationEnabled || roleScope === 'governance_muted') {
      pushToast({ message: `${action} recorded in audit log.`, tone: 'info' });
      return;
    }
    setXp((prev) => prev + xpAmount);
    setXpHistory((prev) => [
      {
        id: `xp-${Date.now()}`,
        timestamp: 'Just now',
        action,
        xp: xpAmount,
        evidenceRef,
        category,
      },
      ...prev,
    ]);
    pushToast({ message: action, xp: xpAmount, tone: 'xp' });
    soundNotify(celebrate ? 'badge' : 'complete');
    if (celebrate) {
      triggerCelebration();
    }
  };

  const addSubmission = (sub: SubmissionRecord) => {
    setSubmissions((prev) => [sub, ...prev]);
    awardXP(30, `Created submission ${sub.id}`, `${sub.insuredName} Intake`, 'SLA', true);
  };

  const updateField: UniverseContextValue['updateField'] = (fieldId, patch, award) => {
    setExtractedFields((prev) =>
      prev.map((f) => (f.id === fieldId ? { ...f, ...patch } : f)),
    );
    if (award) {
      awardXP(award.xp, award.action, award.evidenceRef, award.category, false);
      setMissions((prev) =>
        prev.map((m) => {
          if (m.id === 'm1' && !m.completed) {
            const nextProg = Math.min(m.target, m.progress + 1);
            return { ...m, progress: nextProg, completed: nextProg >= m.target };
          }
          return m;
        }),
      );
    }
  };

  const updateQCItem: UniverseContextValue['updateQCItem'] = (
    id,
    status,
    comment,
    awardXp = true,
  ) => {
    setQcQueue((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, status, reviewerComment: comment ?? item.reviewerComment } : item,
      ),
    );
    if (awardXp && (status === 'Accepted' || status === 'Corrected')) {
      awardXP(
        35,
        `QC ${status.toLowerCase()} with verified evidence`,
        `QC Item ${id}`,
        'QC',
        status === 'Corrected',
      );
      setMissions((prev) =>
        prev.map((m) => {
          if (m.id === 'm3' && !m.completed) {
            const nextProg = Math.min(m.target, m.progress + 1);
            return { ...m, progress: nextProg, completed: nextProg >= m.target };
          }
          return m;
        }),
      );
    } else {
      notify(`QC item ${id} marked ${status}`, 'info');
    }
  };

  const resolveException = (id: string) => {
    setExceptions((prev) =>
      prev.map((e) => (e.id === id ? { ...e, status: 'Resolved' } : e)),
    );
    setBadges((prev) =>
      prev.map((b) => {
        if (b.id === 'exception-resolver' && !b.earned) {
          const next = Math.min(b.target, b.progress + 1);
          const unlocked = next >= b.target;
          return {
            ...b,
            progress: next,
            earned: unlocked,
            earnedDate: unlocked ? '2026-12-06' : b.earnedDate,
          };
        }
        return b;
      }),
    );
    setMissions((prev) =>
      prev.map((m) => {
        if (m.id === 'm2' && !m.completed) {
          return { ...m, progress: 1, completed: true };
        }
        return m;
      }),
    );
    awardXP(40, `Resolved exception ${id}`, `Exception Ledger #${id}`, 'Exception', true);
  };

  return (
    <UniverseContext.Provider
      value={{
        theme,
        toggleTheme: () => setTheme((t) => (t === 'light' ? 'dark' : 'light')),
        reducedMotion,
        toggleReducedMotion: () => setReducedMotion((r) => !r),
        soundEnabled,
        toggleSound: () => setSoundEnabled((s) => !s),
        gamificationEnabled,
        setGamificationEnabled,
        celebrationsEnabled,
        setCelebrationsEnabled,
        aiConfidenceGate,
        setAiConfidenceGate,
        activeRole,
        setActiveRole,
        activeScreen,
        setActiveScreen,
        xp,
        streakDays,
        levelInfo,
        badges,
        missions,
        xpHistory,
        submissions,
        addSubmission,
        batches,
        setBatches,
        extractedFields,
        updateField,
        qcQueue,
        updateQCItem,
        exceptions,
        resolveException,
        awardXP,
        notify,
        toasts,
        confettiKey,
        triggerCelebration,
        soundNotify,
      }}
    >
      {children}
    </UniverseContext.Provider>
  );
};

export function useUniverse(): UniverseContextValue {
  const ctx = useContext(UniverseContext);
  if (!ctx) {
    throw new Error('useUniverse must be used inside UniverseProvider');
  }
  return ctx;
}
