import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Cpu,
  HardDrive,
  Heart,
  Play,
  SlidersHorizontal,
  Terminal,
  X,
} from 'lucide-react';
import { GameItem, Language } from '../types/evo';
import {
  EmulatorRuntimeStatus,
  GameLaunchResult,
  PlatformConnectionState,
} from '../types/platform';
import { CONSOLES_BY_ID } from '../data/consoles';
import { EMULATORS_BY_ID } from '../data/emulators';
import { Dictionary } from '../data/i18n';
import { getGameVerificationStatus, resolveGameMedia } from '../services/mediaResolver';
import { FAMILY_VISUAL_THEME } from './EvoIdentity';
import { GameCover } from './GameCover';

interface GameDetailModalProps {
  game: GameItem | null;
  language: Language;
  dict: Dictionary;
  isFavorite: boolean;
  playTimeMinutes: number;
  lastPlayedIso: string | null;
  connection: PlatformConnectionState;
  emulatorStatuses: EmulatorRuntimeStatus[];
  onClose: () => void;
  onToggleFavorite: (gameId: string) => void;
  onOpenEmulator?: (emulatorId: string) => void;
  onRequestLaunch: (gameId: string) => Promise<GameLaunchResult>;
}

export function GameDetailModal({
  game,
  language,
  dict,
  isFavorite,
  playTimeMinutes,
  lastPlayedIso,
  connection,
  emulatorStatuses,
  onClose,
  onToggleFavorite,
  onOpenEmulator,
  onRequestLaunch,
}: GameDetailModalProps) {
  const [launchResult, setLaunchResult] = useState<GameLaunchResult | null>(null);
  const [isLaunching, setIsLaunching] = useState(false);
  const launchBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    setLaunchResult(null);
    setIsLaunching(false);
    if (game) {
      window.setTimeout(() => launchBtnRef.current?.focus(), 20);
    }
  }, [game?.id]);

  if (!game) return null;

  const platform = CONSOLES_BY_ID[game.platformId];
  const familyTheme = FAMILY_VISUAL_THEME[platform?.family || 'playstation'];
  const bannerMedia = resolveGameMedia(game, 'banner');
  const verificationStatus = getGameVerificationStatus(game);
  const verificationLabel = dict.verification[verificationStatus];
  const emulatorId = game.emulatorId ?? platform?.emulatorId ?? null;
  const emulator = emulatorId ? EMULATORS_BY_ID[emulatorId] : null;
  const runtimeEmu = emulator
    ? emulatorStatuses.find((e) => e.emulatorId === emulator.id)
    : undefined;
  const hours = (playTimeMinutes / 60).toFixed(1);

  const installStateLabel =
    game.recordType === 'DEMO' || game.installState === 'demo_only'
      ? language === 'es'
        ? 'Solo DEMO · No instalado'
        : 'DEMO only · Not installed'
      : game.installState === 'installed'
      ? language === 'es'
        ? 'Instalado (verificado)'
        : 'Installed (verified)'
      : game.installState === 'not_installed'
      ? language === 'es'
        ? 'No instalado'
        : 'Not installed'
      : runtimeEmu?.installed
      ? language === 'es'
        ? 'Emulador instalado'
        : 'Emulator installed'
      : language === 'es'
      ? 'Estado desconocido'
      : 'Unknown state';

  const availabilityLabel =
    game.availabilityState === 'available'
      ? language === 'es'
        ? 'Disponible'
        : 'Available'
      : game.availabilityState === 'demo_virtual'
      ? language === 'es'
        ? 'Virtual (DEMO)'
        : 'Virtual (DEMO)'
      : game.availabilityState === 'missing_files'
      ? language === 'es'
        ? 'Archivos faltantes'
        : 'Missing files'
      : language === 'es'
      ? 'Sin conexión'
      : 'Offline';

  const compatibilityLabel =
    game.sourceId !== 'roms-emulator' && game.sourceId !== 'demo-catalog'
      ? game.originLabel || game.sourceId
      : platform?.readiness === 'experimental_future'
      ? language === 'es'
        ? 'Experimental'
        : 'Experimental'
      : platform?.readiness === 'native_or_stream_future'
      ? language === 'es'
        ? 'Sin emulación verificada'
        : 'No verified emulation'
      : language === 'es'
      ? 'Previsto en Linux'
      : 'Planned on Linux';

  const handleLaunch = async () => {
    setIsLaunching(true);
    try {
      const result = await onRequestLaunch(game.id);
      setLaunchResult(result);
    } finally {
      setIsLaunching(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="evo-game-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#040406]/86 p-3 backdrop-blur-md sm:p-6"
      onClick={onClose}
    >
      <div
        className="evo-modal-enter relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-y-auto bg-[#0B0D12] shadow-[0_32px_96px_rgba(0,0,0,0.9)] ring-1 ring-white/[0.12]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Atmospheric Banner Strip (only renders image when verified landscape hero exists) */}
        <div
          className="relative h-44 w-full shrink-0 overflow-hidden bg-[#070709] sm:h-52"
          style={{
            backgroundImage: `radial-gradient(ellipse at 78% 18%, ${familyTheme.softGlow} 0%, transparent 62%), linear-gradient(135deg, #111520 0%, #070709 72%)`,
          }}
        >
          {bannerMedia.verified && bannerMedia.url && (
            <img
              src={bannerMedia.url}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              loading="eager"
              decoding="async"
              className="h-full w-full object-cover object-center opacity-55"
            />
          )}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#0B0D12] via-[#0B0D12]/55 to-transparent"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label={dict.modal.close}
            className="absolute top-4 right-4 z-20 flex h-11 w-11 items-center justify-center bg-[#070709]/80 text-[#E5E7EB] backdrop-blur-sm transition-colors hover:bg-[#F5E100] hover:text-[#070709]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Main Console Game Dossier Body */}
        <div className="relative z-10 -mt-24 grid gap-7 px-6 pb-8 sm:px-9 md:grid-cols-[240px_1fr]">
          {/* Overlapping Typographic Sleeve / Verified Poster Cover */}
          <div className="mx-auto w-48 shrink-0 md:mx-0 md:w-full">
            <div className="overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.75)] ring-1 ring-white/[0.14]">
              <GameCover
                game={game}
                role="cover"
                priority
                language={language}
                className="aspect-[3/4] w-full"
              />
            </div>

            {emulator && onOpenEmulator && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenEmulator(emulator.id);
                }}
                className="mt-3 flex h-11 w-full items-center justify-center gap-2 bg-white/[0.06] px-3 text-xs font-semibold text-[#D1D5DB] transition-colors hover:bg-white/[0.12] hover:text-[#0EA5FF]"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{emulator.name}</span>
              </button>
            )}
          </div>

          {/* Title, Actions, Specs & Real Validation */}
          <div className="space-y-6 pt-2 md:pt-8">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#9CA3AF]">
                <span className="font-semibold tracking-[0.08em] text-[#0EA5FF]">
                  {platform?.shortName || game.platformId.toUpperCase()}
                </span>
                <span aria-hidden="true" className="text-white/25">·</span>
                <span>{platform?.familyLabel || familyTheme.label}</span>
                <span aria-hidden="true" className="text-white/25">·</span>
                <span className="tabular-nums">{game.year}</span>
                <span aria-hidden="true" className="text-white/25">·</span>
                <span>{game.genre}</span>
                <span aria-hidden="true" className="text-white/25">·</span>
                <span className={verificationStatus === 'REAL' ? 'font-semibold text-[#0EA5FF]' : 'font-semibold text-[#F5E100]'}>
                  {verificationLabel}
                </span>
              </div>

              <h2
                id="evo-game-modal-title"
                className="font-display mt-2 text-5xl leading-[0.9] font-extrabold tracking-tight text-[#F4F4F6] sm:text-6xl"
              >
                {game.title}
              </h2>

              <p className="mt-3.5 max-w-2xl text-sm leading-relaxed text-[#C9CED8]">
                {language === 'es' ? game.summaryEs : game.summaryEn}
              </p>
            </div>

            {/* Primary Actions */}
            <div className="flex flex-wrap items-center gap-3">
              <button
                ref={launchBtnRef}
                type="button"
                onClick={() => void handleLaunch()}
                disabled={isLaunching}
                className="flex h-12 items-center gap-2.5 bg-[#F5E100] px-7 text-sm font-bold tracking-wide text-[#070709] transition-all hover:brightness-105 active:scale-[0.98] disabled:opacity-60 whitespace-nowrap"
              >
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                <span>
                  {isLaunching
                    ? language === 'es'
                      ? 'Validando requisitos…'
                      : 'Validating requirements…'
                    : language === 'es'
                    ? 'Solicitar lanzamiento'
                    : 'Request launch'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => onToggleFavorite(game.id)}
                className={`flex h-12 items-center gap-2 px-5 text-sm font-semibold transition-colors whitespace-nowrap ${
                  isFavorite
                    ? 'bg-[#F5E100]/16 text-[#F5E100] ring-1 ring-inset ring-[#F5E100]/50'
                    : 'bg-white/[0.06] text-[#F4F4F6] hover:bg-white/[0.12]'
                }`}
              >
                <Heart
                  className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`}
                  aria-hidden="true"
                />
                <span>{isFavorite ? dict.modal.favoriteRemove : dict.modal.favoriteAdd}</span>
              </button>
            </div>

            {/* Real Validated Launch Result */}
            {launchResult && launchResult.ok && (
              <div className="flex items-start gap-3 bg-[#0EA5FF]/12 p-4 text-xs leading-relaxed text-[#E0F2FE] ring-1 ring-inset ring-[#0EA5FF]/40">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0EA5FF]" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-[#0EA5FF]">
                    {language === 'es'
                      ? 'Lanzamiento confirmado por el servicio Linux'
                      : 'Launch confirmed by Linux daemon'}
                  </p>
                  <p className="font-mono-tabular mt-1 text-[#D1D5DB]">
                    {launchResult.emulatorId ?? launchResult.sourceId}
                    {launchResult.pid !== null ? ` · PID ${launchResult.pid}` : ''}
                  </p>
                </div>
              </div>
            )}

            {launchResult && !launchResult.ok && (
              <div className="flex items-start gap-3 bg-red-500/[0.1] p-4 text-xs leading-relaxed text-red-100 ring-1 ring-inset ring-red-500/35">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" aria-hidden="true" />
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-red-300">
                      {language === 'es' ? 'No se pudo lanzar el juego' : 'Launch blocked'}
                    </span>
                    <span className="font-mono-tabular text-xs text-red-200/85">
                      {launchResult.errorCode}
                    </span>
                  </div>
                  <p className="text-[#E5E7EB]">{launchResult.message}</p>
                  {launchResult.missingRequirements.length > 0 && (
                    <ul className="list-disc space-y-0.5 pl-4 text-red-100/90">
                      {launchResult.missingRequirements.map((req) => (
                        <li key={req}>{req}</li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )}

            {/* Compatibility & Specs Strip */}
            <dl className="grid grid-cols-2 gap-x-6 gap-y-4 border-y border-white/[0.08] py-5 text-xs sm:grid-cols-3 lg:grid-cols-6">
              <div>
                <dt className="text-[#9CA3AF]">{dict.modal.playTime}</dt>
                <dd className="font-display mt-1 text-2xl font-bold text-[#F4F4F6] tabular-nums">
                  {hours} h
                </dd>
              </div>
              <div>
                <dt className="text-[#9CA3AF]">{dict.modal.size}</dt>
                <dd className="font-display mt-1 text-2xl font-bold text-[#F4F4F6] tabular-nums">
                  {game.estimatedSizeGb} GB
                </dd>
              </div>
              <div>
                <dt className="text-[#9CA3AF]">{dict.modal.region}</dt>
                <dd className="font-mono-tabular mt-2 text-xs font-semibold text-[#E5E7EB]">
                  {game.region}
                </dd>
              </div>
              <div>
                <dt className="text-[#9CA3AF]">
                  <span className="inline-flex items-center gap-1">
                    <Cpu className="h-3.5 w-3.5 text-[#0EA5FF]" aria-hidden="true" />
                    {language === 'es' ? 'Origen / Emulador' : 'Source / Emulator'}
                  </span>
                </dt>
                <dd className="mt-2 text-xs font-semibold text-[#0EA5FF]">
                  {emulator ? emulator.name : game.originLabel || game.sourceId}
                </dd>
              </div>
              <div>
                <dt className="text-[#9CA3AF]">
                  {language === 'es' ? 'Instalación' : 'Install state'}
                </dt>
                <dd className="mt-2 text-xs font-medium text-[#E5E7EB]">
                  {installStateLabel}
                </dd>
              </div>
              <div>
                <dt className="text-[#9CA3AF]">
                  {language === 'es' ? 'Disponibilidad' : 'Availability'}
                </dt>
                <dd className="mt-2 text-xs font-medium text-[#F5E100]">
                  {availabilityLabel} · {compatibilityLabel}
                </dd>
              </div>
            </dl>

            {/* Planned Linux Command */}
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-medium text-[#9CA3AF]">
                <Terminal className="h-3.5 w-3.5 text-[#0EA5FF]" aria-hidden="true" />
                <span>{dict.modal.plannedCommand}</span>
              </div>
              <pre className="font-mono-tabular overflow-x-auto bg-[#070709] px-4 py-3 text-xs text-[#D1D5DB]">
                {game.plannedCommand}
              </pre>
            </div>

            {/* Save Slots Layout */}
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-medium text-[#9CA3AF]">
                <HardDrive className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{dict.modal.saveSlotsTitle}</span>
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                {[1, 2, 3].map((slot) => {
                  const hasDate = slot === 1 && Boolean(lastPlayedIso);
                  return (
                    <div
                      key={slot}
                      className={`px-3.5 py-3 text-xs ${
                        hasDate ? 'bg-[#141925]' : 'bg-white/[0.04]'
                      }`}
                    >
                      <p className="font-mono-tabular font-semibold text-[#E5E7EB]">Slot 0{slot}</p>
                      <p className="mt-1 truncate text-[#9CA3AF]">
                        {hasDate && lastPlayedIso
                          ? new Date(lastPlayedIso).toLocaleDateString()
                          : dict.modal.emptySlot}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
