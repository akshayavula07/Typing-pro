export interface TimelinePoint {
  second: number;
  wpm: number;
  raw: number;
  errors: number;
}

export interface ComputedTypingStats {
  grossWpm: number;
  netWpm: number;
  cpm: number;
  accuracy: number;
  consistency: number;
  correctChars: number;
  incorrectChars: number;
  totalChars: number;
  totalErrors: number;
  mistypedChars: Record<string, number>;
  hitChars: Record<string, number>;
}

export interface AntiCheatFlag {
  eventType: 'BOT_TIMING' | 'SUPERHUMAN_SPEED' | 'SHORT_DURATION' | 'MISMATCH_PAYLOAD';
  severity: 'LOW' | 'MEDIUM' | 'HIGH';
  details: string;
}

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

/**
 * Computes authoritative typing statistics strictly by comparing typedText against targetText.
 * Standard WPM uses 5 characters = 1 word.
 * - Gross WPM = (totalChars / 5) / minutes
 * - Net WPM   = max(0, (correctChars / 5) / minutes)
 * - CPM       = correctChars / minutes
 * - Accuracy  = (correctKeystrokes / totalKeystrokes) * 100
 */
export function computeTypingStats(params: {
  targetText: string;
  typedText: string;
  durationSeconds: number;
  totalErrors?: number;
  timeline?: TimelinePoint[];
}): ComputedTypingStats {
  const { targetText, typedText, durationSeconds } = params;
  const safeDuration = Math.max(durationSeconds, 1);
  const minutes = safeDuration / 60;

  let correctChars = 0;
  let incorrectChars = 0;
  const mistypedChars: Record<string, number> = {};
  const hitChars: Record<string, number> = {};

  const compareLen = Math.min(typedText.length, targetText.length);
  for (let i = 0; i < compareLen; i++) {
    const expected = targetText[i];
    const actual = typedText[i];
    const normalizedKey = expected === ' ' ? 'Space' : expected.toLowerCase();
    if (actual === expected) {
      correctChars++;
      hitChars[normalizedKey] = (hitChars[normalizedKey] || 0) + 1;
    } else {
      incorrectChars++;
      mistypedChars[normalizedKey] = (mistypedChars[normalizedKey] || 0) + 1;
    }
  }

  // Extra characters beyond target count as incorrect
  if (typedText.length > targetText.length) {
    incorrectChars += typedText.length - targetText.length;
  }

  const totalChars = typedText.length;
  const totalErrors = Math.max(incorrectChars, params.totalErrors ?? incorrectChars);
  const grossWpm = round1(totalChars / 5 / minutes);
  const netWpm = round1(Math.max(0, correctChars / 5 / minutes));
  const cpm = round1(correctChars / minutes);
  const denominator = Math.max(correctChars + totalErrors, totalChars, 1);
  const accuracy =
    totalChars === 0 ? 0 : round1(Math.min(100, Math.max(0, (correctChars / denominator) * 100)));

  // Consistency via inverse coefficient of variation across per-second WPM buckets
  let consistency = 0;
  if (params.timeline && params.timeline.length >= 2) {
    const values = params.timeline.map((p) => p.raw).filter((v) => Number.isFinite(v) && v >= 0);
    if (values.length >= 2) {
      const mean = values.reduce((a, b) => a + b, 0) / values.length;
      if (mean > 0) {
        const variance = values.reduce((sum, v) => sum + (v - mean) ** 2, 0) / values.length;
        const stdDev = Math.sqrt(variance);
        const cv = stdDev / mean;
        consistency = round1(Math.max(0, Math.min(100, (1 - cv) * 100)));
      }
    }
  } else if (totalChars > 0) {
    consistency = accuracy;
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
    totalErrors,
    mistypedChars,
    hitChars,
  };
}

/**
 * Analyzes typing telemetry for automated bots, impossible speeds, or tampered timing.
 */
export function analyzeAntiCheat(params: {
  expectedDurationSeconds: number;
  actualElapsedMs: number;
  stats: ComputedTypingStats;
  keystrokeIntervals?: number[];
}): AntiCheatFlag[] {
  const flags: AntiCheatFlag[] = [];
  const { expectedDurationSeconds, actualElapsedMs, stats, keystrokeIntervals } = params;

  // Reject drastically shorter elapsed wall-clock time than claimed test duration
  // Allow early completion only when user finished the entire prompt (caller checks),
  // otherwise flag < 85% wall clock for timed tests with > 50 chars.
  const minReasonableMs = Math.min(expectedDurationSeconds * 1000 * 0.5, 10_000);
  if (stats.totalChars > 60 && actualElapsedMs < minReasonableMs) {
    flags.push({
      eventType: 'SHORT_DURATION',
      severity: 'HIGH',
      details: `Completed ${stats.totalChars} chars in ${Math.round(actualElapsedMs / 1000)}s (expected ~${expectedDurationSeconds}s).`,
    });
  }

  // Superhuman speed check
  if (stats.netWpm > 220 || stats.grossWpm > 250) {
    flags.push({
      eventType: 'SUPERHUMAN_SPEED',
      severity: 'HIGH',
      details: `Implausible speed detected: ${stats.netWpm} net WPM / ${stats.grossWpm} gross WPM.`,
    });
  }

  // Inter-keystroke variance check for bot-like uniform intervals
  if (keystrokeIntervals && keystrokeIntervals.length >= 25) {
    const clean = keystrokeIntervals.filter((n) => Number.isFinite(n) && n >= 0 && n < 5000);
    if (clean.length >= 25) {
      const mean = clean.reduce((a, b) => a + b, 0) / clean.length;
      const variance = clean.reduce((s, v) => s + (v - mean) ** 2, 0) / clean.length;
      const stdDev = Math.sqrt(variance);
      const zeroCount = clean.filter((v) => v < 12).length;

      if (mean > 0 && stdDev < 4.5 && clean.length >= 30) {
        flags.push({
          eventType: 'BOT_TIMING',
          severity: 'HIGH',
          details: `Mechanically uniform keystrokes detected (mean=${mean.toFixed(1)}ms, stdDev=${stdDev.toFixed(2)}ms).`,
        });
      } else if (zeroCount / clean.length > 0.35) {
        flags.push({
          eventType: 'BOT_TIMING',
          severity: 'HIGH',
          details: `${Math.round((zeroCount / clean.length) * 100)}% of keystrokes occurred faster than 12ms apart.`,
        });
      }
    }
  }

  return flags;
}

