import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  Bot,
  CheckCircle2,
  ExternalLink,
  Flame,
  Lock,
  Send,
  Shield,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react';
import { ThreeAICompanion } from '../components/3d/ThreeAICompanion';
import { Badge3DCard } from '../components/ui/GamificationUI';
import { useUniverse } from '../context/UniverseContext';
import { LEVELS, ROLE_PROFILES, TEAM_CHALLENGES } from '../data/mockUniverse';

interface ChatMsg {
  id: string;
  sender: 'user' | 'aria';
  text: string;
  citations?: string[];
}

export const AIAssistantAndAchievementsScreen: React.FC<{ initialTab: 'assistant' | 'achievements' }> = () => {
  const {
    activeRole,
    activeScreen,
    xp,
    streakDays,
    levelInfo,
    badges,
    missions,
    xpHistory,
    reducedMotion,
    setActiveScreen,
    awardXP,
  } = useUniverse();

  const tab: 'assistant' | 'achievements' = activeScreen === 'achievements' ? 'achievements' : 'assistant';
  const [mood, setMood] = useState<'calm' | 'analyzing' | 'celebrating'>('calm');
  const [input, setInput] = useState('');
  const [trainingDone, setTrainingDone] = useState(false);

  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      id: 'c1',
      sender: 'aria',
      text: `Hello ${ROLE_PROFILES[activeRole].personaName}. I am Aria, your evidence-grounded Commercial Insurance AI assistant. Ask me to summarize submissions, explain discrepancies, or locate missing documents—every answer includes verifiable page citations.`,
      citations: ['SUB-2026-8841 • ACORD 125 p.1', 'LossRuns_2021_2026.pdf p.2'],
    },
  ]);

  const role = ROLE_PROFILES[activeRole];

  const quickPrompts = [
    {
      label: 'Explain $24.5k Loss Run discrepancy',
      reply:
        'ACORD 125 Section II reports $118,000 in 5-year incurred losses, whereas Harborline Commercial Loss Run p.2 totals $142,500. The $24,500 variance comes from Open Claim #CLM-5092 (Forklift Collision, 2025-09-14) carrying a $24,500 open reserve that was omitted on the application.',
      citations: ['Meridian_ACORD_125_126.pdf p.2', 'Meridian_LossRuns_2021_2026.pdf p.1-2'],
    },
    {
      label: 'Identify missing documents across active queue',
      reply:
        'Two submissions have document gaps: (1) SUB-2026-8835 (Solstice Hospitality) is missing the 2022–2023 policy term page in its 5-year carrier loss run; (2) Meridian Cold Chain renewal awaits the 2025 Fleet Schedule.',
      citations: ['Solstice_LossRun_Missing_2022_Page.pdf p.2', 'EXC-903 Intake Ledger'],
    },
    {
      label: 'Compare ACORD TIV vs. Statement of Values',
      reply:
        'Verified match: ACORD 125 p.1 declares a Total Insured Value (TIV) of $24,850,000 across 14 refrigerated locations, which reconciles 100% with the Statement of Values spreadsheet ($6.2M building + $2.4M contents + $1.5M BI at Chicago Hub plus $14.75M across Loc 02–14).',
      citations: ['Meridian_ACORD_125_126.pdf p.1', 'Meridian_SOV_14_Warehouses.xlsx p.1'],
    },
    {
      label: 'Summarize SUB-2026-8841 for Underwriting',
      reply:
        'Meridian Cold Chain Logistics LLC (NAICS 493120) seeks Commercial Package + Fleet Auto effective 2026-12-15 ($284,500 est. premium). Property TIV ($24.85M) is reconciled; GL requested at $2M/$4M; 5-year incurred losses total $142,500 with 1 open forklift claim (#CLM-5092).',
      citations: ['SUB-2026-8841 Risk Brief', 'ACORD 125 p.1-2', 'LossRun p.1-2'],
    },
  ];

  const handleSend = (promptText?: string) => {
    const text = (promptText ?? input).trim();
    if (!text) return;

    const userMsg: ChatMsg = { id: `u-${Date.now()}`, sender: 'user', text };
    setMessages((prev) => [...prev, userMsg]);
    if (!promptText) setInput('');
    setMood('analyzing');

    const matched = quickPrompts.find((q) => q.label.toLowerCase() === text.toLowerCase());
    window.setTimeout(() => {
      const replyText = matched
        ? matched.reply
        : `Based on your ${role.label} document permissions, I checked SUB-2026-8841 and SUB-2026-8835: all extracted figures link to OCR-verified bounding boxes, with 1 critical variance ($24,500 reserve on #CLM-5092) awaiting QC sign-off.`;
      const citations = matched
        ? matched.citations
        : ['Meridian_LossRuns_2021_2026.pdf p.1', 'Audit Trace #AUD-701'];

      setMessages((prev) => [
        ...prev,
        { id: `a-${Date.now()}`, sender: 'aria', text: replyText, citations },
      ]);
      setMood('calm');
    }, 320);
  };

  const completeTraining = () => {
    if (trainingDone) return;
    setTrainingDone(true);
    setMood('celebrating');
    awardXP(
      50,
      'Completed AI Evidence & Loss Run Continuity Micro-Module',
      'Knowledge Seeker +1',
      'Learning',
      true,
    );
  };

  return (
    <div className="space-y-6 max-w-[1440px] mx-auto">
      {/* Top Switcher Bar */}
      <div className="bento-card p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-purple-600 to-blue-600 text-white flex items-center justify-center shadow">
            {tab === 'assistant' ? <Bot className="w-5 h-5" /> : <Trophy className="w-5 h-5" />}
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-display font-extrabold text-[var(--text-primary)]">
              {tab === 'assistant'
                ? 'Aria — 3D Evidence-Grounded AI Assistant'
                : 'Achievements, Levels & Team Rewards Centre'}
            </h1>
            <p className="text-xs text-[var(--text-muted)]">
              {tab === 'assistant'
                ? `Document-level RBAC enforced for ${role.label} • Every claim links to source evidence`
                : 'Progress recognizes verified accuracy, collaboration, and continuous learning—never approval authority'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-2xl bg-[var(--bg-subtle)] p-1">
          <button
            type="button"
            onClick={() => setActiveScreen('ai_assistant')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition-all ${
              tab === 'assistant'
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow'
                : 'text-[var(--text-muted)]'
            }`}
          >
            <Bot className="w-3.5 h-3.5" /> AI Assistant
          </button>
          <button
            type="button"
            onClick={() => setActiveScreen('achievements')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition-all ${
              tab === 'achievements'
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow'
                : 'text-[var(--text-muted)]'
            }`}
          >
            <Award className="w-3.5 h-3.5" /> Achievements ({badges.filter((b) => b.earned).length}/12)
          </button>
        </div>
      </div>

      {tab === 'assistant' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left: 3D Aria Presence & Permission Guardrails */}
          <aside className="lg:col-span-4 bento-card p-5 space-y-5">
            <div className="flex flex-col items-center text-center">
              <div className="rounded-full bg-gradient-to-br from-purple-600/15 via-blue-600/15 to-cyan-400/15 border border-purple-500/25 p-4">
                <ThreeAICompanion size={146} mood={mood} reducedMotion={reducedMotion} />
              </div>
              <h2 className="mt-3 text-base font-display font-bold text-[var(--text-primary)]">
                Aria Intelligence Engine v4.2
              </h2>
              <p className="text-xs text-[var(--text-secondary)] mt-1">
                {mood === 'analyzing'
                  ? 'Scanning cross-document evidence...'
                  : 'Ready to cite, compare, and guide workflows'}
              </p>
            </div>

            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                <Shield className="w-4 h-4" /> Access &amp; Citation Guardrail
              </div>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Active Scope: <strong>{role.label}</strong>. Aria restricts retrieval strictly to documents your role is authorized to view and attaches verifiable page references.
              </p>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">
                Suggested Evidence Queries
              </div>
              {quickPrompts.map((qp) => (
                <button
                  key={qp.label}
                  type="button"
                  onClick={() => handleSend(qp.label)}
                  className="w-full text-left rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2.5 text-xs font-medium text-[var(--text-primary)] hover:border-purple-500/45 transition-colors flex items-center justify-between gap-2"
                >
                  <span>{qp.label}</span>
                  <Sparkles className="w-3.5 h-3.5 text-purple-500 shrink-0" />
                </button>
              ))}
            </div>
          </aside>

          {/* Right: Evidence-Cited Conversation */}
          <section className="lg:col-span-8 bento-card p-5 flex flex-col min-h-[540px]">
            <div className="flex-1 space-y-4 overflow-y-auto pr-1">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl p-4 text-xs leading-relaxed ${
                      msg.sender === 'user'
                        ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow'
                        : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                    }`}
                  >
                    <p>{msg.text}</p>
                    {msg.citations && msg.citations.length > 0 && (
                      <div className="mt-3 pt-2.5 border-t border-[var(--border-subtle)] flex flex-wrap gap-1.5">
                        {msg.citations.map((cite) => (
                          <button
                            key={cite}
                            type="button"
                            onClick={() => setActiveScreen('ai_workspace')}
                            className="inline-flex items-center gap-1 rounded-lg bg-purple-500/15 px-2.5 py-1 text-[11px] font-semibold text-purple-700 dark:text-purple-300 hover:bg-purple-500/25"
                          >
                            <span>Evidence: {cite}</span>
                            <ExternalLink className="w-3 h-3" />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="mt-4 pt-3 border-t border-[var(--border-subtle)] flex items-center gap-2"
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask Aria about extractions, exceptions, missing schedules, or submission status..."
                className="flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs text-[var(--text-primary)] focus:outline-none focus:border-purple-500"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 px-4 py-2.5 text-xs font-semibold text-white shadow hover:brightness-110"
              >
                <Send className="w-3.5 h-3.5" /> Ask
              </button>
            </form>
          </section>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Level Roadmap (Explorer -> Master) */}
          <section className="bento-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-display font-bold text-[var(--text-primary)]">
                  Engagement &amp; Craftsmanship Level Roadmap
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Current: <strong>{levelInfo.current.name}</strong> ({xp.toLocaleString()} XP) • Protected Streak:{' '}
                  <strong>{streakDays} days</strong>
                </p>
              </div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-1 text-xs font-bold text-amber-700 dark:text-amber-300">
                <Flame className="w-4 h-4" /> Non-Punitive Streak Protection Active
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
              {LEVELS.map((lvl) => {
                const reached = xp >= lvl.minXp;
                const isCurrent = levelInfo.current.name === lvl.name;
                return (
                  <div
                    key={lvl.name}
                    className={`rounded-2xl border p-3.5 transition-all ${
                      isCurrent
                        ? 'border-purple-500 bg-purple-500/10 shadow-md'
                        : reached
                          ? 'border-emerald-500/35 bg-emerald-500/5'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]/70 opacity-75'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-display font-bold text-[var(--text-primary)]">
                        {lvl.name}
                      </span>
                      {reached ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                      ) : (
                        <Lock className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                      )}
                    </div>
                    <div className="mt-1 text-[11px] font-mono-code text-blue-600 dark:text-cyan-400">
                      {lvl.minXp.toLocaleString()}+ XP
                    </div>
                    <p className="mt-1 text-[11px] text-[var(--text-muted)]">{lvl.summary}</p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* All 12 3D Achievement Badges */}
          <section className="space-y-3">
            <h2 className="text-base font-display font-bold text-[var(--text-primary)]">
              3D Achievement Badges (All 12)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {badges.map((badge) => (
                <Badge3DCard key={badge.id} badge={badge} />
              ))}
            </div>
          </section>

          {/* Learning Milestone + Team Challenges + XP History */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <section className="lg:col-span-4 bento-card p-5 space-y-4">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-blue-500" />
                <h2 className="text-base font-display font-bold text-[var(--text-primary)]">
                  Learning Milestones
                </h2>
              </div>
              <div className="rounded-2xl border border-blue-500/25 bg-blue-500/5 p-4 space-y-2.5">
                <div className="text-xs font-bold text-[var(--text-primary)]">
                  Module #15: Detecting Loss Run Valuation Gaps
                </div>
                <p className="text-xs text-[var(--text-secondary)]">
                  Learn how to reconcile 5-year carrier valuation dates and open claim reserves against ACORD 125 summaries.
                </p>
                <button
                  type="button"
                  disabled={trainingDone}
                  onClick={completeTraining}
                  className={`w-full rounded-xl py-2 text-xs font-semibold transition-all ${
                    trainingDone
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow'
                  }`}
                >
                  {trainingDone ? 'Module Completed (+50 XP Awarded)' : 'Complete Micro-Module (+50 Learning XP)'}
                </button>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-bold text-[var(--text-muted)] uppercase">Daily Missions</div>
                {missions.map((m) => (
                  <div key={m.id} className="flex items-center justify-between text-xs border-b border-[var(--border-subtle)] pb-2">
                    <span className="truncate pr-2 text-[var(--text-primary)]">{m.title}</span>
                    <span className="font-mono-code text-[11px] font-bold text-purple-600 dark:text-purple-400 shrink-0">
                      {m.progress}/{m.target}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            <section className="lg:col-span-4 bento-card p-5 space-y-3">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-cyan-500" />
                <h2 className="text-base font-display font-bold text-[var(--text-primary)]">
                  Collaborative Team Challenges
                </h2>
              </div>
              {TEAM_CHALLENGES.map((tc) => (
                <div key={tc.id} className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 p-3.5">
                  <div className="text-xs font-bold text-[var(--text-primary)]">{tc.title}</div>
                  <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
                    {tc.teamName} • {tc.participants} colleagues
                  </div>
                  <div className="mt-2 text-xs font-mono-code font-bold text-emerald-600 dark:text-emerald-400">
                    {tc.current} / {tc.target} {tc.unit}
                  </div>
                </div>
              ))}
            </section>

            <section className="lg:col-span-4 bento-card p-5 space-y-3">
              <h2 className="text-base font-display font-bold text-[var(--text-primary)]">
                Verified XP Ledger
              </h2>
              <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                {xpHistory.map((item) => (
                  <div key={item.id} className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 p-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[var(--text-primary)]">{item.action}</span>
                      <span className="font-bold text-emerald-600 dark:text-emerald-400 shrink-0 ml-2">
                        +{item.xp} XP
                      </span>
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                      <span className="truncate">{item.evidenceRef}</span>
                      <span className="shrink-0 ml-2">{item.timestamp}</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  );
};
