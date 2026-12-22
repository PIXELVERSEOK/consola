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
import { ConsoleButton, ConsoleKbd } from './ConsolePrimitives';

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

  const profiles: { id: PerformanceProfileId; label: string; bars: number }[] = [
    { id: 'silent', label: dict.performance.profileSilent, bars: 1 },
    { id: 'balanced', label: dict.performance.profileBalanced, bars: 2 },
    { id: 'performance', label: dict.performance.profilePerf, bars: 3 },
    { id: 'custom', label: dict.performance.profileCustom, bars: 4 },
  ];

  const isLinuxConnected =
    connection.mode === 'linux' && connection.status === 'CONNECTED';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="evo-quick-menu-title"
      className="fixed inset-0 z-[60] flex justify-end bg-black/72 p-3 backdrop-blur-md sm:p-4"
      onClick={onClose}
    >
      <div
        className="evo-sheet-enter evo-panel-strong flex h-full w-full max-w-[420px] flex-col justify-between overflow-y-auto rounded-[28px]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="space-y-6 p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="font-mono-tabular text-[10px] font-bold tracking-[0.2em] text-[#FF4D2E] uppercase">
                CONTROL CENTER
              </p>
              <h2
                id="evo-quick-menu-title"
                className="font-display mt-1 text-4xl leading-none font-extrabold text-[#F5F2EB]"
              >
                {dict.quickMenu.title}
              </h2>
              <p className="mt-1.5 text-xs text-[#9B9CA6]">{dict.quickMenu.subtitle}</p>
            </div>
            <button
              ref={firstBtnRef}
              type="button"
              onClick={onClose}
              aria-label={dict.quickMenu.close}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/[0.08] text-[#F5F2EB] transition-colors hover:bg-[#FF4D2E]"
            >
              <X className="h-4.5 w-4.5" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <ConsoleButton
              variant="primary"
              size="lg"
              onClick={() => {
                onClose();
                onGoHome();
              }}
              className="w-full"
            >
              <Home className="h-4 w-4" aria-hidden="true" />
              <span>{dict.quickMenu.goHome}</span>
            </ConsoleButton>
            <ConsoleButton
              variant="secondary"
              size="lg"
              onClick={() => {
                onClose();
                onOpenSettings();
              }}
              className="w-full"
            >
              <Settings className="h-4 w-4" aria-hidden="true" />
              <span>{dict.quickMenu.openSettings}</span>
            </ConsoleButton>
          </div>

          <section className="space-y-2.5">
            <p className="font-mono-tabular text-[10.5px] font-bold tracking-[0.16em] text-[#9B9CA6] uppercase">
              {dict.quickMenu.currentGame}
            </p>
            {currentGame ? (
              <div className="flex items-center gap-3.5 rounded-2xl bg-white/[0.05] p-3 ring-1 ring-inset ring-white/[0.08]">
                <GameCover
                  game={currentGame}
                  role="thumb"
                  showFamilyEdge={false}
                  className="h-16 w-12 shrink-0 rounded-xl"
                />
                <div className="min-w-0">
                  <p className="font-display truncate text-2xl font-bold text-[#F5F2EB]">
                    {currentGame.title}
                  </p>
                  <p className="font-mono-tabular text-xs text-[#9B9CA6]">
                    {CONSOLES_BY_ID[currentGame.platformId]?.shortName} · {currentGame.year}
                  </p>
                </div>
              </div>
            ) : (
              <p className="rounded-2xl bg-white/[0.04] px-4 py-3.5 text-xs text-[#9B9CA6]">
                {dict.quickMenu.noActiveGame}
              </p>
            )}
          </section>

          <section className="flex items-center justify-between rounded-2xl bg-white/[0.04] px-4 py-3 text-xs ring-1 ring-inset ring-white/[0.07]">
            <span className="text-[#9B9CA6]">{dict.quickMenu.connectionState}</span>
            <span
              className={`font-mono-tabular font-bold ${
                isLinuxConnected
                  ? 'text-[#2DD4BF]'
                  : connection.status === 'ERROR'
                  ? 'text-red-300'
                  : 'text-[#FBBF24]'
              }`}
            >
              {connection.mode.toUpperCase()} · {connection.status}
            </span>
          </section>

          {connection.errorMessage && (
            <p className="text-[11px] leading-relaxed text-red-300/90">
              {connection.errorMessage}
            </p>
          )}

          <section className="space-y-3">
            <p className="font-mono-tabular text-[10.5px] font-bold tracking-[0.16em] text-[#9B9CA6] uppercase">
              {dict.quickMenu.performanceProfile}
            </p>
            <div className="grid grid-cols-2 gap-2">
              {profiles.map((p) => {
                const active = performance.activeProfile === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onUpdatePerformance({ ...performance, activeProfile: p.id })}
                    className={`flex h-12 items-center justify-between rounded-2xl px-3.5 text-xs font-semibold ring-1 ring-inset transition-all ${
                      active
                        ? 'bg-[#FF4D2E] text-[#F5F2EB] ring-[#FF4D2E]'
                        : 'bg-white/[0.05] text-[#D4D2CA] ring-white/[0.08] hover:bg-white/[0.1]'
                    }`}
                  >
                    <span className="truncate">{p.label}</span>
                    <span className="ml-2 flex items-end gap-0.5" aria-hidden="true">
                      {[1, 2, 3, 4].map((step) => (
                        <span
                          key={step}
                          className={`w-1 rounded-full ${
                            step <= p.bars
                              ? active
                                ? 'bg-[#F5F2EB]'
                                : 'bg-white/45'
                              : 'bg-white/12'
                          }`}
                          style={{ height: `${5 + step * 2.5}px` }}
                        />
                      ))}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="text-xs leading-relaxed text-[#9B9CA6]">
              {profileFeedback
                ? profileFeedback.message
                : isLinuxConnected
                ? dict.quickMenu.profileNoteLinux
                : dict.quickMenu.profileNoteDemo}
            </p>
          </section>

          <section className="space-y-2">
            <p className="font-mono-tabular text-[10.5px] font-bold tracking-[0.16em] text-[#9B9CA6] uppercase">
              {dict.quickMenu.quickSettings}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onToggleFullscreen}
                className="flex flex-col justify-between gap-2 rounded-2xl bg-white/[0.05] p-3.5 text-left text-xs ring-1 ring-inset ring-white/[0.08] transition-colors hover:bg-white/[0.1]"
              >
                <span className="flex items-center justify-between">
                  {isFullscreen ? (
                    <Minimize2 className="h-4 w-4 text-[#FF4D2E]" aria-hidden="true" />
                  ) : (
                    <Maximize2 className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
                  )}
                  <span className="font-mono-tabular font-bold text-[#F5F2EB]">
                    {isFullscreen ? 'ON' : 'OFF'}
                  </span>
                </span>
                <span className="font-medium text-[#D4D2CA]">{dict.quickMenu.fullscreen}</span>
              </button>

              <button
                type="button"
                onClick={() => onUpdateSettings({ uiSoundsEnabled: !settings.uiSoundsEnabled })}
                className="flex flex-col justify-between gap-2 rounded-2xl bg-white/[0.05] p-3.5 text-left text-xs ring-1 ring-inset ring-white/[0.08] transition-colors hover:bg-white/[0.1]"
              >
                <span className="flex items-center justify-between">
                  {settings.uiSoundsEnabled ? (
                    <Volume2 className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
                  ) : (
                    <VolumeX className="h-4 w-4 text-[#7E808C]" aria-hidden="true" />
                  )}
                  <span className="font-mono-tabular font-bold text-[#F5F2EB]">
                    {settings.uiSoundsEnabled ? 'ON' : 'OFF'}
                  </span>
                </span>
                <span className="font-medium text-[#D4D2CA]">{dict.quickMenu.sounds}</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onUpdateSettings({ language: settings.language === 'es' ? 'en' : 'es' })
                }
                className="flex flex-col justify-between gap-2 rounded-2xl bg-white/[0.05] p-3.5 text-left text-xs ring-1 ring-inset ring-white/[0.08] transition-colors hover:bg-white/[0.1]"
              >
                <span className="font-mono-tabular font-bold text-[#FF4D2E]">
                  {settings.language.toUpperCase()}
                </span>
                <span className="font-medium text-[#D4D2CA]">{dict.quickMenu.language}</span>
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
                className="flex flex-col justify-between gap-2 rounded-2xl bg-white/[0.05] p-3.5 text-left text-xs ring-1 ring-inset ring-white/[0.08] transition-colors hover:bg-white/[0.1]"
              >
                <span className="font-mono-tabular font-bold text-[#2DD4BF]">
                  {settings.displayScale.toUpperCase()}
                </span>
                <span className="font-medium text-[#D4D2CA]">{dict.quickMenu.scale}</span>
              </button>
            </div>
          </section>
        </div>

        <div className="border-t border-white/[0.08] p-5">
          <div className="mb-3 flex items-center justify-between text-xs text-[#9B9CA6]">
            <span>{dict.quickMenu.hotkeyLabel}</span>
            <ConsoleKbd>
              {settings.quickMenuKey === 'Backquote' ? '`' : settings.quickMenuKey.toUpperCase()}
            </ConsoleKbd>
          </div>
          <ConsoleButton variant="secondary" size="lg" onClick={onClose} className="w-full">
            {dict.quickMenu.close}
          </ConsoleButton>
        </div>
      </div>
    </div>
  );
}
