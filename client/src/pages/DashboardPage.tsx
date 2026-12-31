import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  ArrowRight,
  Award,
  Brain,
  Clock,
  Flame,
  Gauge,
  Mail,
  Settings,
  Sparkles,
  Target,
  Trophy,
  BookOpen,
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { formatDurationFriendly } from '../lib/typing';
import { KeyboardLayoutId } from '../lib/layouts';
import { TYPING_THEMES } from '../lib/wordBanks';
import { User } from '../types';

interface DashboardData {
  user: {
    fullName: string;
    username: string;
    xp: number;
    currentLevel: number;
    currentStreak: number;
    longestStreak: number;
    emailVerified: boolean;
  };
  summary: {
    currentWpm: number;
    avgAccuracy: number;
    highestWpm: number;
    completedLessons: number;
    totalLessons: number;
    overallProgress: number;
    totalPracticeSeconds: number;
    totalTests: number;
    gamesPlayed: number;
    certificatesCount: number;
  };
  achievements: {
    unlocked: Array<{ id: string; title: string; description: string; xpReward: number; unlockedAt: string }>;
    totalCount: number;
  };
  recentResults: Array<{
    id: string;
    mode: string;
    category: string;
    netWpm: number;
    grossWpm: number;
    accuracy: number;
    durationSeconds: number;
    createdAt: string;
  }>;
  weeklyGraph: Array<{ date: string; wpm: number; accuracy: number; minutes: number; sessions: number }>;
  monthlyGraph: Array<{ date: string; wpm: number; accuracy: number; minutes: number; sessions: number }>;
  nextLesson: {
    id: string;
    title: string;
    category: string;
    difficulty: string;
    targetWpm: number;
    targetAccuracy: number;
  } | null;
  aiCoach: {
    weakKeys: Array<{ key: string; errorCount: number; hitCount: number; errorRate: number }>;
    recommendedDifficulty: string;
    suggestions: string[];
    dailyPlan: Array<{ step: number; title: string; duration: string; description: string; link: string }>;
  };
}

