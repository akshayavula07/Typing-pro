import { useEffect, useRef, useState } from 'react';
import { Car, Crosshair, Heart, Play, RotateCcw, Shield, Zap } from 'lucide-react';
import { PUZZLE_WORDS, WORD_BANKS } from '../../lib/wordBanks';
import { sound } from '../../lib/sound';

export interface GameEndPayload {
  score: number;
  levelReached: number;
  wpm: number;
  accuracy: number;
  durationSeconds: number;
}

type Diff = 'easy' | 'medium' | 'hard';

const pickWord = (diff: Diff) => {
  const bank = WORD_BANKS[diff];
  return bank[Math.floor(Math.random() * bank.length)];
};

/* ---------------- 1. WORD RAIN ---------------- */
export function WordRainGame({ difficulty, onFinish }: { difficulty: Diff; onFinish: (p: GameEndPayload) => void }) {
  interface Drop { id: number; text: string; x: number; y: number; speed: number; }
  const [running, setRunning] = useState(false);
  const [drops, setDrops] = useState<Drop[]>([]);
  const [input, setInput] = useState('');
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(5);
  const [level, setLevel] = useState(1);
  const [combo, setCombo] = useState(0);
  const [cleared, setCleared] = useState(0);
  const startRef = useRef(0);
  const idRef = useRef(1);
  const inputRef = useRef<HTMLInputElement>(null);

  const baseSpeed = difficulty === 'easy' ? 0.55 : difficulty === 'hard' ? 1.05 : 0.78;

  const start = () => {
    setDrops([]);
    setInput('');
    setScore(0);
    setLives(5);
    setLevel(1);
    setCombo(0);
    setCleared(0);
    startRef.current = Date.now();
    setRunning(true);
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  useEffect(() => {
    if (!running) return;
    const spawnMs = Math.max(900, (difficulty === 'easy' ? 2300 : difficulty === 'hard' ? 1400 : 1850) - level * 90);
    const spawner = setInterval(() => {
      setDrops((prev) => [
        ...prev,
        {
          id: idRef.current++,
          text: pickWord(difficulty),
          x: 8 + Math.random() * 76,
          y: 0,
          speed: baseSpeed + level * 0.08 + Math.random() * 0.18,
        },
      ]);
    }, spawnMs);

    const ticker = setInterval(() => {
      setDrops((prev) => {
        let missed = 0;
        const kept = prev
          .map((d) => ({ ...d, y: d.y + d.speed }))
          .filter((d) => {
            if (d.y >= 92) {
              missed++;
              return false;
            }
            return true;
          });
        if (missed > 0) {
          sound.playError();
          setCombo(0);
          setLives((l) => {
            const next = l - missed;
            if (next <= 0) {
              setRunning(false);
              const elapsed = Math.max(1, Math.round((Date.now() - startRef.current) / 1000));
              onFinish({
                score,
                levelReached: level,
                wpm: Math.round(((cleared * 5) / 5) / (elapsed / 60)),
                accuracy: Math.min(100, Math.round((cleared / Math.max(1, cleared + 5)) * 100)),
                durationSeconds: elapsed,
              });
              return 0;
            }
            return next;
          });
        }
        return kept;
      });
    }, 65);

    return () => {
      clearInterval(spawner);
      clearInterval(ticker);
    };
  }, [running, difficulty, level, baseSpeed, cleared, score, onFinish]);

  const handleChange = (val: string) => {
    setInput(val);
    const match = drops.find((d) => d.text.toLowerCase() === val.trim().toLowerCase());
    if (match) {
      sound.playLaser();
      setDrops((prev) => prev.filter((d) => d.id !== match.id));
      const nextCombo = combo + 1;
      const pts = match.text.length * 10 + nextCombo * 5;
      setCombo(nextCombo);
      setScore((s) => s + pts);
      setCleared((c) => {
        const nc = c + 1;
        if (nc % 8 === 0) setLevel((lv) => lv + 1);
        return nc;
      });
      setInput('');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-navy-900 px-4 py-3 text-sm text-white">
        <div className="flex gap-5 font-mono">
          <span>Score: <strong className="text-brand-violet">{score}</strong></span>
          <span>Lvl: <strong className="text-sky-400">{level}</strong></span>
          <span>Combo: <strong className="text-amber-400">{combo}x</strong></span>
        </div>
        <div className="flex items-center gap-1">
          {Array.from({ length: 5 }).map((_, i) => (
            <Heart key={i} className={`h-4 w-4 ${i < lives ? 'fill-rose-500 text-rose-500' : 'text-slate-600'}`} />
          ))}
        </div>
      </div>

      <div className="relative h-80 overflow-hidden rounded-2xl border border-navy-700 bg-gradient-to-b from-navy-950 via-[#101c42] to-[#1a143e]">
        {!running && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-navy-950/75 p-6 text-center text-white backdrop-blur-sm">
            <h3 className="font-display text-2xl font-bold">Word Rain</h3>
            <p className="mt-1 max-w-sm text-sm text-slate-300">Type each falling word before it hits the bottom floor.</p>
            <button onClick={start} className="tm-btn-primary mt-5">
              <Play className="h-4 w-4" /> Start Game
            </button>
          </div>
        )}
        {drops.map((d) => {
          const isMatchPrefix = input.length > 0 && d.text.toLowerCase().startsWith(input.toLowerCase());
          return (
            <div
              key={d.id}
              style={{ left: `${d.x}%`, top: `${d.y}%`, transform: 'translateX(-50%)' }}
              className={`absolute rounded-lg border px-2.5 py-1 font-mono text-sm font-bold shadow-lg transition-colors ${
                isMatchPrefix
                  ? 'border-brand-violet bg-brand-purple text-white shadow-brand-purple/50'
                  : 'border-sky-400/50 bg-navy-900/90 text-sky-200'
              }`}
            >
              {d.text}
            </div>
          );
        })}
        <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-rose-500 via-amber-500 to-rose-500" />
      </div>

      <input
        ref={inputRef}
        disabled={!running}
        value={input}
        onChange={(e) => handleChange(e.target.value)}
        placeholder={running ? 'Type falling words here...' : 'Press Start Game to play'}
        className="tm-input font-mono text-base"
      />
    </div>
  );
}

/* ---------------- 2. TYPING RACER ---------------- */
export function TypingRacerGame({ difficulty, onFinish }: { difficulty: Diff; onFinish: (p: GameEndPayload) => void }) {
  const [running, setRunning] = useState(false);
  const [words, setWords] = useState<string[]>([]);
  const [idx, setIdx] = useState(0);
  const [input, setInput] = useState('');
  const [bots, setBots] = useState([0, 0]);
  const [errors, setErrors] = useState(0);
  const startRef = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const totalWords = difficulty === 'easy' ? 14 : difficulty === 'hard' ? 24 : 18;
  const botSpeeds = difficulty === 'easy' ? [1.2, 0.9] : difficulty === 'hard' ? [2.8, 2.2] : [2.0, 1.5];

  const start = () => {
    setWords(Array.from({ length: totalWords }, () => pickWord(difficulty)));
    setIdx(0);
    setInput('');
    setBots([0, 0]);
    setErrors(0);
    startRef.current = Date.now();
    setRunning(true);
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => {
      setBots(([b1, b2]) => [
        Math.min(100, b1 + botSpeeds[0] * (0.7 + Math.random() * 0.6)),
        Math.min(100, b2 + botSpeeds[1] * (0.7 + Math.random() * 0.6)),
      ]);
    }, 500);
    return () => clearInterval(t);
  }, [running, botSpeeds]);

  const progress = words.length ? Math.round((idx / words.length) * 100) : 0;

  const handleInput = (val: string) => {
    if (!running) return;
    const target = words[idx] || '';
    if (val.length > input.length && !target.startsWith(val.trim())) {
      sound.playError();
      setErrors((e) => e + 1);
    } else {
      sound.playKey();
    }
    setInput(val);

    if (val.trim() === target && (val.endsWith(' ') || idx === words.length - 1)) {
      const nextIdx = idx + 1;
      setIdx(nextIdx);
      setInput('');
      if (nextIdx >= words.length) {
        setRunning(false);
        sound.playSuccess();
        const elapsed = Math.max(1, (Date.now() - startRef.current) / 1000);
        const chars = words.join(' ').length;
        const wpm = Math.round((chars / 5 / (elapsed / 60)) * 10) / 10;
        const acc = Math.round((chars / Math.max(chars, chars + errors)) * 1000) / 10;
        const placedFirst = bots[0] < 100 && bots[1] < 100;
        onFinish({
          score: Math.round(wpm * 12 + (placedFirst ? 300 : 100)),
          levelReached: placedFirst ? 3 : 1,
          wpm,
          accuracy: acc,
          durationSeconds: Math.round(elapsed),
        });
      }
    }
  };

  return (
    <div className="space-y-5">
      <div className="space-y-3 rounded-2xl border border-navy-700 bg-navy-950 p-5 text-white">
        {[
          { label: 'You', pct: progress, color: 'bg-brand-violet', iconColor: 'text-brand-violet' },
          { label: 'Apex AI', pct: Math.round(bots[0]), color: 'bg-sky-500', iconColor: 'text-sky-400' },
          { label: 'Turbo AI', pct: Math.round(bots[1]), color: 'bg-amber-500', iconColor: 'text-amber-400' },
        ].map((r) => (
          <div key={r.label} className="space-y-1">
            <div className="flex justify-between text-xs font-semibold">
              <span>{r.label}</span>
              <span className="font-mono">{r.pct}%</span>
            </div>
            <div className="relative h-7 rounded-full border border-white/10 bg-navy-900">
              <div className={`h-full rounded-full ${r.color} opacity-25 transition-all duration-150`} style={{ width: `${r.pct}%` }} />
              <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 transition-all duration-150" style={{ left: `${Math.max(4, Math.min(96, r.pct))}%` }}>
                <Car className={`h-5 w-5 ${r.iconColor}`} />
              </div>
              <div className="absolute inset-y-0 right-2 w-1 border-r-2 border-dashed border-white/50" />
            </div>
          </div>
        ))}
      </div>

      {!running ? (
        <div className="py-6 text-center">
          <button onClick={start} className="tm-btn-primary">
            <Play className="h-4 w-4" /> Start Race
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-4 font-mono text-base dark:border-navy-700 dark:bg-navy-900">
            {words.map((w, i) => (
              <span
                key={i}
                className={
                  i < idx
                    ? 'text-emerald-500'
                    : i === idx
                      ? 'rounded-md bg-brand-purple px-2 py-0.5 font-bold text-white'
                      : 'text-slate-400'
                }
              >
                {w}
              </span>
            ))}
          </div>
          <input
            ref={inputRef}
            value={input}
            onChange={(e) => handleInput(e.target.value)}
            placeholder={`Type "${words[idx] || ''}" and press Space`}
            className="tm-input font-mono text-base"
          />
        </div>
      )}
    </div>
  );
}

