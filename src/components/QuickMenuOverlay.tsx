import { useEffect, useRef } from 'react';
import {
  Home,
  Maximize2,
  Minimize2,
  Settings,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  EvoSettings,
  GameItem,
  PerformanceProfileId,
  PerformanceProfileState,
} from '../types/evo';
import { PerformanceProfileResult, PlatformConnectionState } from '../types/platform';
import { CONSOLES_BY_ID } from '../data/consoles';
import { Dictionary } from '../data/i18n';
import { GameCover } from './GameCover';

interface QuickMenuOverlayProps {
  open: boolean;
  currentGame: GameItem | null;
  connection: PlatformConnectionState;
  performance: PerformanceProfileState;
  profileFeedback: PerformanceProfileResult | null;
  settings: EvoSettings;
  isFullscreen: boolean;
  dict: Dictionary;
  onClose: () => void;
  onGoHome: () => void;
  onOpenSettings: () => void;
  onUpdatePerformance: (next: PerformanceProfileState) => void;
  onUpdateSettings: (patch: Partial<EvoSettings>) => void;
  onToggleFullscreen: () => void;
}

export function QuickMenuOverlay({
  open,
  currentGame,
  connection,
  performance,
  profileFeedback,
  settings,
  isFullscreen,
  dict,
  onClose,
  onGoHome,
  onOpenSettings,
  onUpdatePerformance,
  onUpdateSettings,
  onToggleFullscreen,
}: QuickMenuOverlayProps) {
  const firstBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (open) {
      window.setTimeout(() => firstBtnRef.current?.focus(), 20);
    }
  }, [open]);

  if (!open) return null;

  const profiles: { id: PerformanceProfileId; label: string }[] = [
    { id: 'silent', label: dict.performance.profileSilent },
    { id: 'balanced', label: dict.performance.profileBalanced },
    { id: 'performance', label: dict.performance.profilePerf },
    { id: 'custom', label: dict.performance.profileCustom },
  ];

  const isLinuxConnected =
    connection.mode === 'linux' && connection.status === 'CONNECTED';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="evo-quick-menu-title"
      className="fixed inset-0 z-[60] flex justify-end bg-[#040406]/78 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="evo-modal-enter flex h-full w-full max-w-[430px] flex-col justify-between overflow-y-auto border-l border-white/[0.1] bg-[#090B10] shadow-[-24px_0_72px_rgba(0,0,0,0.85)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="space-y-7 p-6 sm:p-7">
          {/* Header */}
          <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] pb-5">
            <div>
              <h2
                id="evo-quick-menu-title"
                className="font-display text-3xl font-extrabold tracking-[0.06em] text-[#F5E100]"
              >
                {dict.quickMenu.title}
              </h2>
              <p className="mt-1 text-xs text-[#8C93A3]">{dict.quickMenu.subtitle}</p>
            </div>
            <button
              ref={firstBtnRef}
              type="button"
              onClick={onClose}
              aria-label={dict.quickMenu.close}
              className="flex h-10 w-10 shrink-0 items-center justify-center bg-white/[0.05] text-[#D1D5DB] transition-colors hover:bg-[#F5E100] hover:text-[#070709]"
            >
              <X className="h-4.5 w-4.5" aria-hidden="true" />
            </button>
          </div>

          {/* Primary Quick Navigation */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => {
                onClose();
                onGoHome();
              }}
              className="flex h-12 items-center justify-center gap-2 bg-[#F5E100] px-4 text-xs font-bold tracking-wide text-[#070709] transition-all hover:brightness-105"
            >
              <Home className="h-4 w-4" aria-hidden="true" />
              <span>{dict.quickMenu.goHome}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenSettings();
              }}
              className="flex h-12 items-center justify-center gap-2 bg-white/[0.06] px-4 text-xs font-semibold text-[#F4F4F6] transition-colors hover:bg-white/[0.12]"
            >
              <Settings className="h-4 w-4" aria-hidden="true" />
              <span>{dict.quickMenu.openSettings}</span>
            </button>
          </div>

          {/* Active Game Context */}
          <section className="space-y-2.5">
            <p className="text-xs font-semibold tracking-[0.08em] text-[#9CA3AF]">
              {dict.quickMenu.currentGame}
            </p>
            {currentGame ? (
              <div className="flex items-center gap-3.5 bg-[#121620] p-3">
                <GameCover
                  game={currentGame}
                  role="thumb"
                  showFamilyEdge={false}
                  className="h-16 w-12 shrink-0"
                />
                <div className="min-w-0">
                  <p className="font-display truncate text-2xl font-bold text-[#F4F4F6]">
                    {currentGame.title}
                  </p>
                  <p className="text-xs text-[#9CA3AF]">
                    {CONSOLES_BY_ID[currentGame.platformId]?.shortName} · {currentGame.year}
                  </p>
                </div>
              </div>
            ) : (
              <p className="bg-[#121620] px-4 py-3.5 text-xs text-[#9CA3AF]">
                {dict.quickMenu.noActiveGame}
              </p>
            )}
          </section>

          {/* Real Connection State */}
          <section className="space-y-2 border-y border-white/[0.07] py-4">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#8C93A3]">{dict.quickMenu.connectionState}</span>
              <span
                className={`font-mono-tabular font-semibold ${
                  isLinuxConnected
                    ? 'text-[#0EA5FF]'
                    : connection.status === 'ERROR'
                    ? 'text-red-400'
                    : 'text-[#F5E100]'
                }`}
              >
                {connection.mode.toUpperCase()} · {connection.status}
              </span>
            </div>
            {connection.errorMessage && (
              <p className="text-[11px] leading-relaxed text-red-300/90">
                {connection.errorMessage}
              </p>
            )}
          </section>

          {/* Performance Profile Switcher */}
          <section className="space-y-3">
            <p className="text-xs font-semibold tracking-[0.08em] text-[#9CA3AF]">
              {dict.quickMenu.performanceProfile}
            </p>
            <div className="grid grid-cols-2 gap-2">
              {profiles.map((p) => {
                const active = performance.activeProfile === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() =>
                      onUpdatePerformance({ ...performance, activeProfile: p.id })
                    }
                    className={`h-12 px-3 text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-[#0EA5FF] text-[#070709]'
                        : 'bg-white/[0.06] text-[#E5E7EB] hover:bg-white/[0.12]'
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
            <p className="text-xs leading-relaxed text-[#9CA3AF]">
              {profileFeedback
                ? profileFeedback.message
                : isLinuxConnected
                ? dict.quickMenu.profileNoteLinux
                : dict.quickMenu.profileNoteDemo}
            </p>
          </section>

          {/* Quick Settings */}
          <section className="space-y-2.5">
            <p className="text-xs font-semibold tracking-[0.08em] text-[#9CA3AF]">
              {dict.quickMenu.quickSettings}
            </p>
            <div className="divide-y divide-white/[0.06] border-y border-white/[0.07]">
              <button
                type="button"
                onClick={onToggleFullscreen}
                className="flex h-12 w-full items-center justify-between text-xs text-[#D1D5DB] hover:text-[#F4F4F6]"
              >
                <span className="flex items-center gap-2.5">
                  {isFullscreen ? (
                    <Minimize2 className="h-4 w-4 text-[#0EA5FF]" aria-hidden="true" />
                  ) : (
                    <Maximize2 className="h-4 w-4 text-[#0EA5FF]" aria-hidden="true" />
                  )}
                  <span>{dict.quickMenu.fullscreen}</span>
                </span>
                <span className="font-mono-tabular font-semibold text-[#F5E100]">
                  {isFullscreen ? 'ON' : 'OFF'}
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onUpdateSettings({ uiSoundsEnabled: !settings.uiSoundsEnabled })
                }
                className="flex h-12 w-full items-center justify-between text-xs text-[#D1D5DB] hover:text-[#F4F4F6]"
              >
                <span className="flex items-center gap-2.5">
                  {settings.uiSoundsEnabled ? (
                    <Volume2 className="h-4 w-4 text-[#0EA5FF]" aria-hidden="true" />
                  ) : (
                    <VolumeX className="h-4 w-4 text-[#6E7687]" aria-hidden="true" />
                  )}
                  <span>{dict.quickMenu.sounds}</span>
                </span>
                <span className="font-mono-tabular font-semibold text-[#F5E100]">
                  {settings.uiSoundsEnabled ? 'ON' : 'OFF'}
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onUpdateSettings({
                    language: settings.language === 'es' ? 'en' : 'es',
                  })
                }
                className="flex h-12 w-full items-center justify-between text-xs text-[#D1D5DB] hover:text-[#F4F4F6]"
              >
                <span>{dict.quickMenu.language}</span>
                <span className="font-mono-tabular font-semibold text-[#0EA5FF]">
                  {settings.language.toUpperCase()}
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onUpdateSettings({
                    displayScale:
                      settings.displayScale === 'standard'
                        ? 'tv'
                        : settings.displayScale === 'tv'
                        ? 'compact'
                        : 'standard',
                  })
                }
                className="flex h-12 w-full items-center justify-between text-xs text-[#D1D5DB] hover:text-[#F4F4F6]"
              >
                <span>{dict.quickMenu.scale}</span>
                <span className="font-mono-tabular font-semibold text-[#F5E100]">
                  {settings.displayScale.toUpperCase()}
                </span>
              </button>
            </div>
          </section>
        </div>

        {/* Footer close bar */}
        <div className="border-t border-white/[0.08] p-5">
          <div className="mb-3 flex items-center justify-between text-xs text-[#9CA3AF]">
            <span>{dict.quickMenu.hotkeyLabel}</span>
            <kbd className="font-mono-tabular bg-white/[0.09] px-2 py-0.5 text-[11px] text-[#E5E7EB]">
              {settings.quickMenuKey === 'Backquote'
                ? '`'
                : settings.quickMenuKey.toUpperCase()}
            </kbd>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-12 w-full bg-white/[0.07] text-xs font-semibold tracking-wide text-[#F4F4F6] transition-colors hover:bg-white/[0.14]"
          >
            {dict.quickMenu.close}
          </button>
        </div>
      </div>
    </div>
  );
}
