import { FINGER_META, FingerId, findKeyForChar, getKeyboardRows, KeyboardLayoutId } from '../lib/layouts';

interface Props {
  layout: KeyboardLayoutId;
  nextChar?: string;
  lastPressedKey?: string | null;
  lastWasError?: boolean;
  showHands?: boolean;
}

const LEFT_HAND_FINGERS: { id: FingerId; cx: number; cy: number; rx: number; ry: number; label: string }[] = [
  { id: 'L_PINKY', cx: 24, cy: 52, rx: 8, ry: 22, label: 'P' },
  { id: 'L_RING', cx: 43, cy: 36, rx: 9, ry: 30, label: 'R' },
  { id: 'L_MIDDLE', cx: 64, cy: 29, rx: 9.5, ry: 34, label: 'M' },
  { id: 'L_INDEX', cx: 85, cy: 38, rx: 9.5, ry: 29, label: 'I' },
  { id: 'THUMB', cx: 109, cy: 76, rx: 10, ry: 19, label: 'T' },
];

const RIGHT_HAND_FINGERS: { id: FingerId; cx: number; cy: number; rx: number; ry: number; label: string }[] = [
  { id: 'THUMB', cx: 21, cy: 76, rx: 10, ry: 19, label: 'T' },
  { id: 'R_INDEX', cx: 45, cy: 38, rx: 9.5, ry: 29, label: 'I' },
  { id: 'R_MIDDLE', cx: 66, cy: 29, rx: 9.5, ry: 34, label: 'M' },
  { id: 'R_RING', cx: 87, cy: 36, rx: 9, ry: 30, label: 'R' },
  { id: 'R_PINKY', cx: 106, cy: 52, rx: 8, ry: 22, label: 'P' },
];