export function DashboardPage() {
  const [params, setParams] = useSearchParams();
  const { user, updateLocalUser } = useAuth();
  const { setKeyboardLayout, setSoundEnabled, setTypingTheme, setAccessibility } = useTheme();
  const { showToast } = useToast();

  const [tab, setTab] = useState<'overview' | 'ai' | 'profile'>(
    (params.get('tab') as 'overview' | 'ai' | 'profile') || 'overview',
  );
  const [range, setRange] = useState<'weekly' | 'monthly'>('weekly');
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  // Profile form
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [layout, setLayout] = useState<KeyboardLayoutId>(user?.keyboardLayout || 'QWERTY');
  const [typingThemeLocal, setTypingThemeLocal] = useState(user?.typingTheme || 'navy-royal');
  const [soundLocal, setSoundLocal] = useState(user?.soundEnabled ?? true);
  const [dailyReminder, setDailyReminder] = useState(user?.dailyReminder ?? false);
  const [reminderTime, setReminderTime] = useState(user?.reminderTime || '19:00');
  const [fontSize, setFontSize] = useState<'normal' | 'large' | 'xlarge'>(user?.accessibility?.fontSize || 'normal');
  const [highContrast, setHighContrast] = useState(Boolean(user?.accessibility?.highContrast));
  const [dyslexiaFont, setDyslexiaFont] = useState(Boolean(user?.accessibility?.dyslexiaFont));
  const [reducedMotion, setReducedMotion] = useState(Boolean(user?.accessibility?.reducedMotion));
  const [saving, setSaving] = useState(false);

  const loadDashboard = async () => {
    setLoading(true);
    try {
      const res = await api<DashboardData>('/dashboard');
      setData(res);
    } catch {
      showToast('Failed to load dashboard data.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const resendVerification = async () => {
    try {
      const res = await api<{ message: string; verificationPreviewUrl?: string }>('/auth/resend-verification', {
        method: 'POST',
      });
      if (res.verificationPreviewUrl) {
        window.open(res.verificationPreviewUrl, '_blank');
      }
      showToast(res.message, 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api<{ user: User; message: string }>('/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          fullName,
          bio,
          keyboardLayout: layout,
          typingTheme: typingThemeLocal,
          soundEnabled: soundLocal,
          dailyReminder,
          reminderTime,
          accessibility: { fontSize, highContrast, dyslexiaFont, reducedMotion },
        }),
      });
      updateLocalUser(res.user);
      setKeyboardLayout(layout);
      setTypingTheme(typingThemeLocal);
      setSoundEnabled(soundLocal);
      setAccessibility({ fontSize, highContrast, dyslexiaFont, reducedMotion });
      showToast('Settings saved!', 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading || !data) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-brand-purple/20 border-t-brand-purple" />
      </div>
    );
  }

  const graphData = range === 'weekly' ? data.weeklyGraph : data.monthlyGraph;
  const ringCircumference = 2 * Math.PI * 42;
  const ringOffset = ringCircumference - (data.summary.overallProgress / 100) * ringCircumference;

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      {/* Header Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-gradient-to-r from-navy-900 via-brand-indigo to-brand-purple p-6 text-white shadow-xl">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-violet-200">
            Level {data.user.currentLevel} · {data.user.xp} XP
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold sm:text-3xl">
            Welcome back, {data.user.fullName.split(' ')[0]}!
          </h1>
          <p className="mt-1 text-sm text-violet-100/85">
            {data.summary.totalTests === 0
              ? 'Take your first lesson or timed test to start tracking real performance analytics.'
              : `You've practiced for ${formatDurationFriendly(data.summary.totalPracticeSeconds)} across ${data.summary.totalTests} recorded sessions.`}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => { setTab('overview'); setParams({}); }}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition ${tab === 'overview' ? 'bg-white text-navy-900 shadow' : 'bg-white/15 text-white hover:bg-white/25'}`}
          >
            Overview
          </button>
          <button
            onClick={() => { setTab('ai'); setParams({ tab: 'ai' }); }}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${tab === 'ai' ? 'bg-white text-navy-900 shadow' : 'bg-white/15 text-white hover:bg-white/25'}`}
          >
            <Brain className="h-3.5 w-3.5" /> AI Coach
          </button>
          <button
            onClick={() => { setTab('profile'); setParams({ tab: 'profile' }); }}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${tab === 'profile' ? 'bg-white text-navy-900 shadow' : 'bg-white/15 text-white hover:bg-white/25'}`}
          >
            <Settings className="h-3.5 w-3.5" /> Settings
          </button>
        </div>
      </div>

      {/* Email verification nudge */}
      {!data.user.emailVerified && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-5 py-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
          <span className="flex items-center gap-2 font-medium">
            <Mail className="h-4 w-4" /> Please verify your email address to secure your account and certificates.
          </span>
          <button onClick={resendVerification} className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-600">
            Verify Email
          </button>
        </div>
      )}

      {tab === 'overview' && (
        <>
          {/* KPI Bento Row */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-6">
            {[
              { label: 'Current Speed', val: `${data.summary.currentWpm} WPM`, icon: Gauge, color: 'text-brand-purple dark:text-brand-violet' },
              { label: 'Avg Accuracy', val: `${data.summary.avgAccuracy}%`, icon: Target, color: 'text-emerald-600 dark:text-emerald-400' },
              { label: 'Highest WPM', val: `${data.summary.highestWpm}`, icon: Trophy, color: 'text-amber-500' },
              { label: 'Lessons Done', val: `${data.summary.completedLessons}/${data.summary.totalLessons}`, icon: BookOpen, color: 'text-sky-500' },
              { label: 'Practice Time', val: formatDurationFriendly(data.summary.totalPracticeSeconds), icon: Clock, color: 'text-indigo-500' },
              { label: 'Daily Streak', val: `${data.user.currentStreak}d`, icon: Flame, color: 'text-rose-500' },
            ].map((card) => (
              <div key={card.label} className="tm-card p-4">
                <card.icon className={`h-5 w-5 ${card.color}`} />
                <p className="mt-3 font-mono text-xl font-extrabold text-navy-900 dark:text-white">{card.val}</p>
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{card.label}</p>
              </div>
            ))}
          </div>

          {/* Bento Middle: Level Progress Ring + Activity Graph + Recommended Next */}
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="tm-card flex flex-col items-center justify-center p-6 text-center lg:col-span-3">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Overall Progress</p>
              <div className="relative my-4 h-28 w-28">
                <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
                  <circle cx="50" cy="50" r="42" strokeWidth="9" fill="none" className="stroke-slate-100 dark:stroke-navy-800" />
                  <circle
                    cx="50"
                    cy="50"
                    r="42"
                    strokeWidth="9"
                    fill="none"
                    strokeLinecap="round"
                    stroke="#7c3aed"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                    className="transition-all duration-700"
                  />
                </svg>
                <span className="absolute inset-0 flex items-center justify-center font-mono text-2xl font-extrabold text-navy-900 dark:text-white">
                  {data.summary.overallProgress}%
                </span>
              </div>
              <p className="text-xs text-slate-500">Level {data.user.currentLevel} of 10</p>
              <Link to="/roadmap" className="mt-3 text-xs font-semibold text-brand-purple hover:underline">
                Open Roadmap →
              </Link>
            </div>

            <div className="tm-card p-6 lg:col-span-6">
              <div className="mb-4 flex items-center justify-between gap-2">
                <h3 className="font-display text-base font-bold text-navy-900 dark:text-white">Speed & Practice Activity</h3>
                <div className="flex rounded-lg border border-slate-200 p-0.5 text-xs dark:border-navy-700">
                  <button
                    onClick={() => setRange('weekly')}
                    className={`rounded-md px-2.5 py-1 font-semibold ${range === 'weekly' ? 'bg-brand-purple text-white' : 'text-slate-500'}`}
                  >
                    Weekly
                  </button>
                  <button
                    onClick={() => setRange('monthly')}
                    className={`rounded-md px-2.5 py-1 font-semibold ${range === 'monthly' ? 'bg-brand-purple text-white' : 'text-slate-500'}`}
                  >
                    Monthly
                  </button>
                </div>
              </div>

              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={graphData} margin={{ top: 6, right: 8, left: -18, bottom: 0 }}>
                    <defs>
                      <linearGradient id="wpmFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#7c3aed" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#7c3aed" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                    <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#94a3b8' }} />
                    <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0b1533', borderColor: '#2d4b8c', borderRadius: 12, color: '#fff', fontSize: 12 }}
                    />
                    <Area type="monotone" dataKey="wpm" name="Avg WPM" stroke="#7c3aed" strokeWidth={2.5} fill="url(#wpmFill)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="tm-card flex flex-col justify-between p-6 lg:col-span-3">
              <div>
                <span className="tm-pill bg-brand-purple/10 text-brand-purple dark:bg-brand-violet/20 dark:text-brand-violet">
                  <Sparkles className="h-3 w-3" /> Recommended Next
                </span>
                {data.nextLesson ? (
                  <>
                    <h4 className="mt-3 font-display text-base font-bold text-navy-900 dark:text-white">{data.nextLesson.title}</h4>
                    <p className="mt-1 text-xs text-slate-500">
                      {data.nextLesson.category} · {data.nextLesson.difficulty}
                    </p>
                    <p className="mt-2 font-mono text-xs text-slate-600 dark:text-slate-300">
                      Target: {data.nextLesson.targetWpm} WPM / {data.nextLesson.targetAccuracy}%
                    </p>
                  </>
                ) : (
                  <p className="mt-3 text-sm text-slate-500">All lessons completed! Take a certification exam.</p>
                )}
              </div>
              <Link
                to={data.nextLesson ? `/practice?lesson=${data.nextLesson.id}` : '/certificates'}
                className="tm-btn-primary mt-5 w-full"
              >
                Start Now <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Dedicated Accuracy % Chart */}
          <div className="tm-card p-6">
            <div className="mb-4 flex items-center justify-between gap-2">
              <h3 className="font-display text-base font-bold text-navy-900 dark:text-white">
                Accuracy Trend ({range === 'weekly' ? 'Last 7 Days' : 'Last 30 Days'})
              </h3>
              <span className="tm-pill bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                Avg {data.summary.avgAccuracy}%
              </span>
            </div>
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={graphData} margin={{ top: 6, right: 8, left: -18, bottom: 0 }}>
                  <defs>
                    <linearGradient id="accFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.32} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                  <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#94a3b8' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#94a3b8' }} unit="%" />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0b1533', borderColor: '#2d4b8c', borderRadius: 12, color: '#fff', fontSize: 12 }}
                  />
                  <Area type="monotone" dataKey="accuracy" name="Accuracy %" stroke="#10b981" strokeWidth={2.5} fill="url(#accFill)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Recent Results & Achievements */}
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="tm-card p-6 lg:col-span-7">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="font-display text-base font-bold text-navy-900 dark:text-white">Recent Test Results</h3>
                <Link to="/tests" className="text-xs font-semibold text-brand-purple hover:underline">New Test →</Link>
              </div>
              {data.recentResults.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">No recorded typing results yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-100 uppercase tracking-wider text-slate-400 dark:border-navy-800">
                      <tr>
                        <th className="py-2 pr-3">Date</th>
                        <th className="py-2 pr-3">Category</th>
                        <th className="py-2 pr-3">WPM</th>
                        <th className="py-2 pr-3">Accuracy</th>
                        <th className="py-2">Time</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-navy-800">
                      {data.recentResults.map((r) => (
                        <tr key={r.id}>
                          <td className="py-2.5 pr-3 text-slate-500">{new Date(r.createdAt).toLocaleDateString()}</td>
                          <td className="py-2.5 pr-3 font-medium">{r.category}</td>
                          <td className="py-2.5 pr-3 font-mono font-bold text-brand-purple dark:text-brand-violet">{r.netWpm}</td>
                          <td className="py-2.5 pr-3 font-mono text-emerald-600 dark:text-emerald-400">{r.accuracy}%</td>
                          <td className="py-2.5 font-mono text-slate-500">{r.durationSeconds}s</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="tm-card p-6 lg:col-span-5">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="flex items-center gap-2 font-display text-base font-bold text-navy-900 dark:text-white">
                  <Award className="h-5 w-5 text-brand-gold" /> Earned Achievements
                </h3>
                <span className="text-xs font-mono text-slate-500">
                  {data.achievements.unlocked.length}/{data.achievements.totalCount}
                </span>
              </div>
              {data.achievements.unlocked.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">
                  Complete your first lesson or test to unlock your first badge!
                </p>
              ) : (
                <div className="space-y-2">
                  {data.achievements.unlocked.slice(0, 6).map((a) => (
                    <div key={a.id} className="flex items-center justify-between rounded-xl border border-slate-100 px-3 py-2 dark:border-navy-800">
                      <div>
                        <p className="text-xs font-bold text-navy-900 dark:text-white">{a.title}</p>
                        <p className="text-[11px] text-slate-500">{a.description}</p>
                      </div>
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                        +{a.xpReward} XP
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {tab === 'ai' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <div className="tm-card p-6">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="flex items-center gap-2 font-display text-lg font-bold text-navy-900 dark:text-white">
                  <Brain className="h-5 w-5 text-brand-purple" /> Personalized Daily Practice Plan
                </h3>
                <span className="tm-pill bg-brand-purple/10 text-brand-purple">
                  Adaptive Tier: {data.aiCoach.recommendedDifficulty}
                </span>
              </div>
              <div className="space-y-3">
                {data.aiCoach.dailyPlan.map((item) => (
                  <Link
                    key={item.step}
                    to={item.link}
                    className="flex items-start justify-between gap-4 rounded-2xl border border-slate-200 p-4 transition hover:border-brand-purple/50 dark:border-navy-700"
                  >
                    <div className="flex items-start gap-3">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-purple text-xs font-bold text-white">
                        {item.step}
                      </span>
                      <div>
                        <p className="text-sm font-bold text-navy-900 dark:text-white">{item.title}</p>
                        <p className="mt-0.5 text-xs text-slate-500">{item.description}</p>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 font-mono text-[11px] font-semibold text-slate-600 dark:bg-navy-800 dark:text-slate-300">
                      {item.duration}
                    </span>
                  </Link>
                ))}
              </div>
            </div>

            <div className="tm-card p-6">
              <h3 className="mb-3 font-display text-base font-bold text-navy-900 dark:text-white">AI Improvement Insights</h3>
              <ul className="space-y-2.5 text-sm text-slate-700 dark:text-slate-300">
                {data.aiCoach.suggestions.map((s, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 rounded-xl bg-slate-50 p-3 dark:bg-navy-950">
                    <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-brand-purple" />
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="tm-card h-fit p-6 lg:col-span-5">
            <h3 className="mb-1 font-display text-base font-bold text-navy-900 dark:text-white">Frequently Mistyped Keys</h3>
            <p className="mb-4 text-xs text-slate-500">Tracked automatically from your completed lessons and tests.</p>
            {data.aiCoach.weakKeys.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">No keystroke error patterns logged yet. Complete a practice lesson to generate your profile.</p>
            ) : (
              <div className="space-y-3">
                {data.aiCoach.weakKeys.map((wk) => (
                  <div key={wk.key} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-2 font-semibold">
                        <kbd className="rounded-md border border-slate-300 bg-slate-100 px-2 py-0.5 font-mono text-sm uppercase dark:border-navy-600 dark:bg-navy-800">
                          {wk.key}
                        </kbd>
                        <span className="text-slate-500">{wk.errorCount} misses / {wk.hitCount} hits</span>
                      </span>
                      <span className="font-mono font-bold text-rose-500">{wk.errorRate}% err</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-navy-800">
                      <div className="h-full rounded-full bg-gradient-to-r from-amber-500 to-rose-500" style={{ width: `${Math.min(100, wk.errorRate * 2)}%` }} />
                    </div>
                  </div>
                ))}
                <Link to="/practice?tab=words" className="tm-btn-primary mt-4 w-full">
                  Generate Weak-Key Drill
                </Link>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'profile' && (
        <form onSubmit={saveProfile} className="tm-card grid gap-6 p-6 md:grid-cols-2">
          <div className="space-y-4">
            <h3 className="font-display text-lg font-bold text-navy-900 dark:text-white">Profile Details</h3>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-500">Full Name (used on certificates)</label>
              <input value={fullName} onChange={(e) => setFullName(e.target.value)} className="tm-input" required />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-500">Bio</label>
              <textarea rows={3} value={bio} onChange={(e) => setBio(e.target.value)} className="tm-input" placeholder="Tell others about your typing goals..." />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-500">Keyboard Layout</label>
                <select value={layout} onChange={(e) => setLayout(e.target.value as KeyboardLayoutId)} className="tm-input">
                  <option value="QWERTY">QWERTY</option>
                  <option value="DVORAK">Dvorak</option>
                  <option value="COLEMAK">Colemak</option>
                  <option value="AZERTY">AZERTY</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-500">Typing Arena Theme</label>
                <select value={typingThemeLocal} onChange={(e) => setTypingThemeLocal(e.target.value)} className="tm-input">
                  {TYPING_THEMES.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="font-display text-lg font-bold text-navy-900 dark:text-white">Preferences & Accessibility</h3>
            <label className="flex items-center justify-between rounded-xl border border-slate-200 p-3 text-sm dark:border-navy-700">
              <span>Typing Sound Effects</span>
              <input type="checkbox" checked={soundLocal} onChange={(e) => setSoundLocal(e.target.checked)} className="h-4 w-4 accent-brand-purple" />
            </label>
            <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 text-sm dark:border-navy-700">
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={dailyReminder} onChange={(e) => setDailyReminder(e.target.checked)} className="h-4 w-4 accent-brand-purple" />
                Daily Practice Reminder
              </label>
              <input type="time" value={reminderTime} onChange={(e) => setReminderTime(e.target.value)} className="rounded-lg border border-slate-200 px-2 py-1 text-xs dark:border-navy-700 dark:bg-navy-950" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-500">Typing Text Size</label>
              <select value={fontSize} onChange={(e) => setFontSize(e.target.value as 'normal' | 'large' | 'xlarge')} className="tm-input">
                <option value="normal">Standard</option>
                <option value="large">Large</option>
                <option value="xlarge">Extra Large</option>
              </select>
            </div>
            <div className="flex flex-wrap gap-4 text-xs font-medium">
              <label className="flex items-center gap-2"><input type="checkbox" checked={highContrast} onChange={(e) => setHighContrast(e.target.checked)} className="accent-brand-purple" /> High Contrast</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={dyslexiaFont} onChange={(e) => setDyslexiaFont(e.target.checked)} className="accent-brand-purple" /> Dyslexia-Friendly Spacing</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={reducedMotion} onChange={(e) => setReducedMotion(e.target.checked)} className="accent-brand-purple" /> Reduced Motion</label>
            </div>
            <button type="submit" disabled={saving} className="tm-btn-primary w-full">
              {saving ? 'Saving...' : 'Save Preferences'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
