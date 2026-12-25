import React from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  FileText,
  Flame,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { ThreeAICompanion } from '../components/3d/ThreeAICompanion';
import { Badge3DCard, ProgressRing3D } from '../components/ui/GamificationUI';
import { useUniverse } from '../context/UniverseContext';
import { ROLE_PROFILES, TEAM_CHALLENGES } from '../data/mockUniverse';

export const DashboardScreen: React.FC = () => {
  const {
    activeRole,
    setActiveScreen,
    xp,
    streakDays,
    levelInfo,
    badges,
    missions,
    submissions,
    xpHistory,
    reducedMotion,
    gamificationEnabled,
    awardXP,
  } = useUniverse();

  const role = ROLE_PROFILES[activeRole];
  const earnedBadges = badges.filter((b) => b.earned);
  const completedMissions = missions.filter((m) => m.completed).length;
  const dailyProgressPct = Math.round((completedMissions / missions.length) * 100);
  const isMutedGovernance = role.gamificationScope === 'governance_muted';

  const toneStyle = (tone: 'blue' | 'purple' | 'mint' | 'cyan' | 'amber') => {
    switch (tone) {
      case 'mint':
        return 'from-emerald-500/15 to-teal-500/5 border-emerald-500/25 text-emerald-600 dark:text-emerald-400';
      case 'purple':
        return 'from-purple-500/15 to-indigo-500/5 border-purple-500/25 text-purple-600 dark:text-purple-400';
      case 'cyan':
        return 'from-cyan-500/15 to-blue-500/5 border-cyan-500/25 text-cyan-600 dark:text-cyan-400';
      case 'amber':
        return 'from-amber-500/15 to-orange-500/5 border-amber-500/25 text-amber-600 dark:text-amber-400';
      default:
        return 'from-blue-500/15 to-indigo-500/5 border-blue-500/25 text-blue-600 dark:text-blue-400';
    }
  };

  return (
    <div className="space-y-6 max-w-[1440px] mx-auto">
      {/* Hero Bento Banner with 3D AI Companion */}
      <motion.section
        initial={reducedMotion ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28 }}
        className="bento-card p-5 sm:p-6 relative overflow-hidden"
      >
        <div className="absolute -right-24 -top-24 w-72 h-72 rounded-full bg-gradient-to-br from-blue-600/15 via-purple-600/15 to-cyan-400/15 blur-3xl pointer-events-none" />
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-center relative z-10">
          <div className="xl:col-span-7 flex flex-col sm:flex-row items-start sm:items-center gap-5">
            <div className="rounded-3xl bg-gradient-to-br from-blue-600/10 via-purple-600/10 to-cyan-500/10 border border-blue-500/20 p-2 shrink-0">
              <ThreeAICompanion size={112} mood="calm" reducedMotion={reducedMotion} />
            </div>

            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 rounded-full bg-blue-600/10 dark:bg-blue-500/20 px-3 py-1 text-[11px] font-bold text-blue-700 dark:text-cyan-300">
                <Sparkles className="w-3.5 h-3.5" />
                <span>{role.label} Workspace • Aria AI Active</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-display font-extrabold text-[var(--text-primary)] tracking-tight">
                Welcome back, {role.personaName}
              </h1>
              <p className="text-sm text-[var(--text-secondary)] max-w-2xl">{role.greeting}</p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setActiveScreen(role.primaryScreens[1] ?? 'ai_workspace')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-blue-600/25 hover:brightness-110 transition-all"
                >
                  <span>Open Priority Queue</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveScreen('ai_assistant')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-purple-500/50"
                >
                  <span>Ask Aria AI</span>
                </button>
              </div>
            </div>
          </div>

          {/* Daily Progress, Level & Streak */}
          <div className="xl:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 p-4 flex items-center gap-4">
              <ProgressRing3D
                value={dailyProgressPct}
                size={84}
                label="Daily Goal"
                sublabel={`${completedMissions}/${missions.length} missions`}
                color="mint"
              />
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[var(--text-muted)]">Quality Streak</div>
                <div className="mt-1 flex items-center gap-1.5 text-lg font-display font-extrabold text-[var(--text-primary)]">
                  <Flame className="w-5 h-5 text-amber-500" />
                  <span>{streakDays} Days</span>
                </div>
                <p className="mt-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                  Leave &amp; weekend protected
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 p-4 flex flex-col justify-between">
              {gamificationEnabled && !isMutedGovernance ? (
                <>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[var(--text-muted)]">Platform Level</span>
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-purple-500/15 text-purple-700 dark:text-purple-300">
                      {levelInfo.current.name}
                    </span>
                  </div>
                  <div className="my-2">
                    <div className="text-xl font-display font-extrabold text-[var(--text-primary)]">
                      {xp.toLocaleString()} XP
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)]">
                      {levelInfo.next
                        ? `${levelInfo.next.minXp - xp} XP to ${levelInfo.next.name}`
                        : 'Master Tier Achieved'}
                    </div>
                  </div>
                  <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-blue-600 via-purple-600 to-cyan-400 transition-all duration-500"
                      style={{ width: `${levelInfo.progressPct}%` }}
                    />
                  </div>
                </>
              ) : (
                <div className="flex flex-col justify-center h-full">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--text-primary)]">
                    <ShieldCheck className="w-4 h-4 text-emerald-500" />
                    <span>Governance-Focused Mode</span>
                  </div>
                  <p className="mt-1.5 text-[11px] text-[var(--text-secondary)]">
                    Decision roles keep celebratory mechanics muted to protect underwriting &amp; authority objectivity.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </motion.section>

      {/* Role-Specific Bento KPI Strip */}
      <section aria-label="Role Key Metrics" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {role.kpis.map((kpi) => (
          <div key={kpi.label} className="bento-card bento-card-interactive p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[var(--text-muted)]">{kpi.label}</span>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full border bg-gradient-to-r ${toneStyle(kpi.tone)}`}
              >
                Live
              </span>
            </div>
            <div className="mt-2 text-2xl font-display font-extrabold text-[var(--text-primary)]">
              {kpi.value}
            </div>
            <div className="mt-1 text-xs text-[var(--text-secondary)]">{kpi.delta}</div>
          </div>
        ))}
      </section>

      {/* Main Bento Grid: Active Submissions + Daily Missions + Processing & SLA */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Active Submissions & Pending Docs */}
        <section className="xl:col-span-7 bento-card p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="text-base font-display font-bold text-[var(--text-primary)]">
                  Active Submissions &amp; SLA Telemetry
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Click any submission to inspect extracted evidence in the 3-Panel AI Workspace
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveScreen('submissions')}
                className="text-xs font-semibold text-blue-600 dark:text-cyan-400 hover:underline"
              >
                View all ({submissions.length})
              </button>
            </div>

            <div className="space-y-2.5">
              {submissions.slice(0, 4).map((sub) => (
                <div
                  key={sub.id}
                  onClick={() => setActiveScreen('ai_workspace')}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => e.key === 'Enter' && setActiveScreen('ai_workspace')}
                  className="group rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 p-3.5 hover:border-blue-500/40 transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono-code text-xs font-bold text-blue-600 dark:text-cyan-400">
                        {sub.id}
                      </span>
                      <span className="text-xs font-bold text-[var(--text-primary)] truncate">
                        {sub.insuredName}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center gap-3 text-[11px] text-[var(--text-muted)] flex-wrap">
                      <span>{sub.product}</span>
                      <span>• {sub.documentCount} docs</span>
                      <span>• {sub.broker}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                        sub.slaStatus === 'At Risk'
                          ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                          : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      }`}
                    >
                      {sub.slaStatus === 'At Risk' ? `SLA ${sub.slaHoursRemaining}h left` : sub.slaStatus}
                    </span>
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-blue-500/15 text-blue-700 dark:text-blue-300">
                      {sub.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Processing Stats Footer */}
          <div className="mt-5 pt-4 border-t border-[var(--border-subtle)] grid grid-cols-3 gap-3 text-center">
            <div className="rounded-xl bg-[var(--bg-subtle)]/70 p-2.5">
              <div className="text-xs text-[var(--text-muted)]">OCR Speed</div>
              <div className="text-sm font-display font-bold text-[var(--text-primary)]">42 docs/min</div>
            </div>
            <div className="rounded-xl bg-[var(--bg-subtle)]/70 p-2.5">
              <div className="text-xs text-[var(--text-muted)]">Auto-Classified</div>
              <div className="text-sm font-display font-bold text-emerald-600 dark:text-emerald-400">98.4%</div>
            </div>
            <div className="rounded-xl bg-[var(--bg-subtle)]/70 p-2.5">
              <div className="text-xs text-[var(--text-muted)]">Pending Review</div>
              <div className="text-sm font-display font-bold text-amber-600 dark:text-amber-400">19 fields</div>
            </div>
          </div>
        </section>

        {/* Daily Missions & Ethical Gamification */}
        <section className="xl:col-span-5 bento-card p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="text-base font-display font-bold text-[var(--text-primary)]">
                  Daily Quality Missions
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Optional goals rewarding verified accuracy &amp; learning
                </p>
              </div>
              <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-purple-500/15 text-purple-700 dark:text-purple-300">
                No speed pressure
              </span>
            </div>

            <div className="space-y-3">
              {missions.map((m) => {
                const pct = Math.round((m.progress / m.target) * 100);
                return (
                  <div
                    key={m.id}
                    className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5">
                        <CheckCircle2
                          className={`w-4 h-4 mt-0.5 shrink-0 ${
                            m.completed ? 'text-emerald-500' : 'text-slate-400'
                          }`}
                        />
                        <div>
                          <div className="text-xs font-bold text-[var(--text-primary)]">{m.title}</div>
                          <div className="text-[11px] text-[var(--text-muted)] mt-0.5">{m.guardrailNote}</div>
                        </div>
                      </div>
                      <span className="shrink-0 text-[11px] font-bold text-purple-600 dark:text-purple-400">
                        +{m.xpReward} XP
                      </span>
                    </div>
                    <div className="mt-2.5 flex items-center gap-2">
                      <div className="flex-1 h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            m.completed
                              ? 'bg-emerald-500'
                              : 'bg-gradient-to-r from-blue-600 to-purple-600'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-[11px] font-mono-code text-[var(--text-muted)]">
                        {m.progress}/{m.target}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              awardXP(20, 'Shared cross-doc Loss Run tip with team', 'Knowledge Note #88', 'Collaboration')
            }
            className="mt-4 w-full rounded-xl border border-blue-500/30 bg-blue-500/10 py-2 text-xs font-semibold text-blue-700 dark:text-cyan-300 hover:bg-blue-500/20 transition-colors"
          >
            Share a Verified Tip with Team (+20 Collab XP)
          </button>
        </section>
      </div>

      {/* Team Collaborative Challenges + Recent Activity + 3D Badges Preview */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <section className="xl:col-span-5 bento-card p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-cyan-500" />
              <h2 className="text-base font-display font-bold text-[var(--text-primary)]">
                Team Quality Challenges
              </h2>
            </div>
            <span className="text-[11px] text-[var(--text-muted)]">Collective goals</span>
          </div>
          <div className="space-y-3">
            {TEAM_CHALLENGES.map((tc) => {
              const pct = Math.min(100, Math.round((tc.current / tc.target) * 100));
              return (
                <div
                  key={tc.id}
                  className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[var(--text-primary)]">{tc.title}</span>
                    <span className="text-[11px] font-semibold text-cyan-600 dark:text-cyan-400">
                      {tc.daysLeft}d left
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--text-muted)] mt-0.5">{tc.metric}</p>
                  <div className="mt-2.5 flex items-center gap-2">
                    <div className="flex-1 h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-emerald-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-mono-code font-semibold text-[var(--text-primary)]">
                      {tc.current}/{tc.target} {tc.unit}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="xl:col-span-3 bento-card p-5">
          <div className="flex items-center gap-2 mb-3">
            <Clock className="w-4 h-4 text-blue-500" />
            <h2 className="text-base font-display font-bold text-[var(--text-primary)]">Recent Activity</h2>
          </div>
          <div className="space-y-3">
            {xpHistory.slice(0, 4).map((entry) => (
              <div key={entry.id} className="border-l-2 border-blue-500/40 pl-3 py-0.5">
                <div className="text-xs font-semibold text-[var(--text-primary)]">{entry.action}</div>
                <div className="text-[11px] text-[var(--text-muted)] flex items-center justify-between mt-0.5">
                  <span className="truncate">{entry.evidenceRef}</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400 shrink-0 ml-2">
                    +{entry.xp} XP
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="xl:col-span-4 bento-card p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Award className="w-4 h-4 text-purple-500" />
              <h2 className="text-base font-display font-bold text-[var(--text-primary)]">
                3D Badges ({earnedBadges.length}/{badges.length})
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setActiveScreen('achievements')}
              className="text-xs font-semibold text-blue-600 dark:text-cyan-400 hover:underline"
            >
              Showcase
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {badges.slice(0, 2).map((badge) => (
              <Badge3DCard key={badge.id} badge={badge} />
            ))}
          </div>
          <div className="mt-3 flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1">
              <FileText className="w-3.5 h-3.5" /> Next: Exception Resolver (17/20)
            </span>
            <button
              type="button"
              onClick={() => setActiveScreen('upload_centre')}
              className="font-semibold text-purple-600 dark:text-purple-400 hover:underline"
            >
              3D Upload Centre →
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
