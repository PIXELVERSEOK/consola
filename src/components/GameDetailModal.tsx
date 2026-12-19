import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Heart, Play, Terminal, X, HardDrive } from 'lucide-react';
import { GameItem, Language } from '../types/evo';
import { GameLaunchResult } from '../types/platform';
import { CONSOLES_BY_ID } from '../data/consoles';
import { EMULATORS_BY_ID } from '../data/emulators';
import { Dictionary } from '../data/i18n';
import { GameCover } from './GameCover';

interface GameDetailModalProps {
  game: GameItem | null;
  language: Language;
  dict: Dictionary;
  isFavorite: boolean;
  playTimeMinutes: number;
  lastPlayedIso: string | null;
  onClose: () => void;
  onToggleFavorite: (gameId: string) => void;
  onRequestLaunch: (gameId: string) => Promise<GameLaunchResult>;
}

export function GameDetailModal({
  game,
  language,
  dict,
  isFavorite,
  playTimeMinutes,
  lastPlayedIso,
  onClose,
  onToggleFavorite,
  onRequestLaunch,
}: GameDetailModalProps) {
  const [launchResult, setLaunchResult] = useState<GameLaunchResult | null>(null);
  const [isLaunching, setIsLaunching] = useState(false);

  useEffect(() => {
    setLaunchResult(null);
    setIsLaunching(false);
  }, [game?.id]);

  if (!game) return null;

  const platform = CONSOLES_BY_ID[game.platformId];
  const emulator = platform?.emulatorId ? EMULATORS_BY_ID[platform.emulatorId] : null;
  const hours = (playTimeMinutes / 60).toFixed(1);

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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#040406]/84 p-4 backdrop-blur-md sm:p-8"
      onClick={onClose}
    >
      <div
        className="evo-modal-enter relative grid max-h-[90vh] w-full max-w-5xl overflow-y-auto bg-[#0C0E13] shadow-[0_32px_90px_rgba(0,0,0,0.85)] ring-1 ring-white/[0.1] md:grid-cols-[330px_1fr]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Subtle ambient artwork backdrop inside detail panel */}
        {game.coverImage && (
          <img
            src={game.coverImage}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-[0.07] blur-3xl"
          />
        )}

        <button
          type="button"
          onClick={onClose}
          aria-label={dict.modal.close}
          className="absolute top-5 right-5 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-[#070709]/70 text-[#D1D5DB] backdrop-blur-sm transition-colors hover:bg-[#F5E100] hover:text-[#070709]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        {/* Left Cover Column */}
        <div className="relative bg-[#070709]">
          <GameCover game={game} className="aspect-[3/4] h-full w-full md:aspect-auto" />
        </div>

        {/* Right Details Column */}
        <div className="relative z-10 flex flex-col justify-between gap-7 p-7 sm:p-10">
          <div className="space-y-6">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#8C93A3]">
                <span className="font-semibold tracking-[0.08em] text-[#F5E100]">
                  {platform?.shortName || game.platformId.toUpperCase()}
                </span>
                <span aria-hidden="true" className="text-white/25">·</span>
                <span className="tabular-nums">{game.year}</span>
                <span aria-hidden="true" className="text-white/25">·</span>
                <span>{game.genre}</span>
                <span aria-hidden="true" className="text-white/25">·</span>
                <span>{dict.modal.demoTag}</span>
              </div>
              <h2
                id="evo-game-modal-title"
                className="font-display mt-2.5 text-5xl leading-[0.95] font-extrabold tracking-tight text-[#F4F4F6] sm:text-6xl"
              >
                {game.title}
              </h2>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#C9CED8]">
                {language === 'es' ? game.summaryEs : game.summaryEn}
              </p>
            </div>

            {/* Clean unboxed spec row */}
            <dl className="grid grid-cols-2 gap-x-6 gap-y-4 border-y border-white/[0.08] py-5 text-xs sm:grid-cols-4">
              <div>
                <dt className="text-[#8C93A3]">{dict.modal.playTime}</dt>
                <dd className="font-display mt-1 text-2xl font-bold text-[#F4F4F6] tabular-nums">
                  {hours} h
                </dd>
              </div>
              <div>
                <dt className="text-[#8C93A3]">{dict.modal.size}</dt>
                <dd className="font-display mt-1 text-2xl font-bold text-[#F4F4F6] tabular-nums">
                  {game.estimatedSizeGb} GB
                </dd>
              </div>
              <div>
                <dt className="text-[#8C93A3]">{dict.modal.region}</dt>
                <dd className="font-mono-tabular mt-2 text-sm font-medium text-[#D1D5DB]">
                  {game.region}
                </dd>
              </div>
              <div>
                <dt className="text-[#8C93A3]">Emulator</dt>
                <dd className="mt-2 text-sm font-semibold text-[#0EA5FF]">
                  {emulator ? emulator.name : '—'}
                </dd>
              </div>
            </dl>

            {/* Primary Actions */}
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => void handleLaunch()}
                disabled={isLaunching}
                className="flex h-12 items-center gap-2.5 bg-[#F5E100] px-7 text-sm font-bold tracking-wide text-[#070709] transition-all hover:brightness-105 active:scale-[0.98] disabled:opacity-60 whitespace-nowrap shrink-0"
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
                className={`flex h-12 items-center gap-2 px-5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  isFavorite
                    ? 'bg-[#F5E100]/14 text-[#F5E100] ring-1 ring-inset ring-[#F5E100]/50'
                    : 'bg-white/[0.06] text-[#F4F4F6] hover:bg-white/[0.11]'
                }`}
              >
                <Heart
                  className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`}
                  aria-hidden="true"
                />
                <span>{isFavorite ? dict.modal.favoriteRemove : dict.modal.favoriteAdd}</span>
              </button>
            </div>

            {/* Real validated launch result */}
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
                    {launchResult.emulatorId}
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
                    <span className="font-mono-tabular text-[11px] text-red-200/80">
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

            {/* Planned Linux command */}
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-medium text-[#8C93A3]">
                <Terminal className="h-3.5 w-3.5 text-[#0EA5FF]" aria-hidden="true" />
                <span>{dict.modal.plannedCommand}</span>
              </div>
              <pre className="font-mono-tabular overflow-x-auto bg-[#070709]/85 px-4 py-3 text-[11px] text-[#C9CED8]">
                {game.plannedCommand}
              </pre>
            </div>

            {/* Save slot layout */}
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-medium text-[#8C93A3]">
                <HardDrive className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{dict.modal.saveSlotsTitle}</span>
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                {[1, 2, 3].map((slot) => {
                  const hasDate = slot === 1 && Boolean(lastPlayedIso);
                  return (
                    <div
                      key={slot}
                      className={`px-3.5 py-2.5 text-[11px] ${
                        hasDate ? 'bg-[#171B26]' : 'bg-white/[0.03]'
                      }`}
                    >
                      <p className="font-mono-tabular font-semibold text-[#D1D5DB]">Slot 0{slot}</p>
                      <p className="mt-1 truncate text-[#8C93A3]">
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
