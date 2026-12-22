import { ButtonHTMLAttributes, ReactNode } from 'react';

export const EVO_INPUT_CLASS =
  'h-11 rounded-full bg-[#101116] px-4 text-sm text-[#F5F2EB] ring-1 ring-inset ring-white/[0.1] transition-all placeholder:text-[#7E808C] focus:bg-[#14161D] focus:ring-[#FF4D2E]/80 focus:outline-none';

export const EVO_SELECT_CLASS =
  'evo-select h-11 cursor-pointer rounded-full bg-[#101116] pl-4 text-sm text-[#F5F2EB] ring-1 ring-inset ring-white/[0.1] transition-all hover:ring-white/[0.22] focus:ring-[#FF4D2E]/80 focus:outline-none';

/**
 * Editorial console page header — generous breathing room, oversized condensed display title.
 */
export function ConsolePageHeader({
  title,
  subtitle,
  kicker,
  actions,
}: {
  title: string;
  subtitle?: string;
  kicker?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="flex flex-col gap-5 pb-2 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {kicker && (
          <p className="font-mono-tabular mb-2 inline-flex items-center gap-2 text-[11px] font-semibold tracking-[0.18em] text-[#FF4D2E] uppercase">
            <span aria-hidden="true" className="h-[2px] w-5 rounded-full bg-[#FF4D2E]" />
            <span>{kicker}</span>
          </p>
        )}
        <h1 className="font-display text-5xl leading-[0.88] font-extrabold tracking-[0.02em] text-[#F5F2EB] sm:text-6xl lg:text-[68px]">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#9B9CA6]">{subtitle}</p>
        )}
      </div>
      {actions && (
        <div className="flex shrink-0 flex-wrap items-center gap-2.5">{actions}</div>
      )}
    </header>
  );
}

/**
 * Clean section header without boxy clutter.
 */
