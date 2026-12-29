import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Lock, Unlock } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';

interface RoadmapItem {
  id: string;
  level: number;
  title: string;
  subtitle: string;
  description: string;
  requiredLessons: number;
  requiredWpm: number;
  requiredAccuracy: number;
  badgeColor: string;
  unlocked: boolean;
  completedCount: number;
  totalLessons: number;
  lessons: Array<{
    id: string;
    title: string;
    category: string;
    targetWpm: number;
    targetAccuracy: number;
    completed: boolean;
  }>;
}

export function RoadmapPage() {
  const { user } = useAuth();
  const [levels, setLevels] = useState<RoadmapItem[]>([]);
  const [metrics, setMetrics] = useState<{ completedLessons: number; maxWpm: number; maxAccuracy: number } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api<{ roadmap: RoadmapItem[]; userMetrics: { completedLessons: number; maxWpm: number; maxAccuracy: number } | null }>('/lessons/roadmap')
      .then((res) => {
        setLevels(res.roadmap);
        setMetrics(res.userMetrics);
      })
      .finally(() => setLoading(false));
  }, [user?.id]);

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-navy-900 dark:text-white">
            Beginner-to-Pro Learning Roadmap
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Progress from Level 1 to Level 10 by completing lessons and meeting each speed and accuracy milestone.
          </p>
        </div>

        {metrics ? (
          <div className="flex flex-wrap gap-3 text-xs">
            <div className="tm-card px-4 py-2">
              <span className="text-slate-500">Lessons Done</span>
              <p className="font-mono text-base font-bold text-brand-purple dark:text-brand-violet">{metrics.completedLessons}</p>
            </div>
            <div className="tm-card px-4 py-2">
              <span className="text-slate-500">Peak WPM</span>
              <p className="font-mono text-base font-bold text-navy-900 dark:text-white">{metrics.maxWpm}</p>
            </div>
            <div className="tm-card px-4 py-2">
              <span className="text-slate-500">Best Accuracy</span>
              <p className="font-mono text-base font-bold text-emerald-600 dark:text-emerald-400">{metrics.maxAccuracy}%</p>
            </div>
          </div>
        ) : (
          <Link to="/register" className="tm-btn-primary">Sign Up to Unlock Levels</Link>
        )}
      </div>

      {loading ? (
        <div className="flex h-48 items-center justify-center">
          <div className="h-9 w-9 animate-spin rounded-full border-4 border-brand-purple/20 border-t-brand-purple" />
        </div>
      ) : (
        <div className="space-y-4">
          {levels.map((lvl) => {
            const pct = lvl.totalLessons > 0 ? Math.round((lvl.completedCount / lvl.totalLessons) * 100) : 0;
            return (
              <div
                key={lvl.id}
                className={`tm-card overflow-hidden p-5 sm:p-6 ${
                  lvl.unlocked ? '' : 'opacity-80'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <div
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl font-display text-lg font-extrabold text-white shadow-md"
                      style={{ backgroundColor: lvl.badgeColor }}
                    >
                      {lvl.level}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-display text-lg font-bold text-navy-900 dark:text-white">{lvl.title}</h2>
                        <span
                          className={`tm-pill ${
                            lvl.unlocked
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : 'bg-slate-100 text-slate-500 dark:bg-navy-800 dark:text-slate-400'
                          }`}
                        >
                          {lvl.unlocked ? <><Unlock className="h-3 w-3" /> Unlocked</> : <><Lock className="h-3 w-3" /> Locked</>}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-brand-purple dark:text-brand-violet">{lvl.subtitle}</p>
                      <p className="mt-1 max-w-2xl text-sm text-slate-600 dark:text-slate-400">{lvl.description}</p>
                    </div>
                  </div>

                  <div className="text-right text-xs">
                    <p className="font-semibold text-slate-500">Unlock Criteria</p>
                    <p className="mt-0.5 font-mono text-navy-900 dark:text-slate-200">
                      {lvl.requiredLessons} lessons · {lvl.requiredWpm} WPM · {lvl.requiredAccuracy}% acc
                    </p>
                  </div>
                </div>

                {/* Progress bar */}
                {lvl.totalLessons > 0 && (
                  <div className="mt-4">
                    <div className="mb-1 flex justify-between text-xs text-slate-500">
                      <span>{lvl.completedCount} / {lvl.totalLessons} lessons completed</span>
                      <span className="font-mono font-semibold">{pct}%</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-navy-800">
                      <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: lvl.badgeColor }} />
                    </div>
                  </div>
                )}

                {lvl.lessons.length > 0 && (
                  <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {lvl.lessons.map((lesson) => (
                      <Link
                        key={lesson.id}
                        to={lvl.unlocked ? `/practice?lesson=${lesson.id}` : '/roadmap'}
                        className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-xs transition ${
                          lesson.completed
                            ? 'border-emerald-200 bg-emerald-50/70 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200'
                            : lvl.unlocked
                              ? 'border-slate-200 hover:border-brand-purple/50 dark:border-navy-700'
                              : 'pointer-events-none border-slate-100 text-slate-400 dark:border-navy-800'
                        }`}
                      >
                        <span className="truncate font-semibold">{lesson.title}</span>
                        {lesson.completed ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                        ) : (
                          <ArrowRight className="h-3.5 w-3.5 shrink-0 opacity-60" />
                        )}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