/* ---------------- 3. WORD SHOOTER ---------------- */
export function WordShooterGame({ difficulty, onFinish }: { difficulty: Diff; onFinish: (p: GameEndPayload) => void }) {
  interface Target { id: number; word: string; x: number; y: number; }
  const [running, setRunning] = useState(false);
  const [targets, setTargets] = useState<Target[]>([]);
  const [input, setInput] = useState('');
  const [score, setScore] = useState(0);
  const [shields, setShields] = useState(3);
  const [shots, setShots] = useState(0);
  const startRef = useRef(0);
  const idRef = useRef(1);
  const inputRef = useRef<HTMLInputElement>(null);

  const start = () => {
    setTargets([
      { id: idRef.current++, word: pickWord(difficulty), x: 20, y: 25 },
      { id: idRef.current++, word: pickWord(difficulty), x: 65, y: 38 },
    ]);
    setInput('');
    setScore(0);
    setShields(3);
    setShots(0);
    startRef.current = Date.now();
    setRunning(true);
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  useEffect(() => {
    if (!running) return;
    const spawn = setInterval(() => {
      setTargets((prev) =>
        prev.length >= 6
          ? prev
          : [...prev, { id: idRef.current++, word: pickWord(difficulty), x: 10 + Math.random() * 80, y: 12 + Math.random() * 58 }],
      );
    }, difficulty === 'easy' ? 2400 : difficulty === 'hard' ? 1400 : 1900);

    const pressure = setInterval(() => {
      setTargets((prev) => {
        if (prev.length >= 6) {
          sound.playError();
          setShields((s) => {
            if (s <= 1) {
              setRunning(false);
              const elapsed = Math.max(1, Math.round((Date.now() - startRef.current) / 1000));
              onFinish({
                score,
                levelReached: 1 + Math.floor(shots / 6),
                wpm: Math.round((shots / (elapsed / 60)) * 10) / 10,
                accuracy: 95,
                durationSeconds: elapsed,
              });
              return 0;
            }
            return s - 1;
          });
          return prev.slice(1);
        }
        return prev;
      });
    }, 3500);

    return () => {
      clearInterval(spawn);
      clearInterval(pressure);
    };
  }, [running, difficulty, score, shots, onFinish]);

  const handleChange = (val: string) => {
    setInput(val);
    const hit = targets.find((t) => t.word.toLowerCase() === val.trim().toLowerCase());
    if (hit) {
      sound.playLaser();
      setTargets((prev) => prev.filter((t) => t.id !== hit.id));
      setScore((s) => s + hit.word.length * 15);
      setShots((n) => n + 1);
      setInput('');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between rounded-xl bg-navy-900 px-4 py-2.5 text-sm text-white">
        <div className="flex gap-5 font-mono">
          <span>Score: <strong className="text-brand-violet">{score}</strong></span>
          <span>Targets: <strong className="text-emerald-400">{shots}</strong></span>
        </div>
        <span className="font-mono text-xs text-sky-400">Shields: {'◆'.repeat(shields)}{'◇'.repeat(Math.max(0, 3 - shields))}</span>
      </div>

      <div className="relative h-72 overflow-hidden rounded-2xl border border-navy-700 bg-[radial-gradient(circle_at_center,_#1a2456_0%,_#060c1f_100%)]">
        {!running && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-navy-950/75 text-center text-white backdrop-blur-sm">
            <Crosshair className="mb-2 h-10 w-10 text-brand-violet" />
            <h3 className="font-display text-2xl font-bold">Word Shooter</h3>
            <p className="mt-1 text-sm text-slate-300">Destroy drones before 6 swarm the arena!</p>
            <button onClick={start} className="tm-btn-primary mt-4"><Play className="h-4 w-4" /> Launch</button>
          </div>
        )}
        {targets.map((t) => {
          const locked = input.length > 0 && t.word.toLowerCase().startsWith(input.toLowerCase());
          return (
            <div
              key={t.id}
              style={{ left: `${t.x}%`, top: `${t.y}%`, transform: 'translate(-50%, -50%)' }}
              className={`absolute flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-mono text-xs font-bold shadow-lg transition-all ${
                locked
                  ? 'scale-110 border-rose-400 bg-rose-500 text-white shadow-rose-500/60'
                  : 'border-violet-400/60 bg-navy-900/90 text-violet-200'
              }`}
            >
              <Crosshair className="h-3.5 w-3.5" /> {t.word}
            </div>
          );
        })}
      </div>

      <input ref={inputRef} disabled={!running} value={input} onChange={(e) => handleChange(e.target.value)} placeholder="Type target word to fire..." className="tm-input font-mono text-base" />
    </div>
  );
}

/* ---------------- 4. SPEED CHALLENGE ---------------- */
export function SpeedChallengeGame({ difficulty, onFinish }: { difficulty: Diff; onFinish: (p: GameEndPayload) => void }) {
  const duration = difficulty === 'easy' ? 45 : difficulty === 'hard' ? 30 : 40;
  const [running, setRunning] = useState(false);
  const [timeLeft, setTimeLeft] = useState(duration);
  const [word, setWord] = useState('');
  const [input, setInput] = useState('');
  const [count, setCount] = useState(0);
  const [errors, setErrors] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const start = () => {
    setTimeLeft(duration);
    setWord(pickWord(difficulty));
    setInput('');
    setCount(0);
    setErrors(0);
    setRunning(true);
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(t);
          setRunning(false);
          sound.playSuccess();
          const wpm = Math.round((count / (duration / 60)) * 10) / 10;
          const acc = Math.round((count / Math.max(1, count + errors)) * 1000) / 10;
          onFinish({ score: count * 25, levelReached: 1 + Math.floor(count / 10), wpm, accuracy: acc, durationSeconds: duration });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [running, count, errors, duration, onFinish]);

  const handleChange = (val: string) => {
    if (!running) return;
    if (val.length > input.length && !word.startsWith(val.trim())) {
      sound.playError();
      setErrors((e) => e + 1);
    } else {
      sound.playKey();
    }
    setInput(val);
    if (val.trim().toLowerCase() === word.toLowerCase()) {
      setCount((c) => c + 1);
      setWord(pickWord(difficulty));
      setInput('');
    }
  };

  return (
    <div className="space-y-5 text-center">
      <div className="flex justify-center gap-6 font-mono text-sm">
        <span className="rounded-xl bg-navy-900 px-4 py-2 text-white">Time: <strong className="text-amber-400">{timeLeft}s</strong></span>
        <span className="rounded-xl bg-navy-900 px-4 py-2 text-white">Words: <strong className="text-emerald-400">{count}</strong></span>
        <span className="rounded-xl bg-navy-900 px-4 py-2 text-white">Score: <strong className="text-brand-violet">{count * 25}</strong></span>
      </div>

      <div className="rounded-2xl border border-navy-700 bg-navy-950 px-6 py-12 text-white">
        {!running ? (
          <div className="space-y-4">
            <Zap className="mx-auto h-10 w-10 text-amber-400" />
            <h3 className="font-display text-2xl font-bold">Speed Challenge</h3>
            <p className="text-sm text-slate-300">Type as many words as possible in {duration} seconds.</p>
            <button onClick={start} className="tm-btn-primary"><Play className="h-4 w-4" /> Start Sprint</button>
          </div>
        ) : (
          <div className="font-mono text-4xl font-extrabold tracking-wide text-violet-300 sm:text-5xl">{word}</div>
        )}
      </div>

      <input ref={inputRef} disabled={!running} value={input} onChange={(e) => handleChange(e.target.value)} placeholder="Type displayed word..." className="tm-input text-center font-mono text-lg" />
    </div>
  );
}

/* ---------------- 5. ALPHABET CHALLENGE ---------------- */
export function AlphabetChallengeGame({ difficulty, onFinish }: { difficulty: Diff; onFinish: (p: GameEndPayload) => void }) {
  const letters = difficulty === 'easy' ? 'abcdefghijklmnopqrstuvwxyz' : difficulty === 'hard' ? 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789' : 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const [running, setRunning] = useState(false);
  const [target, setTarget] = useState('A');
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [hits, setHits] = useState(0);
  const [misses, setMisses] = useState(0);
  const [timeLeft, setTimeLeft] = useState(30);

  const randomChar = () => letters[Math.floor(Math.random() * letters.length)];

  const start = () => {
    setScore(0);
    setStreak(0);
    setHits(0);
    setMisses(0);
    setTimeLeft(30);
    setTarget(randomChar());
    setRunning(true);
  };

  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(t);
          setRunning(false);
          sound.playSuccess();
          onFinish({
            score,
            levelReached: 1 + Math.floor(hits / 12),
            wpm: Math.round((hits / 5 / 0.5) * 10) / 10,
            accuracy: Math.round((hits / Math.max(1, hits + misses)) * 1000) / 10,
            durationSeconds: 30,
          });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [running, score, hits, misses, onFinish]);

  useEffect(() => {
    if (!running) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key.length !== 1) return;
      if (e.key === target) {
        sound.playKey();
        const ns = streak + 1;
        setStreak(ns);
        setHits((h) => h + 1);
        setScore((s) => s + 10 + Math.min(20, ns));
        setTarget(randomChar());
      } else {
        sound.playError();
        setStreak(0);
        setMisses((m) => m + 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, target, streak]);

  return (
    <div className="space-y-5 text-center">
      <div className="flex flex-wrap justify-center gap-4 font-mono text-sm">
        <span className="rounded-xl bg-navy-900 px-4 py-2 text-white">Time: <strong className="text-amber-400">{timeLeft}s</strong></span>
        <span className="rounded-xl bg-navy-900 px-4 py-2 text-white">Score: <strong className="text-brand-violet">{score}</strong></span>
        <span className="rounded-xl bg-navy-900 px-4 py-2 text-white">Streak: <strong className="text-emerald-400">{streak}</strong></span>
      </div>

      <div className="flex h-64 flex-col items-center justify-center rounded-2xl border border-navy-700 bg-gradient-to-br from-navy-950 to-[#1e1538] text-white">
        {!running ? (
          <div className="space-y-3">
            <h3 className="font-display text-2xl font-bold">Alphabet Challenge</h3>
            <p className="text-sm text-slate-300">Strike the displayed character on your keyboard as fast as possible!</p>
            <button onClick={start} className="tm-btn-primary"><Play className="h-4 w-4" /> Start Reflex Drill</button>
          </div>
        ) : (
          <>
            <p className="text-xs uppercase tracking-widest text-slate-400">Press Key</p>
            <div className="mt-2 flex h-28 w-28 items-center justify-center rounded-3xl border-2 border-brand-violet bg-brand-purple/20 font-mono text-6xl font-extrabold text-white shadow-glow">
              {target}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/* ---------------- 6. WORD PUZZLE ---------------- */
export function WordPuzzleGame({ difficulty, onFinish }: { difficulty: Diff; onFinish: (p: GameEndPayload) => void }) {
  const [running, setRunning] = useState(false);
  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const [guess, setGuess] = useState('');
  const [masked, setMasked] = useState('');
  const [item, setItem] = useState(PUZZLE_WORDS[0]);
  const [feedback, setFeedback] = useState('');
  const startRef = useRef(0);
  const totalRounds = 8;

  const maskWord = (word: string) => {
    const blankCount = difficulty === 'easy' ? 1 : difficulty === 'hard' ? Math.max(3, Math.floor(word.length / 2)) : 2;
    const chars = word.split('');
    const picked = new Set<number>();
    while (picked.size < Math.min(blankCount, chars.length - 2)) {
      picked.add(1 + Math.floor(Math.random() * (chars.length - 1)));
    }
    return chars.map((c, i) => (picked.has(i) ? '_' : c)).join('');
  };

  const setupRound = (rIdx: number) => {
    const pick = PUZZLE_WORDS[(rIdx + Math.floor(Math.random() * PUZZLE_WORDS.length)) % PUZZLE_WORDS.length];
    setItem(pick);
    setMasked(maskWord(pick.word));
    setGuess('');
    setFeedback('');
  };

  const start = () => {
    setRound(1);
    setScore(0);
    startRef.current = Date.now();
    setupRound(0);
    setRunning(true);
  };

  const submitGuess = () => {
    if (!running) return;
    if (guess.trim().toLowerCase() === item.word.toLowerCase()) {
      sound.playSuccess();
      const nextScore = score + 50;
      setScore(nextScore);
      setFeedback('Correct!');
      if (round >= totalRounds) {
        setRunning(false);
        const elapsed = Math.max(1, Math.round((Date.now() - startRef.current) / 1000));
        onFinish({ score: nextScore, levelReached: round, wpm: Math.round((totalRounds * 1.5 / (elapsed / 60)) * 10) / 10, accuracy: 96, durationSeconds: elapsed });
      } else {
        setRound(round + 1);
        setTimeout(() => setupRound(round), 350);
      }
    } else {
      sound.playError();
      setFeedback('Not quite — check the hint and try again!');
    }
  };

  return (
    <div className="space-y-5 text-center">
      <div className="flex justify-center gap-5 font-mono text-sm">
        <span className="rounded-xl bg-navy-900 px-4 py-2 text-white">Round: <strong className="text-sky-400">{round}/{totalRounds}</strong></span>
        <span className="rounded-xl bg-navy-900 px-4 py-2 text-white">Score: <strong className="text-brand-violet">{score}</strong></span>
      </div>

      <div className="rounded-2xl border border-navy-700 bg-navy-950 p-10 text-white">
        {!running ? (
          <div className="space-y-3">
            <h3 className="font-display text-2xl font-bold">Word Puzzle</h3>
            <p className="text-sm text-slate-300">Complete the missing letters across {totalRounds} vocabulary clues.</p>
            <button onClick={start} className="tm-btn-primary"><Play className="h-4 w-4" /> Start Puzzle</button>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="font-mono text-4xl font-extrabold tracking-[0.28em] text-amber-300">{masked.toUpperCase()}</p>
            <p className="text-sm text-slate-300">Hint: {item.hint}</p>
            {feedback && <p className={`text-xs font-semibold ${feedback.startsWith('Correct') ? 'text-emerald-400' : 'text-rose-400'}`}>{feedback}</p>}
          </div>
        )}
      </div>

      {running && (
        <div className="mx-auto flex max-w-md gap-2">
          <input
            value={guess}
            onChange={(e) => setGuess(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && submitGuess()}
            placeholder="Type the complete word..."
            className="tm-input font-mono text-base"
          />
          <button onClick={submitGuess} className="tm-btn-primary shrink-0">Submit</button>
          <button onClick={() => setupRound(round)} className="tm-btn-secondary shrink-0" title="Skip word">
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}

/* ---------------- 7. WORD SURVIVAL ---------------- */
export function WordSurvivalGame({ difficulty, onFinish }: { difficulty: Diff; onFinish: (p: GameEndPayload) => void }) {
  const baseMs = difficulty === 'easy' ? 7500 : difficulty === 'hard' ? 4200 : 5800;
  const [running, setRunning] = useState(false);
  const [word, setWord] = useState('');
  const [input, setInput] = useState('');
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [wave, setWave] = useState(1);
  const [streak, setStreak] = useState(0);
  const [cleared, setCleared] = useState(0);
  const [misses, setMisses] = useState(0);
  const [timeRatio, setTimeRatio] = useState(1); // 0..1

  const startRef = useRef(0);
  const wordDeadlineRef = useRef(0);
  const wordDurationRef = useRef(baseMs);
  const inputRef = useRef<HTMLInputElement>(null);
  const finishedRef = useRef(false);

  const spawnNext = (nextWave: number) => {
    const dur = Math.max(2100, baseMs - (nextWave - 1) * 420);
    wordDurationRef.current = dur;
    wordDeadlineRef.current = Date.now() + dur;
    setWord(pickWord(difficulty));
    setInput('');
    setTimeRatio(1);
  };

  const start = () => {
    finishedRef.current = false;
    setScore(0);
    setLives(3);
    setWave(1);
    setStreak(0);
    setCleared(0);
    setMisses(0);
    startRef.current = Date.now();
    spawnNext(1);
    setRunning(true);
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  const endGame = (finalScore: number, finalWave: number, finalCleared: number, finalMisses: number) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setRunning(false);
    const elapsed = Math.max(1, Math.round((Date.now() - startRef.current) / 1000));
    onFinish({
      score: finalScore,
      levelReached: finalWave,
      wpm: Math.round((finalCleared / (elapsed / 60)) * 10) / 10,
      accuracy: Math.round((finalCleared / Math.max(1, finalCleared + finalMisses)) * 1000) / 10,
      durationSeconds: elapsed,
    });
  };

  useEffect(() => {
    if (!running) return;
    const tick = setInterval(() => {
      const remaining = wordDeadlineRef.current - Date.now();
      const ratio = Math.max(0, remaining / wordDurationRef.current);
      setTimeRatio(ratio);
      if (remaining <= 0) {
        sound.playError();
        setStreak(0);
        setMisses((m) => m + 1);
        setLives((prev) => {
          if (prev <= 1) {
            clearInterval(tick);
            endGame(score, wave, cleared, misses + 1);
            return 0;
          }
          spawnNext(wave);
          return prev - 1;
        });
      }
    }, 60);
    return () => clearInterval(tick);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, score, wave, cleared, misses]);

  const handleChange = (val: string) => {
    if (!running) return;
    if (val.length > input.length && !word.startsWith(val.trim().toLowerCase())) {
      sound.playError();
      setStreak(0);
      setMisses((m) => m + 1);
    } else {
      sound.playKey();
    }
    setInput(val);

    if (val.trim().toLowerCase() === word.toLowerCase()) {
      sound.playLaser();
      const nextStreak = streak + 1;
      const nextCleared = cleared + 1;
      const nextWave = 1 + Math.floor(nextCleared / 6);
      const timeBonus = Math.round(timeRatio * 20);
      const nextScore = score + word.length * 12 + nextStreak * 4 + timeBonus;

      setStreak(nextStreak);
      setCleared(nextCleared);
      setWave(nextWave);
      setScore(nextScore);

      // Every 10 consecutive clean words restores 1 heart (up to 4)
      if (nextStreak % 10 === 0) {
        sound.playSuccess();
        setLives((l) => Math.min(4, l + 1));
      }
      spawnNext(nextWave);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-navy-900 px-4 py-3 text-sm text-white">
        <div className="flex gap-5 font-mono">
          <span>Score: <strong className="text-brand-violet">{score}</strong></span>
          <span>Wave: <strong className="text-sky-400">{wave}</strong></span>
          <span>Streak: <strong className="text-emerald-400">{streak}</strong></span>
        </div>
        <div className="flex items-center gap-1">
          {Array.from({ length: Math.max(3, lives) }).map((_, i) => (
            <Heart key={i} className={`h-4 w-4 ${i < lives ? 'fill-rose-500 text-rose-500' : 'text-slate-600'}`} />
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-navy-700 bg-gradient-to-br from-navy-950 via-[#17123a] to-[#0b1533] p-10 text-center text-white">
        {!running ? (
          <div className="space-y-3">
            <Shield className="mx-auto h-10 w-10 text-emerald-400" />
            <h3 className="font-display text-2xl font-bold">Word Survival</h3>
            <p className="mx-auto max-w-sm text-sm text-slate-300">
              Survive escalating waves before the timer drains. Hit a 10-word streak to recover a heart!
            </p>
            <button onClick={start} className="tm-btn-primary">
              <Play className="h-4 w-4" /> Enter Survival
            </button>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="mx-auto h-2.5 max-w-md overflow-hidden rounded-full bg-white/10">
              <div
                className={`h-full rounded-full transition-all duration-75 ${
                  timeRatio > 0.5 ? 'bg-emerald-400' : timeRatio > 0.25 ? 'bg-amber-400' : 'bg-rose-500'
                }`}
                style={{ width: `${Math.round(timeRatio * 100)}%` }}
              />
            </div>
            <p className="font-mono text-4xl font-extrabold tracking-wide text-violet-200 sm:text-5xl">{word}</p>
            <p className="text-xs text-slate-400">Cleared: {cleared} · Every 10 streak restores +1 life</p>
          </div>
        )}
      </div>

      <input
        ref={inputRef}
        disabled={!running}
        value={input}
        onChange={(e) => handleChange(e.target.value)}
        placeholder={running ? 'Type fast to survive...' : 'Press Enter Survival to begin'}
        className="tm-input text-center font-mono text-lg"
      />
    </div>
  );
}
