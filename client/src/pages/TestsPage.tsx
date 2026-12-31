import { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { AlertCircle, Clock, Download, Info, RotateCcw, Trophy } from 'lucide-react';
import { api } from '../lib/api';
import { TimelinePoint, TypingStats } from '../types';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { TypingEngine, TypingCompletePayload } from '../components/TypingEngine';
import { PerformanceChart } from '../components/PerformanceChart';
import { downloadCsvReport } from '../lib/typing';

const DURATIONS = [
  { label: '15s', seconds: 15 },
  { label: '30s', seconds: 30 },
  { label: '1m', seconds: 60 },
  { label: '2m', seconds: 120 },
  { label: '3m', seconds: 180 },
  { label: '5m', seconds: 300 },
  { label: '10m', seconds: 600 },
];

interface HistoryItem {
  id: string;
  category: string;
  durationSeconds: number;
  grossWpm: number;
  netWpm: number;
  cpm: number;
  accuracy: number;
  consistency: number;
  totalErrors: number;
  createdAt: string;
}

export function TestsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [params] = useSearchParams();

  const [duration, setDuration] = useState(60);
  const [customMin, setCustomMin] = useState('');
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [targetText, setTargetText] = useState('');
  const [loading, setLoading] = useState(false);
  const [runKey, setRunKey] = useState(0);
  const [personalBest, setPersonalBest] = useState<number>(0);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [report, setReport] = useState<{
    stats: TypingStats;
    timeline: TimelinePoint[];
    isNewBest?: boolean;
    isFlagged?: boolean;
    xpEarned?: number;
    newAchievements?: string[];
  } | null>(null);

  const fetchPersonalData = async () => {
    if (!user) return;
    try {
      const h = await api<{ results: HistoryItem[]; personalBestWpm: number }>('/tests/history?limit=25');
      setHistory(h.results);
      setPersonalBest(h.personalBestWpm);
    } catch {
      // ignore
    }
  };

  const startSession = async (secs: number, category = 'TIMED_TEST', forcedText?: string) => {
    setLoading(true);
    setReport(null);
    try {
      const res = await api<{ sessionId: string; durationSeconds: number; targetText: string }>('/tests/session', {
        method: 'POST',
        body: JSON.stringify({ durationSeconds: secs, category, customText: forcedText }),
      });
      setSessionId(res.sessionId);
      setTargetText(res.targetText);
      setDuration(res.durationSeconds);
      setRunKey((k) => k + 1);
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const mode = params.get('mode');
    if (mode === 'daily') {
      api<{ challenge: { content: string } }>('/leaderboard/daily-challenge')
        .then((res) => startSession(60, 'DAILY_CHALLENGE', res.challenge.content))
        .catch(() => startSession(60));
    } else {
      startSession(60);
    }
    fetchPersonalData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const applyCustomTimer = () => {
    const mins = Number(customMin);
    if (!Number.isFinite(mins) || mins < 0.25 || mins > 30) {
      showToast('Enter a custom duration between 0.25 and 30 minutes.', 'error');
      return;
    }
    startSession(Math.round(mins * 60));
  };

  const handleComplete = async (payload: TypingCompletePayload) => {
    if (!sessionId) return;
    try {
      const res = await api<{
        stats: TypingStats;
        timeline: TimelinePoint[];
        isNewBest: boolean;
        isFlagged: boolean;
        xpEarned: number;
        newAchievements: string[];
      }>('/tests/submit', {
        method: 'POST',
        body: JSON.stringify({
          sessionId,
          typedText: payload.typedText,
          durationSeconds: payload.durationSeconds,
          totalErrors: payload.totalErrors,
          timeline: payload.timeline,
          keystrokeIntervals: payload.keystrokeIntervals,
          category: params.get('mode') === 'daily' ? 'DAILY_CHALLENGE' : 'TIMED_TEST',
        }),
      });
      setReport(res);
      if (res.isFlagged) {
        showToast('Unusual typing telemetry detected; result flagged for review.', 'error');
      } else if (res.isNewBest) {
        showToast(`New Personal Best: ${res.stats.netWpm} WPM!`, 'success');
      } else if (user) {
        showToast(`Test saved! +${res.xpEarned} XP`, 'success');
      }
      res.newAchievements?.forEach((a) => showToast(`Achievement unlocked: ${a}`, 'success'));
      fetchPersonalData();
    } catch (err) {
      showToast((err as Error).message, 'error');
      setReport({ stats: payload.stats, timeline: payload.timeline });
    }
  };

  const exportHistory = () => {
    downloadCsvReport(
      'typing-master-report.csv',
      history.map((h) => ({
        date: new Date(h.createdAt).toISOString(),
        category: h.category,
        durationSeconds: h.durationSeconds,
        netWpm: h.netWpm,
        grossWpm: h.grossWpm,
        cpm: h.cpm,
        accuracy: h.accuracy,
        consistency: h.consistency,
        errors: h.totalErrors,
      })),
    );
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-navy-900 dark:text-white">Timer-Based Typing Test</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Standard 5-characters-per-word calculation verified on the server.
          </p>
        </div>

        {/* Duration selector */}
        <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-slate-200 bg-white p-1.5 dark:border-navy-700 dark:bg-navy-900">
          <Clock className="ml-2 mr-1 h-4 w-4 text-slate-400" />
          {DURATIONS.map((d) => (
            <button
              key={d.seconds}
              onClick={() => startSession(d.seconds)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                duration === d.seconds
                  ? 'bg-gradient-to-r from-navy-700 to-brand-purple text-white shadow'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-navy-800'
              }`}
            >
              {d.label}
            </button>
          ))}
          <div className="flex items-center gap-1 pl-2">
            <input
              type="number"
              step="0.5"
              min="0.25"
              max="30"
              value={customMin}
              onChange={(e) => setCustomMin(e.target.value)}
              placeholder="min"
              className="w-16 rounded-lg border border-slate-200 px-2 py-1 text-xs dark:border-navy-700 dark:bg-navy-950"
            />
            <button onClick={applyCustomTimer} className="rounded-lg bg-navy-800 px-2.5 py-1 text-xs font-semibold text-white hover:bg-brand-purple">
              Set
            </button>
          </div>
        </div>
      </div>

      {/* Typing test workspace or Detailed Performance Report */}
      {loading ? (
        <div className="tm-card flex h-56 items-center justify-center">
          <div className="h-9 w-9 animate-spin rounded-full border-4 border-brand-purple/20 border-t-brand-purple" />
        </div>
      ) : report ? (
        <div className="space-y-6">
          <div className="rounded-3xl border border-navy-800 bg-[#0b1533] p-6 text-white shadow-2xl sm:p-8">
            <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-purple/25 px-3 py-1 text-xs font-semibold text-violet-200">
                  Performance Report
                </span>
                <h2 className="mt-2 font-display text-2xl font-bold">
                  {report.isNewBest ? 'New Personal Best!' : 'Test Complete'}
                </h2>
              </div>
              <div className="flex gap-2">
                <button onClick={() => startSession(duration)} className="inline-flex items-center gap-2 rounded-xl bg-brand-purple px-4 py-2.5 text-sm font-bold text-white hover:brightness-110">
                  <RotateCcw className="h-4 w-4" /> Take Another Test
                </button>
                {!user && (
                  <Link to="/register" className="rounded-xl border border-white/25 px-4 py-2.5 text-sm font-semibold hover:bg-white/10">
                    Sign Up to Save
                  </Link>
                )}
              </div>
            </div>

            {report.isFlagged && (
              <div className="mb-5 flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-3 text-sm text-rose-200">
                <AlertCircle className="h-4 w-4 shrink-0" />
                Anti-cheating telemetry flagged this run for manual review.
              </div>
            )}

            <div className="grid gap-6 lg:grid-cols-12">
              <div className="flex flex-col justify-center gap-4 lg:col-span-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">Net WPM</p>
                  <p className="font-mono text-5xl font-extrabold text-brand-violet">{report.stats.netWpm}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">Accuracy</p>
                  <p className="font-mono text-4xl font-extrabold text-emerald-400">{report.stats.accuracy}%</p>
                </div>
                {report.isNewBest && (
                  <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-brand-gold/20 px-3 py-1 text-xs font-bold text-brand-gold">
                    <Trophy className="h-3.5 w-3.5" /> Personal Record!
                  </span>
                )}
              </div>
              <div className="lg:col-span-9">
                <PerformanceChart data={report.timeline} height={220} />
              </div>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3 border-t border-white/10 pt-5 sm:grid-cols-5">
              {[
                { label: 'Gross WPM', val: report.stats.grossWpm },
                { label: 'CPM', val: report.stats.cpm },
                { label: 'Consistency', val: `${report.stats.consistency}%` },
                { label: 'Correct / Incorrect', val: `${report.stats.correctChars} / ${report.stats.incorrectChars}` },
                { label: 'Total Errors', val: report.stats.totalErrors },
              ].map((m) => (
                <div key={m.label} className="rounded-xl border border-white/10 bg-white/5 px-3 py-2.5">
                  <p className="text-[10px] uppercase tracking-wider text-slate-400">{m.label}</p>
                  <p className="font-mono text-lg font-bold">{m.val}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        targetText && (
          <TypingEngine
            key={`${sessionId}-${runKey}`}
            targetText={targetText}
            durationSeconds={duration}
            personalBest={personalBest}
            disableCopyPaste
            onAntiCheatEvent={(evt) => {
              if (evt === 'PASTE_ATTEMPT') {
                showToast('Copy & paste is disabled during timed typing tests.', 'error');
              }
            }}
            onComplete={handleComplete}
            onReset={() => startSession(duration)}
          />
        )
      )}

      {/* Formula Definitions */}
      <div className="tm-card grid gap-4 p-5 md:grid-cols-3">
        <div className="flex items-start gap-3">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-purple" />
          <div className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            <strong className="text-navy-900 dark:text-white">Gross WPM:</strong>{' '}
            <code>(Total Characters ÷ 5) ÷ Minutes</code>. Measures raw typing pace before error penalties.
          </div>
        </div>
        <div className="flex items-start gap-3">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
          <div className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            <strong className="text-navy-900 dark:text-white">Net WPM:</strong>{' '}
            <code>(Correct Characters ÷ 5) ÷ Minutes</code>. Reflects effective error-adjusted typing speed.
          </div>
        </div>
        <div className="flex items-start gap-3">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-500" />
          <div className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            <strong className="text-navy-900 dark:text-white">Accuracy:</strong>{' '}
            <code>(Correct Keystrokes ÷ Total Keystrokes) × 100</code>. Uses standard 5 characters per word.
          </div>
        </div>
      </div>

      {/* Recent Test History */}
      {user && (
        <div className="tm-card p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-display text-lg font-bold text-navy-900 dark:text-white">Your Recent Test History</h3>
            {history.length > 0 && (
              <button onClick={exportHistory} className="tm-btn-secondary !py-1.5 text-xs">
                <Download className="h-3.5 w-3.5" /> Export CSV Report
              </button>
            )}
          </div>
          {history.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">No saved tests yet. Complete a timed test above to populate your history!</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500 dark:border-navy-700">
                  <tr>
                    <th className="py-2.5 pr-4">Date</th>
                    <th className="py-2.5 pr-4">Mode</th>
                    <th className="py-2.5 pr-4">Duration</th>
                    <th className="py-2.5 pr-4">Net WPM</th>
                    <th className="py-2.5 pr-4">Gross WPM</th>
                    <th className="py-2.5 pr-4">Accuracy</th>
                    <th className="py-2.5">Errors</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-navy-800">
                  {history.slice(0, 10).map((item) => (
                    <tr key={item.id}>
                      <td className="py-2.5 pr-4 text-xs text-slate-500">{new Date(item.createdAt).toLocaleString()}</td>
                      <td className="py-2.5 pr-4 text-xs font-medium">{item.category}</td>
                      <td className="py-2.5 pr-4 font-mono text-xs">{item.durationSeconds}s</td>
                      <td className="py-2.5 pr-4 font-mono font-bold text-brand-purple dark:text-brand-violet">{item.netWpm}</td>
                      <td className="py-2.5 pr-4 font-mono text-xs">{item.grossWpm}</td>
                      <td className="py-2.5 pr-4 font-mono text-emerald-600 dark:text-emerald-400">{item.accuracy}%</td>
                      <td className="py-2.5 font-mono text-xs text-rose-500">{item.totalErrors}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
