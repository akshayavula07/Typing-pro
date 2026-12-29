import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, Calendar, CheckCircle2, Flame, Trophy, UserPlus, Users } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

interface Entry {
  rank: number;
  userId: string;
  username: string;
  fullName: string;
  level: number;
  xp: number;
  netWpm: number;
  accuracy: number;
  durationSeconds: number;
}

interface Ach {
  id: string;
  title: string;
  description: string;
  category: string;
  xpReward: number;
  unlocked: boolean;
}

export function LeaderboardPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [period, setPeriod] = useState<'all' | 'daily' | 'weekly' | 'monthly'>('all');
  const [sortBy, setSortBy] = useState<'speed' | 'accuracy'>('speed');
  const [scope, setScope] = useState<'global' | 'friends'>('global');
  const [entries, setEntries] = useState<Entry[]>([]);
  const [achievements, setAchievements] = useState<Ach[]>([]);
  const [daily, setDaily] = useState<{ challenge: { title: string; description: string; targetWpm: number; targetAccuracy: number; xpReward: number }; attempt?: { completed: boolean; bestWpm: number } | null } | null>(null);
  const [friendUsername, setFriendUsername] = useState('');
  const [loading, setLoading] = useState(true);

  const loadBoard = async () => {
    setLoading(true);
    try {
      const res = await api<{ entries: Entry[] }>(`/leaderboard?period=${period}&sortBy=${sortBy}&scope=${scope}`);
      setEntries(res.entries);
    } catch (err) {
      showToast((err as Error).message, 'error');
      setEntries([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBoard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [period, sortBy, scope, user?.id]);

  useEffect(() => {
    api<{ achievements: Ach[] }>('/leaderboard/achievements')
      .then((res) => setAchievements(res.achievements))
      .catch(() => {});
    api<{ challenge: { title: string; description: string; targetWpm: number; targetAccuracy: number; xpReward: number }; attempt?: { completed: boolean; bestWpm: number } | null }>('/leaderboard/daily-challenge')
      .then((res) => setDaily(res))
      .catch(() => {});
  }, [user?.id]);

  const addFriend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      showToast('Log in to add friends.', 'info');
      return;
    }
    try {
      const res = await api<{ message: string }>('/leaderboard/friends', {
        method: 'POST',
        body: JSON.stringify({ username: friendUsername }),
      });
      showToast(res.message, 'success');
      setFriendUsername('');
      if (scope === 'friends') loadBoard();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-navy-900 dark:text-white">Leaderboards & Achievements</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Real rankings powered by verified user tests — zero fabricated entries.
          </p>
        </div>

        {/* Controls */}
        <div className="flex flex-wrap gap-2">
          <div className="flex rounded-xl border border-slate-200 bg-white p-1 text-xs dark:border-navy-700 dark:bg-navy-900">
            {(['global', 'friends'] as const).map((s) => (
              <button
                key={s}
                onClick={() => setScope(s)}
                className={`rounded-lg px-3 py-1.5 font-bold capitalize ${scope === s ? 'bg-brand-purple text-white' : 'text-slate-500'}`}
              >
                {s === 'friends' ? 'Friends' : 'Global'}
              </button>
            ))}
          </div>
          <div className="flex rounded-xl border border-slate-200 bg-white p-1 text-xs dark:border-navy-700 dark:bg-navy-900">
            {(['all', 'daily', 'weekly', 'monthly'] as const).map((p) => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={`rounded-lg px-3 py-1.5 font-bold capitalize ${period === p ? 'bg-navy-800 text-white dark:bg-brand-indigo' : 'text-slate-500'}`}
              >
                {p}
              </button>
            ))}
          </div>
          <div className="flex rounded-xl border border-slate-200 bg-white p-1 text-xs dark:border-navy-700 dark:bg-navy-900">
            {(['speed', 'accuracy'] as const).map((sb) => (
              <button
                key={sb}
                onClick={() => setSortBy(sb)}
                className={`rounded-lg px-3 py-1.5 font-bold capitalize ${sortBy === sb ? 'bg-emerald-600 text-white' : 'text-slate-500'}`}
              >
                By {sb}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Daily Challenge Banner */}
      {daily && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-gradient-to-r from-navy-900 via-brand-indigo to-brand-purple p-6 text-white shadow-xl">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15">
              <Calendar className="h-6 w-6 text-brand-gold" />
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-widest text-brand-gold">Daily Typing Challenge</span>
              <h2 className="font-display text-xl font-bold">{daily.challenge.title}</h2>
              <p className="mt-0.5 text-sm text-violet-100/90">{daily.challenge.description}</p>
              <p className="mt-1 font-mono text-xs text-violet-200">
                Goal: {daily.challenge.targetWpm}+ WPM · {daily.challenge.targetAccuracy}%+ Acc · Reward: +{daily.challenge.xpReward} XP
              </p>
            </div>
          </div>
          {daily.attempt?.completed ? (
            <span className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-bold text-white">
              <CheckCircle2 className="h-4 w-4" /> Completed Today!
            </span>
          ) : (
            <Link to="/tests?mode=daily" className="rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-navy-900 shadow hover:brightness-95">
              Accept Challenge
            </Link>
          )}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Rankings table */}
        <div className="tm-card p-6 lg:col-span-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h3 className="flex items-center gap-2 font-display text-lg font-bold text-navy-900 dark:text-white">
              <Trophy className="h-5 w-5 text-brand-gold" /> Rankings
            </h3>
            {user && (
              <form onSubmit={addFriend} className="flex gap-2">
                <input
                  value={friendUsername}
                  onChange={(e) => setFriendUsername(e.target.value)}
                  placeholder="Add friend username"
                  className="tm-input !w-44 !py-1.5 text-xs"
                />
                <button type="submit" className="tm-btn-secondary !px-3 !py-1.5 text-xs">
                  <UserPlus className="h-3.5 w-3.5" /> Add
                </button>
              </form>
            )}
          </div>

          {loading ? (
            <p className="py-10 text-center text-sm text-slate-400">Loading leaderboard...</p>
          ) : entries.length === 0 ? (
            <div className="py-12 text-center">
              <Users className="mx-auto mb-2 h-8 w-8 text-slate-300" />
              <p className="text-sm text-slate-500">No verified results in this view yet. Complete a timed test to claim #1!</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500 dark:border-navy-700">
                  <tr>
                    <th className="py-2.5 pr-4">#</th>
                    <th className="py-2.5 pr-4">Typist</th>
                    <th className="py-2.5 pr-4">Level</th>
                    <th className="py-2.5 pr-4">Net WPM</th>
                    <th className="py-2.5 pr-4">Accuracy</th>
                    <th className="py-2.5">XP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-navy-800">
                  {entries.map((e) => (
                    <tr key={e.userId} className={e.userId === user?.id ? 'bg-brand-purple/5 dark:bg-brand-violet/10' : ''}>
                      <td className="py-3 pr-4 font-mono font-bold">
                        <span className={e.rank <= 3 ? 'text-amber-500' : 'text-slate-400'}>{e.rank}</span>
                      </td>
                      <td className="py-3 pr-4">
                        <p className="font-semibold text-navy-900 dark:text-white">{e.fullName}</p>
                        <p className="text-xs text-slate-400">@{e.username}</p>
                      </td>
                      <td className="py-3 pr-4 font-mono text-xs">Lvl {e.level}</td>
                      <td className="py-3 pr-4 font-mono font-bold text-brand-purple dark:text-brand-violet">{e.netWpm}</td>
                      <td className="py-3 pr-4 font-mono text-emerald-600 dark:text-emerald-400">{e.accuracy}%</td>
                      <td className="py-3 font-mono text-xs text-amber-600 dark:text-amber-400">{e.xp} XP</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Achievements Catalog */}
        <aside className="tm-card p-6 lg:col-span-4">
          <h3 className="mb-4 flex items-center gap-2 font-display text-base font-bold text-navy-900 dark:text-white">
            <Award className="h-5 w-5 text-brand-purple" /> Achievement Badges
          </h3>
          <div className="max-h-[540px] space-y-2.5 overflow-y-auto pr-1">
            {achievements.map((a) => (
              <div
                key={a.id}
                className={`rounded-xl border p-3 text-xs transition ${
                  a.unlocked
                    ? 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-800 dark:bg-emerald-950/30'
                    : 'border-slate-100 opacity-75 dark:border-navy-800'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-bold text-navy-900 dark:text-white">{a.title}</p>
                    <p className="mt-0.5 text-slate-500 dark:text-slate-400">{a.description}</p>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                    <Flame className="h-2.5 w-2.5" /> {a.xpReward}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}
