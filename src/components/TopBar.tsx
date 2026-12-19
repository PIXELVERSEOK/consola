import { useEffect, useState } from 'react';
import { Gamepad2 } from 'lucide-react';
import { ConnectedGamepadInfo, SectionId } from '../types/evo';
import { PlatformConnectionState } from '../types/platform';
import { Dictionary } from '../data/i18n';

interface TopBarProps {
  activeSection: SectionId;
  onSelectSection: (section: SectionId) => void;
  onOpenControllers: () => void;
  onOpenSystem: () => void;
  dict: Dictionary;
  gamepads: ConnectedGamepadInfo[];
  connection: PlatformConnectionState;
}

const SECTIONS: SectionId[] = [
  'home',
  'library',
  'consoles',
  'emulators',
  'performance',
  'settings',
];

export function TopBar({
  activeSection,
  onSelectSection,
  onOpenControllers,
  onOpenSystem,
  dict,
  gamepads,
  connection,
}: TopBarProps) {
  const [clockText, setClockText] = useState<string>(() => formatClock(new Date()));

  useEffect(() => {
    const id = window.setInterval(() => {
      setClockText(formatClock(new Date()));
    }, 30000);
    return () => window.clearInterval(id);
  }, []);

  const statusLabel =
    connection.mode === 'demo'
      ? 'DEMO'
      : connection.status === 'CONNECTED'
      ? 'LINUX · ON'
      : connection.status === 'CONNECTING'
      ? 'LINUX · …'
      : connection.status === 'ERROR'
      ? 'LINUX · ERR'
      : 'LINUX · OFF';

  const statusColor =
    connection.status === 'CONNECTED'
      ? 'text-[#0EA5FF]'
      : connection.status === 'ERROR'
      ? 'text-red-400'
      : connection.status === 'CONNECTING'
      ? 'text-[#F5E100]'
      : 'text-[#9CA3AF]';

  return (
    <header className="sticky top-0 z-40 h-16 w-full border-b border-white/[0.07] bg-[#070709]/85 backdrop-blur-xl">
      <div className="mx-auto flex h-full max-w-[1640px] items-center justify-between gap-6 px-5 sm:px-8 lg:px-14">
        {/* Zone 1: Single-line EVO Display Wordmark */}
        <button
          type="button"
          onClick={() => onSelectSection('home')}
          className="font-display group relative flex h-10 shrink-0 items-center whitespace-nowrap text-[32px] font-extrabold tracking-[0.16em] text-[#F5E100] transition-opacity hover:opacity-90"
          aria-label="EVO CONSOLE OS Home"
        >
          <span>EVO</span>
        </button>

        {/* Zone 2: Primary OS Navigation */}
        <nav
          aria-label="Primary"
          className="no-scrollbar flex h-full items-center gap-5 overflow-x-auto sm:gap-8"
        >
          {SECTIONS.map((section) => {
            const isActive = activeSection === section;
            return (
              <button
                key={section}
                type="button"
                onClick={() => onSelectSection(section)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex h-full shrink-0 items-center whitespace-nowrap px-0.5 text-[12px] font-semibold tracking-[0.12em] transition-colors sm:text-[13px] ${
                  isActive
                    ? 'text-[#F4F4F6]'
                    : 'text-[#8C93A3] hover:text-[#E5E7EB]'
                }`}
              >
                <span>{dict.nav[section]}</span>
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-0 bottom-0 h-[2px] origin-center transition-transform duration-200 ${
                    isActive
                      ? 'scale-x-100 bg-[#F5E100]'
                      : 'scale-x-0 bg-white/30'
                  }`}
                />
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Real connection link, controller affordance & clock */}
        <div className="flex shrink-0 items-center gap-3 sm:gap-5">
          <button
            type="button"
            onClick={onOpenSystem}
            title={
              connection.errorMessage ||
              `${connection.mode.toUpperCase()} · ${connection.status}`
            }
            className={`font-mono-tabular hidden text-[11px] font-medium tracking-[0.1em] transition-opacity hover:opacity-80 lg:inline whitespace-nowrap shrink-0 ${statusColor}`}
          >
            {statusLabel}
          </button>

          <button
            type="button"
            onClick={onOpenControllers}
            title={
              gamepads.length > 0
                ? `${dict.controls.gamepadConnected}: ${gamepads[0].id}`
                : dict.controls.noGamepad
            }
            className={`flex h-9 items-center gap-2 rounded-sm px-2.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
              gamepads.length > 0
                ? 'bg-[#0EA5FF]/15 text-[#0EA5FF] hover:bg-[#0EA5FF]/25'
                : 'bg-white/[0.04] text-[#9CA3AF] hover:bg-white/[0.09] hover:text-[#F4F4F6]'
            }`}
          >
            <Gamepad2 className="h-4 w-4" aria-hidden="true" />
            <span className="font-mono-tabular hidden md:inline">
              {gamepads.length}
            </span>
          </button>

          <span className="font-mono-tabular hidden text-[13px] font-medium text-[#D1D5DB] sm:inline whitespace-nowrap shrink-0">
            {clockText}
          </span>
        </div>
      </div>
    </header>
  );
}

function formatClock(date: Date): string {
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}
