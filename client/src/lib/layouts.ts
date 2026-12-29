export type KeyboardLayoutId = 'QWERTY' | 'DVORAK' | 'COLEMAK' | 'AZERTY';

export type FingerId =
  | 'L_PINKY'
  | 'L_RING'
  | 'L_MIDDLE'
  | 'L_INDEX'
  | 'THUMB'
  | 'R_INDEX'
  | 'R_MIDDLE'
  | 'R_RING'
  | 'R_PINKY';

export interface KeyDef {
  label: string;
  shiftLabel?: string;
  code: string;
  width?: number; // relative unit width
  finger: FingerId;
  homeBump?: boolean;
}

export const FINGER_META: Record<FingerId, { name: string; hand: string; colorClass: string; hex: string }> = {
  L_PINKY: { name: 'Left Pinky', hand: 'Left hand', colorClass: 'bg-rose-100 border-rose-300 text-rose-900 dark:bg-rose-950/60 dark:border-rose-700 dark:text-rose-200', hex: '#f43f5e' },
  L_RING: { name: 'Left Ring', hand: 'Left hand', colorClass: 'bg-amber-100 border-amber-300 text-amber-900 dark:bg-amber-950/60 dark:border-amber-700 dark:text-amber-200', hex: '#f59e0b' },
  L_MIDDLE: { name: 'Left Middle', hand: 'Left hand', colorClass: 'bg-emerald-100 border-emerald-300 text-emerald-900 dark:bg-emerald-950/60 dark:border-emerald-700 dark:text-emerald-200', hex: '#10b981' },
  L_INDEX: { name: 'Left Index', hand: 'Left hand', colorClass: 'bg-sky-100 border-sky-300 text-sky-900 dark:bg-sky-950/60 dark:border-sky-700 dark:text-sky-200', hex: '#0ea5e9' },
  THUMB: { name: 'Thumbs', hand: 'Either thumb', colorClass: 'bg-slate-100 border-slate-300 text-slate-800 dark:bg-navy-800 dark:border-navy-600 dark:text-slate-200', hex: '#64748b' },
  R_INDEX: { name: 'Right Index', hand: 'Right hand', colorClass: 'bg-indigo-100 border-indigo-300 text-indigo-900 dark:bg-indigo-950/60 dark:border-indigo-700 dark:text-indigo-200', hex: '#6366f1' },
  R_MIDDLE: { name: 'Right Middle', hand: 'Right hand', colorClass: 'bg-violet-100 border-violet-300 text-violet-900 dark:bg-violet-950/60 dark:border-violet-700 dark:text-violet-200', hex: '#8b5cf6' },
  R_RING: { name: 'Right Ring', hand: 'Right hand', colorClass: 'bg-fuchsia-100 border-fuchsia-300 text-fuchsia-900 dark:bg-fuchsia-950/60 dark:border-fuchsia-700 dark:text-fuchsia-200', hex: '#d946ef' },
  R_PINKY: { name: 'Right Pinky', hand: 'Right hand', colorClass: 'bg-pink-100 border-pink-300 text-pink-900 dark:bg-pink-950/60 dark:border-pink-700 dark:text-pink-200', hex: '#ec4899' },
};

const ROW_NUMS: KeyDef[] = [
  { label: '`', shiftLabel: '~', code: 'Backquote', finger: 'L_PINKY' },
  { label: '1', shiftLabel: '!', code: 'Digit1', finger: 'L_PINKY' },
  { label: '2', shiftLabel: '@', code: 'Digit2', finger: 'L_RING' },
  { label: '3', shiftLabel: '#', code: 'Digit3', finger: 'L_MIDDLE' },
  { label: '4', shiftLabel: '$', code: 'Digit4', finger: 'L_INDEX' },
  { label: '5', shiftLabel: '%', code: 'Digit5', finger: 'L_INDEX' },
  { label: '6', shiftLabel: '^', code: 'Digit6', finger: 'R_INDEX' },
  { label: '7', shiftLabel: '&', code: 'Digit7', finger: 'R_INDEX' },
  { label: '8', shiftLabel: '*', code: 'Digit8', finger: 'R_MIDDLE' },
  { label: '9', shiftLabel: '(', code: 'Digit9', finger: 'R_RING' },
  { label: '0', shiftLabel: ')', code: 'Digit0', finger: 'R_PINKY' },
  { label: '-', shiftLabel: '_', code: 'Minus', finger: 'R_PINKY' },
  { label: '=', shiftLabel: '+', code: 'Equal', finger: 'R_PINKY' },
  { label: '⌫', code: 'Backspace', width: 1.8, finger: 'R_PINKY' },
];

