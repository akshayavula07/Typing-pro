import { TimelinePoint, TypingStats } from '../types';

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

export function calcLiveStats(params: {
  targetText: string;
  typedText: string;
  elapsedSeconds: number;
  totalErrors: number;
  timeline?: TimelinePoint[];
}): TypingStats {
  const { targetText, typedText, elapsedSeconds, totalErrors, timeline } = params;
  const minutes = Math.max(elapsedSeconds, 0.5) / 60;

  let correctChars = 0;
  let incorrectChars = 0;
  const len = Math.min(typedText.length, targetText.length);
  for (let i = 0; i < len; i++) {
    if (typedText[i] === targetText[i]) correctChars++;
    else incorrectChars++;
  }
  if (typedText.length > targetText.length) {
    incorrectChars += typedText.length - targetText.length;
  }

  const totalChars = typedText.length;
  const grossWpm = round1(totalChars / 5 / minutes);
  const netWpm = round1(Math.max(0, correctChars / 5 / minutes));
  const cpm = round1(correctChars / minutes);
  const errs = Math.max(incorrectChars, totalErrors);
  const accuracy = totalChars === 0 ? 100 : round1(Math.min(100, (correctChars / Math.max(correctChars + errs, totalChars, 1)) * 100));

  let consistency = 0;
  if (timeline && timeline.length >= 2) {
    const vals = timeline.map((p) => p.raw).filter((v) => v >= 0);
    const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
    if (mean > 0) {
      const variance = vals.reduce((s, v) => s + (v - mean) ** 2, 0) / vals.length;
      consistency = round1(Math.max(0, Math.min(100, (1 - Math.sqrt(variance) / mean) * 100)));
    }
  }

  return {
    grossWpm,
    netWpm,
    cpm,
    accuracy,
    consistency,
    correctChars,
    incorrectChars,
    totalChars,
    totalErrors: errs,
  };
}

export function formatTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function formatDurationFriendly(totalSeconds: number): string {
  if (totalSeconds < 60) return `${totalSeconds}s`;
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  if (hrs === 0) return `${mins}m`;
  return `${hrs}h ${mins}m`;
}

export function downloadCsvReport(filename: string, rows: Array<Record<string, string | number | boolean>>) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const lines = [
    headers.join(','),
    ...rows.map((r) => headers.map((h) => JSON.stringify(r[h] ?? '')).join(',')),
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