const RANDOM_WORDS_POOL = [
  'focus', 'keyboard', 'rhythm', 'speed', 'accuracy', 'practice', 'journey', 'master', 'typing',
  'skill', 'bright', 'silent', 'forest', 'window', 'future', 'energy', 'design', 'modern',
  'system', 'memory', 'signal', 'bridge', 'planet', 'launch', 'record', 'steady', 'smooth',
  'effort', 'result', 'growth', 'lesson', 'finger', 'letter', 'symbol', 'number', 'format',
  'client', 'server', 'secure', 'verify', 'reward', 'streak', 'target', 'puzzle', 'garden',
  'stream', 'silver', 'bronze', 'golden', 'rocket', 'motion', 'method', 'branch', 'commit',
  'script', 'module', 'canvas', 'cursor', 'screen', 'output', 'buffer', 'thread', 'packet',
  'simple', 'clever', 'strong', 'always', 'before', 'change', 'during', 'follow', 'ground',
  'health', 'impact', 'kernel', 'layers', 'matrix', 'nature', 'office', 'policy', 'random',
  'safety', 'travel', 'update', 'vision', 'wisdom', 'yellow', 'zenith', 'anchor', 'beacon',
  'charge', 'decode', 'engine', 'filter', 'global', 'hunter', 'island', 'jungle', 'kindle',
  'legend', 'market', 'normal', 'orange', 'portal', 'quartz', 'refine', 'search', 'temple',
];

const CERT_PASSAGES = [
  'Consistent daily practice builds reliable muscle memory across every row of the keyboard. When your fingers return naturally to the home row keys, speed emerges as a byproduct of calm accuracy rather than hurried guessing. Keep your eyes on the text ahead, breathe steadily, and allow each word to flow in an even rhythm.',
  'Clear written communication drives effective collaboration in modern engineering and business teams. Professionals who type accurately can capture ideas immediately during meetings, draft thorough documentation without distraction, and respond thoughtfully to complex client questions under tight schedules.',
  'Mastering touch typing begins with discipline over posture, wrist alignment, and finger placement. Instead of looking down for punctuation or capital letters, trust the tactile ridges on the F and J keys as your anchor points. Over weeks of deliberate effort, hesitation fades and your focus shifts completely to meaning.',
  'Technology evolves rapidly, yet the keyboard remains the primary bridge between human thought and digital creation. Whether composing software algorithms, financial analyses, research summaries, or creative stories, fluent typing transforms how quickly you turn concepts into finished work.',
  'Precision always outpaces reckless speed when measuring real productivity. A typist who maintains ninety-eight percent accuracy at sixty words per minute consistently completes documents faster than someone rushing at eighty words per minute while repeatedly deleting and correcting avoidable mistakes.',
];

export function generateRandomWordsPassage(wordCount: number): string {
  const words: string[] = [];
  let prev = '';
  for (let i = 0; i < wordCount; i++) {
    let pick = RANDOM_WORDS_POOL[Math.floor(Math.random() * RANDOM_WORDS_POOL.length)];
    if (pick === prev) {
      pick = RANDOM_WORDS_POOL[(RANDOM_WORDS_POOL.indexOf(pick) + 7) % RANDOM_WORDS_POOL.length];
    }
    words.push(pick);
    prev = pick;
  }
  return words.join(' ');
}

export function generateCertificationPassage(durationSeconds: number): string {
  const shuffled = [...CERT_PASSAGES].sort(() => Math.random() - 0.5);
  const neededChars = Math.max(450, Math.ceil((durationSeconds / 60) * 650));
  let passage = '';
  let idx = 0;
  while (passage.length < neededChars) {
    passage = passage ? `${passage} ${shuffled[idx % shuffled.length]}` : shuffled[idx % shuffled.length];
    idx++;
  }
  return passage;
}

export function generateCertificateCode(): string {
  const year = new Date().getFullYear();
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i++) {
    suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return `TP-${year}-${suffix}`;
}

export function todayDateStr(): string {
  return new Date().toISOString().slice(0, 10);
}
