export const WORD_BANKS: Record<'easy' | 'medium' | 'hard', string[]> = {
  easy: [
    'cat', 'dog', 'sun', 'map', 'key', 'run', 'cup', 'red', 'hat', 'box', 'pen', 'jam',
    'sky', 'fly', 'win', 'top', 'air', 'ice', 'joy', 'low', 'new', 'old', 'row', 'sea',
    'zip', 'day', 'fun', 'get', 'ink', 'kit', 'lip', 'net', 'oak', 'pad', 'tag', 'web',
  ],
  medium: [
    'focus', 'speed', 'track', 'river', 'cloud', 'storm', 'pixel', 'magic', 'shift',
    'pulse', 'drift', 'brave', 'crown', 'flame', 'glide', 'laser', 'quest', 'robot',
    'solar', 'tempo', 'ultra', 'vivid', 'world', 'youth', 'alpha', 'blend', 'cyber',
    'delta', 'ember', 'frame', 'graph', 'hyper', 'input', 'joker', 'karma', 'logic',
  ],
  hard: [
    'algorithm', 'architecture', 'benchmark', 'calibration', 'consistency', 'dashboard',
    'efficiency', 'encryption', 'framework', 'gradient', 'heuristic', 'innovation',
    'javascript', 'keyboardist', 'middleware', 'navigation', 'optimization', 'precision',
    'quantum', 'repository', 'scalability', 'telemetry', 'typescript', 'velocity',
    'workflow', 'synchronization', 'authentication', 'responsibility', 'determination',
  ],
};

export const PUZZLE_WORDS = [
  { word: 'keyboard', hint: 'Primary typing hardware device' },
  { word: 'accuracy', hint: 'Measure of error-free typing' },
  { word: 'velocity', hint: 'Speed with direction and momentum' },
  { word: 'champion', hint: 'First-place winner of a race' },
  { word: 'momentum', hint: 'Unstoppable forward progress' },
  { word: 'practice', hint: 'Repeated exercise to master a skill' },
  { word: 'language', hint: 'System of written and spoken words' },
  { word: 'progress', hint: 'Steady movement toward a goal' },
  { word: 'protocol', hint: 'Formal set of digital rules' },
  { word: 'database', hint: 'Structured persistent storage' },
  { word: 'certificate', hint: 'Official proof of skill achievement' },
  { word: 'discipline', hint: 'Focused daily training habit' },
  { word: 'function', hint: 'Reusable block of program code' },
  { word: 'harmony', hint: 'Smooth rhythm and balance' },
  { word: 'security', hint: 'Protection against threats' },
];

export const TYPING_THEMES = [
  { id: 'navy-royal', name: 'Navy Royal', bg: '#0b1533', accent: '#a78bfa' },
  { id: 'purple-dusk', name: 'Purple Dusk', bg: '#1e1538', accent: '#c084fc' },
  { id: 'clean-light', name: 'Clean White', bg: '#ffffff', accent: '#7c3aed' },
  { id: 'ocean-slate', name: 'Ocean Slate', bg: '#0b2239', accent: '#38bdf8' },
  { id: 'midnight-gold', name: 'Midnight Gold', bg: '#111827', accent: '#d4a843' },
];

export const DEMO_PASSAGE =
  'Master your keyboard with calm accuracy and steady rhythm. Every clean keystroke builds lasting muscle memory and unlocks your true potential.';
