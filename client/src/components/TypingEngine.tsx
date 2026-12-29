import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Maximize2, Minimize2, RotateCcw } from 'lucide-react';
import { TimelinePoint, TypingStats } from '../types';
import { calcLiveStats, formatTime } from '../lib/typing';
import { sound } from '../lib/sound';
import { useTheme } from '../context/ThemeContext';
import { VirtualKeyboard } from './VirtualKeyboard';

export interface TypingCompletePayload {
  typedText: string;
  durationSeconds: number;
  totalErrors: number;
  timeline: TimelinePoint[];
  keystrokeIntervals: number[];
  stats: TypingStats;
}

interface Props {
  targetText: string;
  durationSeconds?: number; // If set, runs as countdown timer
  showKeyboard?: boolean;
  showHands?: boolean;
  disableCopyPaste?: boolean;
  personalBest?: number;
  onAntiCheatEvent?: (eventType: 'TAB_SWITCH' | 'WINDOW_BLUR' | 'PASTE_ATTEMPT') => void;
  onComplete: (payload: TypingCompletePayload) => void;
  onReset?: () => void;
  disabled?: boolean;
  autoFocus?: boolean;
  compact?: boolean;
}

export function TypingEngine({
  targetText,
  durationSeconds,
  showKeyboard = false,
  showHands = true,
  disableCopyPaste = false,
  personalBest,
  onAntiCheatEvent,
  onComplete,
  onReset,
  disabled = false,
  autoFocus = true,
  compact = false,
}: Props) {
  const { keyboardLayout, accessibility } = useTheme();
  const [typed, setTyped] = useState('');
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [totalErrors, setTotalErrors] = useState(0);
  const [timeline, setTimeline] = useState<TimelinePoint[]>([]);
  const [finished, setFinished] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [lastPressed, setLastPressed] = useState<string | null>(null);
  const [lastWasError, setLastWasError] = useState(false);

  const inputRef = useRef<HTMLTextAreaElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const intervalsRef = useRef<number[]>([]);
  const lastKeyTimeRef = useRef<number>(0);
  const bucketErrorsRef = useRef<number>(0);
  const finishedRef = useRef(false);
  const typedRef = useRef('');
  const totalErrorsRef = useRef(0);
  const timelineRef = useRef<TimelinePoint[]>([]);

  // Reset cleanly whenever targetText changes
  useEffect(() => {
    setTyped('');
    typedRef.current = '';
    setStartedAt(null);
    setElapsedSec(0);
    setTotalErrors(0);
    totalErrorsRef.current = 0;
    setTimeline([]);
    timelineRef.current = [];
    setFinished(false);
    finishedRef.current = false;
    intervalsRef.current = [];
    lastKeyTimeRef.current = 0;
    bucketErrorsRef.current = 0;
    setLastPressed(null);
    setLastWasError(false);
    if (autoFocus && !disabled) {
      setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [targetText, durationSeconds, autoFocus, disabled]);

  const finishRun = (finalTyped: string, finalElapsed: number) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setFinished(true);
    sound.playSuccess();
    const safeElapsed = Math.max(1, finalElapsed);
    const stats = calcLiveStats({
      targetText,
      typedText: finalTyped,
      elapsedSeconds: safeElapsed,
      totalErrors: totalErrorsRef.current,
      timeline: timelineRef.current,
    });
    onComplete({
      typedText: finalTyped,
      durationSeconds: safeElapsed,
      totalErrors: totalErrorsRef.current,
      timeline: timelineRef.current,
      keystrokeIntervals: intervalsRef.current,
      stats,
    });
  };

  // Timer + per-second timeline recording
  useEffect(() => {
    if (!startedAt || finished) return;
    const interval = setInterval(() => {
      const elapsed = Math.floor((Date.now() - startedAt) / 1000);
      setElapsedSec(elapsed);

      if (elapsed >= 1) {
        const live = calcLiveStats({
          targetText,
          typedText: typedRef.current,
          elapsedSeconds: elapsed,
          totalErrors: totalErrorsRef.current,
        });
        const point: TimelinePoint = {
          second: elapsed,
          wpm: live.netWpm,
          raw: live.grossWpm,
          errors: bucketErrorsRef.current,
        };
        bucketErrorsRef.current = 0;
        const nextTimeline = [...timelineRef.current.filter((p) => p.second !== elapsed), point];
        timelineRef.current = nextTimeline;
        setTimeline(nextTimeline);
      }

      if (durationSeconds && elapsed >= durationSeconds) {
        clearInterval(interval);
        finishRun(typedRef.current, durationSeconds);
      }
    }, 300);

    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startedAt, finished, durationSeconds, targetText]);

  // Anti-cheat tab switch & window blur listeners (only active when started & callback passed)
  useEffect(() => {
    if (!onAntiCheatEvent || !startedAt || finished) return;
    const onVisibility = () => {
      if (document.hidden) onAntiCheatEvent('TAB_SWITCH');
    };
    const onBlur = () => onAntiCheatEvent('WINDOW_BLUR');
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('blur', onBlur);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('blur', onBlur);
    };
  }, [onAntiCheatEvent, startedAt, finished]);

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    if (finished || disabled) return;
    const val = e.target.value;

    // Anti-cheat block massive paste injections
    if (disableCopyPaste && val.length - typed.length > 3) {
      onAntiCheatEvent?.('PASTE_ATTEMPT');
      return;
    }

    const now = Date.now();
    if (!startedAt) {
      setStartedAt(now);
      lastKeyTimeRef.current = now;
    } else if (val.length > typed.length) {
      intervalsRef.current.push(now - lastKeyTimeRef.current);
      lastKeyTimeRef.current = now;
    }

    if (val.length > typed.length) {
      const idx = val.length - 1;
      const ch = val[idx];
      const expected = targetText[idx];
      const isErr = ch !== expected;
      setLastPressed(ch);
      setLastWasError(isErr);
      if (isErr) {
        sound.playError();
        totalErrorsRef.current += 1;
        bucketErrorsRef.current += 1;
        setTotalErrors(totalErrorsRef.current);
      } else {
        sound.playKey();
      }
    }

    const capped = val.slice(0, targetText.length);
    setTyped(capped);
    typedRef.current = capped;

    if (capped.length >= targetText.length) {
      const finalElapsed = Math.max(1, (now - (startedAt || now)) / 1000);
      finishRun(capped, durationSeconds ? Math.min(durationSeconds, finalElapsed) : finalElapsed);
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    if (disableCopyPaste) {
      e.preventDefault();
      onAntiCheatEvent?.('PASTE_ATTEMPT');
    }
  };

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && containerRef.current) {
        await containerRef.current.requestFullscreen();
        setIsFullscreen(true);
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      setIsFullscreen((v) => !v);
    }
  };

  const liveStats = useMemo(
    () =>
      calcLiveStats({
        targetText,
        typedText: typed,
        elapsedSeconds: startedAt ? Math.max(0.5, (Date.now() - startedAt) / 1000) : 0,
        totalErrors,
        timeline,
      }),
    [targetText, typed, startedAt, elapsedSec, totalErrors, timeline],
  );

  const fontSizeClass =
    accessibility.fontSize === 'xlarge'
      ? 'text-2xl sm:text-3xl leading-[2.2]'
      : accessibility.fontSize === 'large'
        ? 'text-xl sm:text-2xl leading-[2.1]'
        : compact
          ? 'text-lg sm:text-xl leading-[2]'
          : 'text-xl sm:text-2xl leading-[2.05]';

  const progressPct = targetText.length > 0 ? Math.min(100, Math.round((typed.length / targetText.length) * 100)) : 0;
  const remaining = durationSeconds ? Math.max(0, durationSeconds - elapsedSec) : null;
  const nextChar = targetText[typed.length] || '';

  return (
    <div
      ref={containerRef}
      className={`space-y-4 ${isFullscreen ? 'flex min-h-screen flex-col justify-center bg-navy-950 p-8' : ''}`}
    >
      {/* Live metrics bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-4 py-3 shadow-sm dark:border-navy-700 dark:bg-navy-900">
        <div className="flex flex-wrap items-center gap-4 sm:gap-6">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Net WPM</p>
            <p className="font-mono text-xl font-bold text-brand-purple dark:text-brand-violet">{liveStats.netWpm}</p>
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">CPM</p>
            <p className="font-mono text-xl font-bold text-navy-900 dark:text-white">{liveStats.cpm}</p>
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Accuracy</p>
            <p
              className={`font-mono text-xl font-bold ${
                liveStats.accuracy >= 95
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : liveStats.accuracy >= 88
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {liveStats.accuracy}%
            </p>
          </div>
          <div className="hidden sm:block">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Chars</p>
            <p className="font-mono text-sm font-semibold">
              <span className="text-emerald-600 dark:text-emerald-400">{liveStats.correctChars}</span>
              <span className="mx-1 text-slate-400">/</span>
              <span className="text-rose-600 dark:text-rose-400">{liveStats.incorrectChars}</span>
              <span className="mx-1 text-slate-400">·</span>
              <span className="text-slate-500">{totalErrors} err</span>
            </p>
          </div>
          {personalBest !== undefined && personalBest > 0 && (
            <div className="hidden md:block">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Personal Best</p>
              <p className="font-mono text-sm font-bold text-amber-500">{personalBest} WPM</p>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <div className="rounded-xl bg-navy-900 px-3.5 py-1.5 font-mono text-base font-bold text-white dark:bg-navy-950 dark:ring-1 dark:ring-navy-700">
            {remaining !== null ? formatTime(remaining) : formatTime(elapsedSec)}
          </div>
          {onReset && (
            <button
              onClick={onReset}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:bg-slate-100 dark:border-navy-700 dark:text-slate-300 dark:hover:bg-navy-800"
              title="Restart"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          )}
          <button
            onClick={toggleFullscreen}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:bg-slate-100 dark:border-navy-700 dark:text-slate-300 dark:hover:bg-navy-800"
            title="Toggle full-screen typing mode"
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Progress bar */}
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-navy-800">
        <div
          className="h-full rounded-full bg-gradient-to-r from-navy-600 via-brand-indigo to-brand-purple transition-all duration-150"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Typing arena */}
      <div
        onClick={() => inputRef.current?.focus()}
        onCopy={(e) => disableCopyPaste && e.preventDefault()}
        onCut={(e) => disableCopyPaste && e.preventDefault()}
        style={{ backgroundColor: 'var(--tm-typing-bg)' }}
        className={`relative cursor-text select-none overflow-hidden rounded-2xl border border-navy-800 p-5 shadow-xl transition-all sm:p-7 ${
          disableCopyPaste ? 'select-none' : ''
        }`}
      >
        <textarea
          ref={inputRef}
          value={typed}
          onChange={handleInputChange}
          onPaste={handlePaste}
          disabled={finished || disabled}
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          aria-label="Typing input area"
          className="absolute inset-0 h-full w-full resize-none opacity-0"
        />

        <div className={`max-h-[260px] overflow-y-auto whitespace-pre-wrap break-words font-mono tracking-wide ${fontSizeClass}`}>
          {targetText.split('').map((char, idx) => {
            const isTyped = idx < typed.length;
            const isCurrent = idx === typed.length && !finished;
            const isCorrect = isTyped && typed[idx] === char;
            const isWrong = isTyped && typed[idx] !== char;

            return (
              <span
                key={idx}
                style={{
                  color: isCorrect
                    ? 'var(--tm-typing-correct)'
                    : isWrong
                      ? 'var(--tm-typing-error)'
                      : 'var(--tm-typing-text)',
                }}
                className={`relative rounded-sm transition-colors duration-75 ${
                  isWrong ? 'bg-rose-500/20 underline decoration-rose-400 decoration-2' : ''
                }`}
              >
                {isCurrent && (
                  <span
                    style={{ backgroundColor: 'var(--tm-typing-caret)' }}
                    className="animate-caret absolute -left-[1px] bottom-0.5 top-0.5 w-[2.5px] rounded-full"
                  />
                )}
                {char === '\n' ? '↵\n' : char}
              </span>
            );
          })}
        </div>

        {!startedAt && !finished && !disabled && (
          <p className="mt-4 text-center text-xs font-medium text-slate-400">
            Click here and start typing — the timer begins automatically on your first keystroke.
          </p>
        )}
      </div>

      {showKeyboard && <VirtualKeyboard layout={keyboardLayout} nextChar={nextChar} lastPressedKey={lastPressed} lastWasError={lastWasError} showHands={showHands} />}
    </div>
  );
}