export function ConsoleSectionHeader({
  title,
  meta,
  action,
  accentColor,
}: {
  title: string;
  meta?: string;
  action?: ReactNode;
  accentColor?: string;
}) {
  return (
    <div className="flex items-end justify-between gap-4 pb-1">
      <div className="flex min-w-0 items-baseline gap-3">
        {accentColor && (
          <span
            aria-hidden="true"
            className="h-2.5 w-2.5 shrink-0 self-center rounded-full"
            style={{ backgroundColor: accentColor }}
          />
        )}
        <h2 className="font-display truncate text-3xl leading-none font-extrabold tracking-[0.04em] text-[#F5F2EB] sm:text-[34px]">
          {title}
        </h2>
        {meta && (
          <span className="font-mono-tabular shrink-0 text-xs font-medium text-[#8C8E9A]">
            {meta}
          </span>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

type ConsoleButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'platinum';
type ConsoleButtonSize = 'sm' | 'md' | 'lg';

interface ConsoleButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ConsoleButtonVariant;
  size?: ConsoleButtonSize;
}

const BUTTON_VARIANT_STYLES: Record<ConsoleButtonVariant, string> = {
  primary:
    'bg-[#FF4D2E] text-[#F5F2EB] font-bold shadow-[0_10px_28px_rgba(255,77,46,0.28)] hover:bg-[#FF6144] active:scale-[0.97]',
  platinum:
    'bg-[#F5F2EB] text-[#09090B] font-bold shadow-[0_10px_26px_rgba(245,242,235,0.14)] hover:bg-white active:scale-[0.97]',
  secondary:
    'bg-white/[0.075] text-[#F5F2EB] font-semibold ring-1 ring-inset ring-white/[0.12] hover:bg-white/[0.14] hover:ring-white/[0.24] active:scale-[0.97]',
  ghost:
    'bg-transparent text-[#B8BAC4] font-semibold hover:bg-white/[0.08] hover:text-[#F5F2EB] active:scale-[0.97]',
  danger:
    'bg-red-500/[0.16] text-red-200 font-semibold ring-1 ring-inset ring-red-400/40 hover:bg-red-500/[0.26] active:scale-[0.97]',
};

const BUTTON_SIZE_STYLES: Record<ConsoleButtonSize, string> = {
  sm: 'h-9 px-4 text-xs gap-1.5',
  md: 'h-11 px-5 text-xs sm:text-sm gap-2',
  lg: 'h-12 px-7 text-sm gap-2.5',
};

export function ConsoleButton({
  variant = 'secondary',
  size = 'md',
  className = '',
  type = 'button',
  ...rest
}: ConsoleButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex shrink-0 items-center justify-center rounded-full tracking-[0.015em] whitespace-nowrap transition-[transform,background-color,color,box-shadow,filter] duration-150 disabled:pointer-events-none disabled:opacity-45 ${BUTTON_VARIANT_STYLES[variant]} ${BUTTON_SIZE_STYLES[size]} ${className}`}
      {...rest}
    />
  );
}

/**
 * Hardware-style rounded pill toggle switch.
 */
export function ConsoleSwitch({
  label,
  description,
  checked,
  onChange,
  compact = false,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  compact?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`group flex w-full items-center justify-between gap-4 rounded-2xl text-left transition-colors ${
        compact
          ? 'bg-[#101116] px-4 py-3 ring-1 ring-inset ring-white/[0.07] hover:bg-[#171921] hover:ring-white/[0.14]'
          : 'bg-[#13141B] px-5 py-4 ring-1 ring-inset ring-white/[0.08] hover:bg-[#1A1C25] hover:ring-white/[0.16]'
      }`}
    >
      <div className="min-w-0">
        <p className="text-sm font-semibold text-[#F5F2EB]">{label}</p>
        {description && (
          <p className="mt-0.5 text-xs leading-relaxed text-[#9B9CA6]">{description}</p>
        )}
      </div>
      <span
        aria-hidden="true"
        className={`relative h-7 w-12 shrink-0 rounded-full transition-colors duration-200 ${
          checked ? 'bg-[#FF4D2E]' : 'bg-white/[0.14]'
        }`}
      >
        <span
          className={`absolute top-1 h-5 w-5 rounded-full bg-[#F5F2EB] shadow-md transition-transform duration-200 ${
            checked ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </span>
    </button>
  );
}

/**
 * Warm rounded empty state card preserving strict data honesty.
 */
export function ConsoleEmptyState({
  icon,
  title,
  description,
  action,
  accent = 'blue',
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
  accent?: 'blue' | 'yellow' | 'neutral';
}) {
  const glow =
    accent === 'yellow'
      ? 'rgba(255,77,46,0.12)'
      : accent === 'blue'
      ? 'rgba(45,212,191,0.11)'
      : 'rgba(255,255,255,0.05)';
  const iconTone =
    accent === 'yellow'
      ? 'text-[#FF4D2E] ring-[#FF4D2E]/30 bg-[#FF4D2E]/[0.1]'
      : accent === 'blue'
      ? 'text-[#2DD4BF] ring-[#2DD4BF]/30 bg-[#2DD4BF]/[0.1]'
      : 'text-[#B8BAC4] ring-white/[0.14] bg-white/[0.06]';

  return (
    <div
      className="evo-panel flex flex-col items-center justify-center rounded-3xl px-6 py-16 text-center"
      style={{
        backgroundImage: `radial-gradient(ellipse 60% 65% at 50% 0%, ${glow}, transparent 70%), linear-gradient(165deg, rgba(24,26,33,0.94) 0%, rgba(13,14,18,0.98) 100%)`,
      }}
    >
      <div
        className={`flex h-16 w-16 items-center justify-center rounded-2xl ring-1 ring-inset ${iconTone}`}
      >
        {icon}
      </div>
      <h2 className="font-display mt-5 text-4xl font-extrabold tracking-wide text-[#F5F2EB]">
        {title}
      </h2>
      <p className="mt-2.5 max-w-lg text-sm leading-relaxed text-[#9B9CA6]">{description}</p>
      {action && <div className="mt-7 flex flex-wrap justify-center gap-3">{action}</div>}
    </div>
  );
}

/**
 * Tactile pill keycap / controller glyph.
 */
export function ConsoleKbd({
  children,
  tone = 'neutral',
}: {
  children: ReactNode;
  tone?: 'neutral' | 'yellow' | 'blue';
}) {
  const toneClass =
    tone === 'yellow'
      ? 'bg-[#FF4D2E] text-[#F5F2EB] ring-[#FF4D2E]'
      : tone === 'blue'
      ? 'bg-[#2DD4BF]/20 text-[#2DD4BF] ring-[#2DD4BF]/40'
      : 'bg-white/[0.1] text-[#F5F2EB] ring-white/[0.14]';
  return (
    <kbd
      className={`font-mono-tabular inline-flex min-w-[24px] shrink-0 items-center justify-center rounded-full px-2 py-0.5 text-[11px] font-bold ring-1 ring-inset ${toneClass}`}
    >
      {children}
    </kbd>
  );
}
