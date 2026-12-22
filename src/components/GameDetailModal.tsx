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
import { FAMILY_VISUAL_THEME, FamilyGlyph } from './EvoIdentity';
import { GameCover } from './GameCover';
import { ConsoleButton } from './ConsolePrimitives';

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
  connection: _connection,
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
  const family = platform?.family || 'playstation';
  const familyTheme = FAMILY_VISUAL_THEME[family];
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
      : game.availabilityState === 'unknown'
      ? language === 'es'
        ? 'Desconocida'
        : 'Unknown'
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-lg sm:p-6"
      onClick={onClose}
    >
      <div
        className="evo-modal-enter relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-y-auto rounded-[28px] bg-[#111217] shadow-[0_40px_110px_rgba(0,0,0,0.92)] ring-1 ring-white/[0.12]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Atmospheric header */}
        <div
          className="relative h-48 w-full shrink-0 overflow-hidden sm:h-56"
          style={{
            backgroundImage: `radial-gradient(ellipse 75% 110% at 80% 10%, ${familyTheme.softGlow} 0%, transparent 65%), linear-gradient(155deg, ${familyTheme.deepBg} 0%, #111217 80%)`,
          }}
        >
          <div aria-hidden="true" className="evo-dot-grid pointer-events-none absolute inset-0 opacity-65" />
          {!bannerMedia.verified && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute right-14 top-1/2 -translate-y-1/2 opacity-[0.09]"
            >
              <FamilyGlyph family={family} color={familyTheme.accent} className="h-44 w-44" />
            </div>
          )}
          {bannerMedia.verified && bannerMedia.url && (
            <img
              src={bannerMedia.url}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              loading="eager"
              decoding="async"
              className="h-full w-full object-cover object-center opacity-60"
            />
          )}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#111217] via-[#111217]/45 to-transparent"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label={dict.modal.close}
            className="absolute top-4 right-4 z-20 flex h-11 w-11 items-center justify-center rounded-full bg-black/55 text-[#F5F2EB] ring-1 ring-inset ring-white/[0.16] backdrop-blur-md transition-colors hover:bg-[#FF4D2E] hover:ring-[#FF4D2E]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="relative z-10 -mt-28 grid gap-7 px-6 pb-9 sm:px-10 md:grid-cols-[248px_1fr]">
          <div className="mx-auto w-48 shrink-0 md:mx-0 md:w-full">
            <div className="overflow-hidden rounded-2xl shadow-[0_24px_60px_rgba(0,0,0,0.85)] ring-1 ring-white/[0.16]">
              <GameCover
                game={game}
                role="cover"
                priority
                language={language}
                className="aspect-[3/4] w-full"
              />
            </div>

            {emulator && onOpenEmulator && (
              <ConsoleButton
                variant="secondary"
                size="md"
                onClick={() => {
                  onClose();
                  onOpenEmulator(emulator.id);
                }}
                className="mt-3 w-full"
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-[#FF4D2E]" aria-hidden="true" />
                <span>{emulator.name}</span>
              </ConsoleButton>
            )}
          </div>

          <div className="space-y-6 pt-2 md:pt-10">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#9B9CA6]">
                <span className="font-mono-tabular font-bold" style={{ color: familyTheme.accent }}>
                  {platform?.shortName || game.platformId.toUpperCase()}
                </span>
                <span className="text-white/25">·</span>
                <span>{platform?.familyLabel || familyTheme.label}</span>
                <span className="text-white/25">·</span>
                <span className="font-mono-tabular">{game.year}</span>
                <span className="text-white/25">·</span>
                <span>{game.genre}</span>
                <span className="text-white/25">·</span>
                <span
                  className={
                    verificationStatus === 'REAL'
                      ? 'font-mono-tabular font-bold text-[#2DD4BF]'
                      : 'font-mono-tabular font-bold text-[#FBBF24]'
                  }
                >
                  {verificationLabel}
                </span>
              </div>

              <h2
                id="evo-game-modal-title"
                className="font-display mt-2 text-5xl leading-[0.88] font-extrabold tracking-tight text-[#F5F2EB] sm:text-6xl"
                style={{ textWrap: 'balance' }}
              >
                {game.title}
              </h2>

              <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#C9C7C0]">
                {language === 'es' ? game.summaryEs : game.summaryEn}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                ref={launchBtnRef}
                type="button"
                onClick={() => void handleLaunch()}
                disabled={isLaunching}
                className="inline-flex h-12 shrink-0 items-center gap-2.5 rounded-full bg-[#FF4D2E] px-8 text-sm font-bold whitespace-nowrap text-[#F5F2EB] shadow-[0_12px_30px_rgba(255,77,46,0.34)] transition-[transform,background-color,opacity] hover:bg-[#FF6144] active:scale-[0.97] disabled:opacity-60"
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

              <ConsoleButton
                variant="secondary"
                size="lg"
                onClick={() => onToggleFavorite(game.id)}
                className={
                  isFavorite
                    ? '!bg-[#F5F2EB] !text-[#09090B] !ring-[#F5F2EB] hover:!bg-white'
                    : ''
                }
              >
                <Heart
                  className={`h-4 w-4 ${isFavorite ? 'fill-current text-[#FF4D2E]' : ''}`}
                  aria-hidden="true"
                />
                <span>{isFavorite ? dict.modal.favoriteRemove : dict.modal.favoriteAdd}</span>
              </ConsoleButton>
            </div>

            {launchResult && launchResult.ok && (
              <div className="flex items-start gap-3 rounded-2xl bg-[#2DD4BF]/12 p-4 text-xs leading-relaxed text-[#CCFBF1] ring-1 ring-inset ring-[#2DD4BF]/35">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2DD4BF]" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-[#2DD4BF]">
                    {language === 'es'
                      ? 'Lanzamiento confirmado por el servicio Linux'
                      : 'Launch confirmed by Linux daemon'}
                  </p>
                  <p className="font-mono-tabular mt-1 text-[#E5E7EB]">
                    {launchResult.emulatorId ?? launchResult.sourceId}
                    {launchResult.pid !== null ? ` · PID ${launchResult.pid}` : ''}
                  </p>
                </div>
              </div>
            )}

            {launchResult && !launchResult.ok && (
              <div className="flex items-start gap-3 rounded-2xl bg-red-500/[0.12] p-4 text-xs leading-relaxed text-red-100 ring-1 ring-inset ring-red-400/35">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-300" aria-hidden="true" />
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-red-200">
                      {language === 'es' ? 'No se pudo lanzar el juego' : 'Launch blocked'}
                    </span>
                    <span className="font-mono-tabular text-xs text-red-200/80">
                      {launchResult.errorCode}
                    </span>
                  </div>
                  <p className="text-[#F5F2EB]">{launchResult.message}</p>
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

            <dl className="grid grid-cols-2 gap-3 rounded-2xl bg-white/[0.04] p-5 text-xs ring-1 ring-inset ring-white/[0.07] sm:grid-cols-3">
              <div>
                <dt className="text-[#9B9CA6]">{dict.modal.playTime}</dt>
                <dd className="font-display mt-1 text-2xl font-bold text-[#F5F2EB] tabular-nums">
                  {hours} h
                </dd>
              </div>
              <div>
                <dt className="text-[#9B9CA6]">{dict.modal.size}</dt>
                <dd className="font-display mt-1 text-2xl font-bold text-[#F5F2EB] tabular-nums">
                  {game.estimatedSizeGb} GB
                </dd>
              </div>
              <div>
                <dt className="text-[#9B9CA6]">{dict.modal.region}</dt>
                <dd className="font-mono-tabular mt-2 text-xs font-semibold text-[#F5F2EB]">
                  {game.region}
                </dd>
              </div>
              <div>
                <dt className="text-[#9B9CA6]">
                  <span className="inline-flex items-center gap-1">
                    <Cpu className="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />
                    {language === 'es' ? 'Origen / Emulador' : 'Source / Emulator'}
                  </span>
                </dt>
                <dd className="mt-1.5 text-xs font-semibold text-[#2DD4BF]">
                  {emulator ? emulator.name : game.originLabel || game.sourceId}
                </dd>
              </div>
              <div>
                <dt className="text-[#9B9CA6]">
                  {language === 'es' ? 'Instalación' : 'Install state'}
                </dt>
                <dd className="mt-1.5 text-xs font-medium text-[#F5F2EB]">{installStateLabel}</dd>
              </div>
              <div>
                <dt className="text-[#9B9CA6]">
                  {language === 'es' ? 'Disponibilidad' : 'Availability'}
                </dt>
                <dd className="mt-1.5 text-xs font-medium text-[#FBBF24]">
                  {availabilityLabel} · {compatibilityLabel}
                </dd>
              </div>
            </dl>

            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-medium text-[#9B9CA6]">
                <Terminal className="h-3.5 w-3.5 text-[#FF4D2E]" aria-hidden="true" />
                <span>{dict.modal.plannedCommand}</span>
              </div>
              <pre className="font-mono-tabular overflow-x-auto rounded-2xl bg-[#09090B] px-4 py-3 text-xs text-[#D4D2CA] ring-1 ring-inset ring-white/[0.08]">
                {game.plannedCommand}
              </pre>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-medium text-[#9B9CA6]">
                <HardDrive className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{dict.modal.saveSlotsTitle}</span>
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                {[1, 2, 3].map((slot) => {
                  const hasDate = slot === 1 && Boolean(lastPlayedIso);
                  return (
                    <div
                      key={slot}
                      className={`rounded-2xl px-4 py-3 text-xs ring-1 ring-inset ${
                        hasDate
                          ? 'bg-[#FF4D2E]/[0.1] ring-[#FF4D2E]/35'
                          : 'bg-white/[0.04] ring-white/[0.07]'
                      }`}
                    >
                      <p className="font-mono-tabular font-semibold text-[#F5F2EB]">
                        Slot 0{slot}
                      </p>
                      <p className="mt-1 truncate text-[#9B9CA6]">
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
