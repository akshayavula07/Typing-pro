import { useCallback, useEffect, useState } from 'react';
import { Car, CloudRain, Crosshair, Puzzle, Shield, Trophy, Type, Users, Volume2, VolumeX, Zap } from 'lucide-react';
import { api } from '../lib/api';
import { GameConfig } from '../types';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import {
  AlphabetChallengeGame,
  GameEndPayload,
  SpeedChallengeGame,
  WordPuzzleGame,
  WordRainGame,
  WordShooterGame,
  WordSurvivalGame,
  TypingRacerGame,
} from '../components/games/SinglePlayerGames';
import { MultiplayerRace } from '../components/games/MultiplayerRace';

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  CloudRain,
  Car,
  Crosshair,
  Zap,
  Shield,
  Type,
  Puzzle,
  Users,
};

interface LeaderboardRow {
  rank: number;
  username: string;
  difficulty: string;
  score: number;
  wpm: number;
  accuracy: number;
}

export function GamesPage() {
  const { user } = useAuth();
  const { soundEnabled, setSoundEnabled, soundVolume, setSoundVolume } = useTheme();
  const { showToast } = useToast();

  const [games, setGames] = useState<GameConfig[]>([]);
  const [selectedSlug, setSelectedSlug] = useState('word-rain');
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [leaderboard, setLeaderboard] = useState<LeaderboardRow[]>([]);
  const [lastScore, setLastScore] = useState<GameEndPayload | null>(null);

  useEffect(() => {
    api<{ games: GameConfig[] }>('/games')
      .then((res) => {
        setGames(res.games);
        if (res.games.length && !res.games.find((g) => g.slug === selectedSlug)) {
          setSelectedSlug(res.games[0].slug);
        }
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadLeaderboard = useCallback(async (slug: string) => {
    try {
      const res = await api<{ leaderboard: LeaderboardRow[] }>(`/games/${slug}/leaderboard`);
      setLeaderboard(res.leaderboard);
    } catch {
      setLeaderboard([]);
    }
  }, []);

  useEffect(() => {
    loadLeaderboard(selectedSlug);
  }, [selectedSlug, loadLeaderboard]);

  const handleFinish = useCallback(
    async (payload: GameEndPayload) => {
      setLastScore(payload);
      if (!user) {
        showToast(`Game over! Score: ${payload.score}. Log in to save scores to leaderboards!`, 'info');
        return;
      }
      try {
        const res = await api<{ xpEarned: number; newAchievements: string[] }>('/games/score', {
          method: 'POST',
          body: JSON.stringify({ gameSlug: selectedSlug, difficulty, ...payload }),
        });
        showToast(`Score saved (${payload.score})! +${res.xpEarned} XP`, 'success');
        res.newAchievements.forEach((a) => showToast(`Achievement unlocked: ${a}`, 'success'));
        loadLeaderboard(selectedSlug);
      } catch (err) {
        showToast((err as Error).message, 'error');
      }
    },
    [user, selectedSlug, difficulty, showToast, loadLeaderboard],
  );

  const activeGame = games.find((g) => g.slug === selectedSlug);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-navy-900 dark:text-white">Interactive Typing Games</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Eight playable games with difficulty tiers, mute & volume controls, XP rewards, and live leaderboards.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Audio Mute & Volume Controls */}
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 dark:border-navy-700 dark:bg-navy-900">
            <button
              onClick={() => setSoundEnabled(!soundEnabled)}
              className="text-slate-600 transition hover:text-brand-purple dark:text-slate-300"
              aria-label={soundEnabled ? 'Mute sounds' : 'Unmute sounds'}
              title={soundEnabled ? 'Mute' : 'Unmute'}
            >
              {soundEnabled && soundVolume > 0 ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4 opacity-60" />}
            </button>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={soundEnabled ? soundVolume : 0}
              onChange={(e) => {
                const v = Number(e.target.value);
                setSoundVolume(v);
                if (v > 0 && !soundEnabled) setSoundEnabled(true);
              }}
              aria-label="Game sound volume"
              className="h-1.5 w-20 cursor-pointer accent-brand-purple"
            />
            <span className="w-8 text-right font-mono text-[10px] font-semibold text-slate-500">
              {soundEnabled ? `${Math.round(soundVolume * 100)}%` : 'OFF'}
            </span>
          </div>

          {selectedSlug !== 'multiplayer-race' && (
            <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white p-1 dark:border-navy-700 dark:bg-navy-900">
              {(['easy', 'medium', 'hard'] as const).map((d) => (
                <button
                  key={d}
                  onClick={() => setDifficulty(d)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold capitalize transition ${
                    difficulty === d ? 'bg-brand-purple text-white' : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-navy-800'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Game Selector Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {games.map((g) => {
          const Icon = ICON_MAP[g.icon] || Zap;
          const active = g.slug === selectedSlug;
          return (
            <button
              key={g.slug}
              onClick={() => {
                setSelectedSlug(g.slug);
                setLastScore(null);
              }}
              className={`tm-card flex flex-col items-center gap-2 p-3 text-center transition ${
                active
                  ? '!border-brand-purple bg-gradient-to-br from-navy-800 to-brand-purple text-white shadow-glow'
                  : 'hover:border-brand-purple/40'
              }`}
            >
              <Icon className={`h-5 w-5 ${active ? 'text-white' : 'text-brand-purple dark:text-brand-violet'}`} />
              <span className="text-xs font-bold leading-tight">{g.name}</span>
            </button>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Arena */}
        <div className="tm-card space-y-4 p-5 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-navy-800">
            <div>
              <h2 className="font-display text-xl font-bold text-navy-900 dark:text-white">{activeGame?.name || 'Game Arena'}</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">{activeGame?.description}</p>
            </div>
            {lastScore && (
              <span className="tm-pill bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                Last Score: {lastScore.score}
              </span>
            )}
          </div>

          {selectedSlug === 'word-rain' && <WordRainGame key={`wr-${difficulty}`} difficulty={difficulty} onFinish={handleFinish} />}
          {selectedSlug === 'typing-racer' && <TypingRacerGame key={`tr-${difficulty}`} difficulty={difficulty} onFinish={handleFinish} />}
          {selectedSlug === 'word-shooter' && <WordShooterGame key={`ws-${difficulty}`} difficulty={difficulty} onFinish={handleFinish} />}
          {selectedSlug === 'speed-challenge' && <SpeedChallengeGame key={`sc-${difficulty}`} difficulty={difficulty} onFinish={handleFinish} />}
          {selectedSlug === 'word-survival' && <WordSurvivalGame key={`sv-${difficulty}`} difficulty={difficulty} onFinish={handleFinish} />}
          {selectedSlug === 'alphabet-challenge' && <AlphabetChallengeGame key={`ac-${difficulty}`} difficulty={difficulty} onFinish={handleFinish} />}
          {selectedSlug === 'word-puzzle' && <WordPuzzleGame key={`wp-${difficulty}`} difficulty={difficulty} onFinish={handleFinish} />}
          {selectedSlug === 'multiplayer-race' && <MultiplayerRace />}
        </div>

        {/* Game Leaderboard */}
        <aside className="tm-card h-fit p-5 lg:col-span-4">
          <div className="mb-4 flex items-center gap-2">
            <Trophy className="h-5 w-5 text-brand-gold" />
            <h3 className="font-display text-base font-bold text-navy-900 dark:text-white">Game Leaderboard</h3>
          </div>
          {leaderboard.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-500">
              No scores recorded for this game yet. Be the first on the board!
            </p>
          ) : (
            <div className="space-y-2">
              {leaderboard.slice(0, 12).map((row) => (
                <div
                  key={`${row.rank}-${row.username}-${row.score}`}
                  className="flex items-center justify-between rounded-xl border border-slate-100 px-3 py-2 text-xs dark:border-navy-800"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`inline-flex h-6 w-6 items-center justify-center rounded-lg font-mono font-bold ${
                        row.rank === 1
                          ? 'bg-brand-gold/25 text-amber-600 dark:text-brand-gold'
                          : 'bg-slate-100 text-slate-600 dark:bg-navy-800 dark:text-slate-300'
                      }`}
                    >
                      {row.rank}
                    </span>
                    <div>
                      <p className="font-semibold text-navy-900 dark:text-white">{row.username}</p>
                      <p className="capitalize text-[10px] text-slate-400">{row.difficulty} · {row.wpm} WPM</p>
                    </div>
                  </div>
                  <span className="font-mono font-bold text-brand-purple dark:text-brand-violet">{row.score}</span>
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