const LETTER_ROWS: Record<KeyboardLayoutId, [string[], string[], string[]]> = {
  QWERTY: [
    ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p', '[', ']', '\\'],
    ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', ';', "'"],
    ['z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', '/'],
  ],
  DVORAK: [
    ["'", ',', '.', 'p', 'y', 'f', 'g', 'c', 'r', 'l', '/', '=', '\\'],
    ['a', 'o', 'e', 'u', 'i', 'd', 'h', 't', 'n', 's', '-'],
    [';', 'q', 'j', 'k', 'x', 'b', 'm', 'w', 'v', 'z'],
  ],
  COLEMAK: [
    ['q', 'w', 'f', 'p', 'g', 'j', 'l', 'u', 'y', ';', '[', ']', '\\'],
    ['a', 'r', 's', 't', 'd', 'h', 'n', 'e', 'i', 'o', "'"],
    ['z', 'x', 'c', 'v', 'b', 'k', 'm', ',', '.', '/'],
  ],
  AZERTY: [
    ['a', 'z', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p', '^', '$', '*'],
    ['q', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', 'm', "'"],
    ['w', 'x', 'c', 'v', 'b', 'n', ',', ';', ':', '!'],
  ],
};

const SHIFT_MAP: Record<string, string> = {
  '`': '~', '1': '!', '2': '@', '3': '#', '4': '$', '5': '%', '6': '^', '7': '&', '8': '*', '9': '(', '0': ')',
  '-': '_', '=': '+', '[': '{', ']': '}', '\\': '|', ';': ':', "'": '"', ',': '<', '.': '>', '/': '?',
};

const ROW1_FINGERS: FingerId[] = ['L_PINKY', 'L_RING', 'L_MIDDLE', 'L_INDEX', 'L_INDEX', 'R_INDEX', 'R_INDEX', 'R_MIDDLE', 'R_RING', 'R_PINKY', 'R_PINKY', 'R_PINKY', 'R_PINKY'];
const ROW2_FINGERS: FingerId[] = ['L_PINKY', 'L_RING', 'L_MIDDLE', 'L_INDEX', 'L_INDEX', 'R_INDEX', 'R_INDEX', 'R_MIDDLE', 'R_RING', 'R_PINKY', 'R_PINKY'];
const ROW3_FINGERS: FingerId[] = ['L_PINKY', 'L_RING', 'L_MIDDLE', 'L_INDEX', 'L_INDEX', 'R_INDEX', 'R_INDEX', 'R_MIDDLE', 'R_RING', 'R_PINKY'];

export function getKeyboardRows(layout: KeyboardLayoutId): KeyDef[][] {
  const [r1, r2, r3] = LETTER_ROWS[layout] || LETTER_ROWS.QWERTY;
  return [
    ROW_NUMS,
    [
      { label: 'Tab', code: 'Tab', width: 1.45, finger: 'L_PINKY' },
      ...r1.map((ch, i) => ({
        label: ch,
        shiftLabel: SHIFT_MAP[ch] || ch.toUpperCase(),
        code: `R1_${i}`,
        width: i === r1.length - 1 ? 1.35 : 1,
        finger: ROW1_FINGERS[i],
      })),
    ],
    [
      { label: 'Caps', code: 'CapsLock', width: 1.7, finger: 'L_PINKY' },
      ...r2.map((ch, i) => ({
        label: ch,
        shiftLabel: SHIFT_MAP[ch] || ch.toUpperCase(),
        code: `R2_${i}`,
        finger: ROW2_FINGERS[i],
        homeBump: i === 3 || i === 6,
      })),
      { label: 'Enter', code: 'Enter', width: 2.0, finger: 'R_PINKY' },
    ],
    [
      { label: 'Shift', code: 'ShiftLeft', width: 2.2, finger: 'L_PINKY' },
      ...r3.map((ch, i) => ({
        label: ch,
        shiftLabel: SHIFT_MAP[ch] || ch.toUpperCase(),
        code: `R3_${i}`,
        finger: ROW3_FINGERS[i],
      })),
      { label: 'Shift', code: 'ShiftRight', width: 2.5, finger: 'R_PINKY' },
    ],
    [
      { label: 'Ctrl', code: 'ControlLeft', width: 1.3, finger: 'L_PINKY' },
      { label: 'Alt', code: 'AltLeft', width: 1.3, finger: 'THUMB' },
      { label: 'Space', code: 'Space', width: 6.4, finger: 'THUMB' },
      { label: 'Alt', code: 'AltRight', width: 1.3, finger: 'THUMB' },
      { label: 'Ctrl', code: 'ControlRight', width: 1.3, finger: 'R_PINKY' },
    ],
  ];
}

export function findKeyForChar(char: string, layout: KeyboardLayoutId): { keyDef: KeyDef; needsShift: boolean; shiftSide: 'ShiftLeft' | 'ShiftRight' | null } | null {
  if (!char) return null;
  if (char === ' ') {
    return { keyDef: { label: 'Space', code: 'Space', finger: 'THUMB' }, needsShift: false, shiftSide: null };
  }
  if (char === '\n') {
    return { keyDef: { label: 'Enter', code: 'Enter', finger: 'R_PINKY' }, needsShift: false, shiftSide: null };
  }

  const rows = getKeyboardRows(layout);
  for (const row of rows) {
    for (const k of row) {
      if (k.label.length === 1 && k.label === char) {
        return { keyDef: k, needsShift: false, shiftSide: null };
      }
      if (k.shiftLabel && k.shiftLabel === char) {
        const isLeftHand = k.finger.startsWith('L_');
        return { keyDef: k, needsShift: true, shiftSide: isLeftHand ? 'ShiftRight' : 'ShiftLeft' };
      }
    }
  }
  return null;
}
