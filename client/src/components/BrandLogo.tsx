export function BrandLogo({ size = 'md', light = false }: { size?: 'sm' | 'md' | 'lg'; light?: boolean }) {
  const box = size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-11 w-11' : 'h-9 w-9';
  const text = size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-lg';

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span
        className={`${box} inline-flex items-center justify-center rounded-xl bg-gradient-to-br from-navy-700 via-brand-indigo to-brand-purple shadow-md ring-1 ring-white/20`}
      >
        <svg viewBox="0 0 28 28" className="h-5 w-5 text-white" fill="none" stroke="currentColor" strokeWidth="2.2">
          <rect x="2.5" y="6" width="23" height="16" rx="3.5" strokeOpacity="0.9" />
          <path d="M7 11.5h2M11.5 11.5h2M16 11.5h2M20.5 11.5h0.5M7 15h2M11.5 15h2M16 15h4.5M9.5 18.5h9" strokeLinecap="round" />
        </svg>
      </span>
      <span className={`font-display font-bold tracking-tight ${text} ${light ? 'text-white' : 'text-navy-900 dark:text-white'}`}>
        Typing<span className="bg-gradient-to-r from-brand-indigo to-brand-purple bg-clip-text text-transparent">Pro</span>
      </span>
    </span>
  );
}