export function VirtualKeyboard({ layout, nextChar = '', lastPressedKey, lastWasError, showHands = true }: Props) {
  const rows = getKeyboardRows(layout);
  const target = nextChar ? findKeyForChar(nextChar, layout) : null;
  const activeFinger = target?.keyDef.finger;
  const activeFingerMeta = activeFinger ? FINGER_META[activeFinger] : null;

  const isTargetKey = (label: string, code: string) => {
    if (!target) return false;
    if (target.needsShift && target.shiftSide === code) return true;
    if (target.keyDef.code === code) return true;
    if (target.keyDef.label.length === 1 && label === target.keyDef.label) return true;
    return false;
  };

  return (
    <div className="space-y-4">
      {activeFingerMeta && nextChar && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs dark:border-navy-700 dark:bg-navy-900/70">
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full" style={{ backgroundColor: activeFingerMeta.hex }} />
            <span className="font-semibold text-navy-900 dark:text-white">
              Press{' '}
              <kbd className="mx-1 rounded-md border border-slate-300 bg-white px-2 py-0.5 font-mono text-sm font-bold text-brand-purple shadow-sm dark:border-navy-600 dark:bg-navy-800 dark:text-brand-violet">
                {nextChar === ' ' ? 'Space' : nextChar === '\n' ? 'Enter' : nextChar}
              </kbd>
              {target?.needsShift ? ` + ${target.shiftSide === 'ShiftLeft' ? 'Left Shift' : 'Right Shift'}` : ''}
            </span>
          </div>
          <span className="text-slate-600 dark:text-slate-300">
            Use your <strong className="text-navy-900 dark:text-white">{activeFingerMeta.name}</strong> ({activeFingerMeta.hand})
          </span>
        </div>
      )}

      {/* Virtual Keyboard */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-slate-100/90 p-3 shadow-inner dark:border-navy-700 dark:bg-navy-950/90">
        <div className="mx-auto flex min-w-[660px] max-w-4xl flex-col gap-1.5">
          {rows.map((row, rIdx) => (
            <div key={rIdx} className="flex gap-1.5">
              {row.map((key) => {
                const targeted = isTargetKey(key.label, key.code);
                const pressed =
                  lastPressedKey &&
                  (lastPressedKey.toLowerCase() === key.label.toLowerCase() ||
                    (lastPressedKey === ' ' && key.code === 'Space') ||
                    (lastPressedKey === '\n' && key.code === 'Enter'));
                const fingerMeta = FINGER_META[key.finger];

                return (
                  <div
                    key={key.code}
                    style={{ flex: key.width || 1 }}
                    className={`relative flex h-11 flex-col items-center justify-center rounded-xl border text-xs font-semibold transition-all duration-100 select-none ${
                      targeted
                        ? 'scale-[1.04] border-brand-purple bg-gradient-to-b from-brand-purple to-brand-indigo text-white shadow-lg ring-2 ring-brand-violet/50'
                        : pressed && lastWasError
                          ? 'border-rose-500 bg-rose-500 text-white shadow-md'
                          : pressed
                            ? 'border-emerald-500 bg-emerald-500 text-white shadow-md'
                            : fingerMeta.colorClass
                    }`}
                  >
                    {key.shiftLabel && key.label.length === 1 && !/[a-z]/.test(key.label) && (
                      <span className="text-[9px] leading-none opacity-65">{key.shiftLabel}</span>
                    )}
                    <span className={key.label.length === 1 ? 'font-mono text-sm uppercase' : 'text-[11px]'}>
                      {key.label}
                    </span>
                    {key.homeBump && (
                      <span
                        className={`mt-0.5 h-0.5 w-3 rounded-full ${targeted ? 'bg-white' : 'bg-current opacity-50'}`}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Hand Finger Placement Guide */}
      {showHands && (
        <div className="rounded-2xl border border-slate-200 bg-white px-4 py-4 dark:border-navy-700 dark:bg-navy-900/70">
          <p className="mb-3 text-center text-[11px] font-semibold uppercase tracking-widest text-slate-500 dark:text-slate-400">
            Finger Placement Guide
          </p>
          <div className="flex flex-wrap items-center justify-center gap-8 sm:gap-14">
            {/* Left Hand */}
            <div className="text-center">
              <svg viewBox="0 0 130 130" className="mx-auto h-28 w-28">
                <ellipse cx="62" cy="96" rx="40" ry="28" className="fill-amber-100 stroke-amber-300 dark:fill-navy-800 dark:stroke-navy-600" strokeWidth="2" />
                {LEFT_HAND_FINGERS.map((f) => {
                  const isActive = activeFinger === f.id;
                  const meta = FINGER_META[f.id];
                  return (
                    <g key={f.id}>
                      <ellipse
                        cx={f.cx}
                        cy={f.cy}
                        rx={f.rx}
                        ry={f.ry}
                        fill={isActive ? meta.hex : undefined}
                        className={isActive ? '' : 'fill-amber-100 stroke-amber-300 dark:fill-navy-800 dark:stroke-navy-600'}
                        stroke={isActive ? '#ffffff' : undefined}
                        strokeWidth={isActive ? 2.5 : 2}
                        style={isActive ? { filter: 'drop-shadow(0 0 8px rgba(124,58,237,0.65))' } : undefined}
                      />
                      {isActive && (
                        <circle cx={f.cx} cy={f.cy - f.ry + 10} r="10" fill="none" stroke={meta.hex} strokeWidth="2.5" opacity="0.7" />
                      )}
                    </g>
                  );
                })}
              </svg>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Left Hand</span>
            </div>

            {/* Legend */}
            <div className="grid grid-cols-2 gap-x-5 gap-y-1.5 text-xs">
              {(['L_PINKY', 'R_PINKY', 'L_RING', 'R_RING', 'L_MIDDLE', 'R_MIDDLE', 'L_INDEX', 'R_INDEX', 'THUMB'] as FingerId[]).map((fid) => (
                <div key={fid} className={`flex items-center gap-2 ${activeFinger === fid ? 'font-bold text-navy-900 dark:text-white' : 'text-slate-500 dark:text-slate-400'}`}>
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: FINGER_META[fid].hex }} />
                  {FINGER_META[fid].name}
                </div>
              ))}
            </div>

            {/* Right Hand */}
            <div className="text-center">
              <svg viewBox="0 0 130 130" className="mx-auto h-28 w-28">
                <ellipse cx="68" cy="96" rx="40" ry="28" className="fill-amber-100 stroke-amber-300 dark:fill-navy-800 dark:stroke-navy-600" strokeWidth="2" />
                {RIGHT_HAND_FINGERS.map((f) => {
                  const isActive = activeFinger === f.id;
                  const meta = FINGER_META[f.id];
                  return (
                    <g key={f.id}>
                      <ellipse
                        cx={f.cx}
                        cy={f.cy}
                        rx={f.rx}
                        ry={f.ry}
                        fill={isActive ? meta.hex : undefined}
                        className={isActive ? '' : 'fill-amber-100 stroke-amber-300 dark:fill-navy-800 dark:stroke-navy-600'}
                        stroke={isActive ? '#ffffff' : undefined}
                        strokeWidth={isActive ? 2.5 : 2}
                        style={isActive ? { filter: 'drop-shadow(0 0 8px rgba(124,58,237,0.65))' } : undefined}
                      />
                      {isActive && (
                        <circle cx={f.cx} cy={f.cy - f.ry + 10} r="10" fill="none" stroke={meta.hex} strokeWidth="2.5" opacity="0.7" />
                      )}
                    </g>
                  );
                })}
              </svg>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Right Hand</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
