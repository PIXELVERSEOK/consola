import { useEffect, useState } from 'react';
import { ConsoleFamily, GameItem, GameVerificationStatus, Language } from '../types/evo';
import { CONSOLES_BY_ID } from '../data/consoles';
import { resolveGameMedia, MediaRole } from '../services/mediaResolver';
import { FAMILY_VISUAL_THEME } from './EvoIdentity';

export type CoverMediaRole = MediaRole;

interface GameCoverProps {
  game: GameItem;
  role?: CoverMediaRole;
  priority?: boolean;
  className?: string;
  showFamilyEdge?: boolean;
  language?: Language;
  showClassification?: boolean;
}

const VERIFICATION_DISPLAY: Record<Language, Record<GameVerificationStatus, string>> = {
  es: {
    REAL: 'REAL',
    DEMO: 'DEMO',
    UNVERIFIED: 'NO VERIFICADO',
  },
  en: {
    REAL: 'REAL',
    DEMO: 'DEMO',
    UNVERIFIED: 'UNVERIFIED',
  },
};

/**
 * Console media frame powered by the decoupled `mediaResolver` registry.
 * - Renders an `<img>` ONLY when verified artwork matches both the game and slot aspect ratio.
 * - Preserves optimized local image loading (`loading`, `decoding`, fade-in, error fallback).
 * - Otherwise renders a crisp typographic sleeve displaying name, platform, manufacturer,
 *   and honest classification (`DEMO` / `NO VERIFICADO`) with zero fake box art.
 */
export function GameCover({
  game,
  role = 'cover',
  priority = false,
  className = '',
  showFamilyEdge = true,
  language = 'es',
  showClassification = true,
}: GameCoverProps) {
  const resolved = resolveGameMedia(game, role);
  const [imgError, setImgError] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);

  // Reset image load/error state whenever the resolved URL changes (e.g., Linux scanner updates)
  useEffect(() => {
    setImgError(false);
    setImgLoaded(false);
  }, [resolved.url]);

  const platform = CONSOLES_BY_ID[game.platformId];
  const family: ConsoleFamily = platform?.family || 'playstation';
  const theme = FAMILY_VISUAL_THEME[family];
  const manufacturerLabel = platform?.familyLabel || theme.label;
  const platformLabel = platform?.shortName || game.platformId.toUpperCase();
  const statusLabel = VERIFICATION_DISPLAY[language][resolved.verificationStatus];

  const showVerifiedImage = Boolean(resolved.verified && resolved.url) && !imgError;

  return (
    <div
      className={`relative overflow-hidden bg-[#0A0C11] ${className}`}
      style={{
        backgroundImage: `radial-gradient(circle at 86% 12%, ${theme.softGlow}, transparent 58%)`,
      }}
    >
      {showVerifiedImage && resolved.url ? (
        <>
          {!imgLoaded && (
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-[#10131A]"
            />
          )}
          <img
            src={resolved.url}
            alt={game.title}
            referrerPolicy="no-referrer"
            loading={priority ? 'eager' : 'lazy'}
            decoding="async"
            onLoad={() => setImgLoaded(true)}
            onError={() => setImgError(true)}
            className={`h-full w-full object-cover object-center transition-[opacity,transform] duration-300 ease-out group-hover:scale-[1.03] ${
              imgLoaded ? 'opacity-100' : 'opacity-0'
            }`}
          />
        </>
      ) : (
        <TypographicSleeve
          title={game.title}
          platformLabel={platformLabel}
          manufacturerLabel={manufacturerLabel}
          year={game.year}
          status={resolved.verificationStatus}
          statusLabel={statusLabel}
          accent={theme.accent}
          softGlow={theme.softGlow}
          role={role}
          showClassification={showClassification}
        />
      )}

      {/* Subtle glass-edge sheen for console sleeve physicality */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-white/[0.08]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-12 bg-gradient-to-b from-white/[0.06] to-transparent"
      />

      {/* Manufacturer-colored top hairline on vertical sleeves */}
      {showFamilyEdge && role === 'cover' && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[2px] opacity-85"
          style={{ backgroundColor: theme.accent }}
        />
      )}
    </div>
  );
}

function TypographicSleeve({
  title,
  platformLabel,
  manufacturerLabel,
  year,
  status,
  statusLabel,
  accent,
  softGlow,
  role,
  showClassification,
}: {
  title: string;
  platformLabel: string;
  manufacturerLabel: string;
  year: number;
  status: GameVerificationStatus;
  statusLabel: string;
  accent: string;
  softGlow: string;
  role: CoverMediaRole;
  showClassification: boolean;
}) {
  const isThumb = role === 'thumb';
  const isBanner = role === 'banner';

  const statusColor =
    status === 'REAL'
      ? 'text-[#0EA5FF]'
      : status === 'DEMO'
      ? 'text-[#F5E100]'
      : 'text-[#D1D5DB]';

  if (isThumb) {
    return (
      <div
        className="relative flex h-full w-full flex-col justify-between overflow-hidden p-2 select-none"
        style={{
          background: `radial-gradient(circle at 86% 12%, ${softGlow} 0%, transparent 62%), linear-gradient(168deg, #151923 0%, #08090D 100%)`,
        }}
      >
        <span
          className="font-mono-tabular truncate text-[10px] font-semibold tracking-[0.06em]"
          style={{ color: accent }}
        >
          {platformLabel}
        </span>
        <span className="font-display line-clamp-2 text-[13px] leading-[0.98] font-bold tracking-wide text-[#F4F4F6]">
          {title}
        </span>
      </div>
    );
  }

  return (
    <div
      className={`relative flex h-full w-full flex-col justify-between overflow-hidden select-none ${
        isBanner ? 'p-6 sm:p-8' : 'p-4 sm:p-5'
      }`}
      style={{
        background: `radial-gradient(circle at 84% 16%, ${softGlow} 0%, transparent 58%), linear-gradient(165deg, #151A24 0%, #08090D 100%)`,
      }}
    >
      {/* Top row: Platform & Manufacturer */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p
            className="font-mono-tabular truncate text-xs font-bold tracking-[0.12em]"
            style={{ color: accent }}
          >
            {platformLabel}
          </p>
          <p className="mt-0.5 truncate text-xs font-medium text-[#9CA3AF]">
            {manufacturerLabel}
          </p>
        </div>

        {showClassification && (
          <span
            className={`font-mono-tabular shrink-0 text-[10px] font-bold tracking-[0.1em] ${statusColor}`}
          >
            {statusLabel}
          </span>
        )}
      </div>

      {/* Bottom row: Title & Year */}
      <div className="mt-auto space-y-2 pt-4">
        <div
          aria-hidden="true"
          className="h-[1px] w-8 opacity-70"
          style={{ backgroundColor: accent }}
        />
        <p
          className={`font-display leading-[0.94] font-extrabold tracking-wide text-[#F4F4F6] ${
            isBanner ? 'text-4xl sm:text-5xl' : 'text-[27px]'
          }`}
          style={{ textWrap: 'balance' }}
        >
          {title}
        </p>
        <p className="font-mono-tabular text-xs text-[#9CA3AF]">{year}</p>
      </div>
    </div>
  );
}
