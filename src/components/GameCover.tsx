import { useEffect, useState } from 'react';
import { ConsoleFamily, GameItem, GameVerificationStatus, Language } from '../types/evo';
import { CONSOLES_BY_ID } from '../data/consoles';
import { resolveGameMedia, MediaRole } from '../services/mediaResolver';
import { FAMILY_VISUAL_THEME, FamilyGlyph } from './EvoIdentity';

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
    UNVERIFIED: 'NO VERIF.',
  },
  en: {
    REAL: 'REAL',
    DEMO: 'DEMO',
    UNVERIFIED: 'UNVERIF.',
  },
};

/**
 * Collectible hardware-inspired sleeve powered by `mediaResolver`.
 * - Renders `<img>` ONLY when verified artwork matches the game and slot ratio.
 * - Otherwise renders an unmistakable editorial cartridge/disc cover using rich manufacturer hues.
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
    <div className={`relative overflow-hidden bg-[#121318] ${className}`}>
      {showVerifiedImage && resolved.url ? (
        <>
          {!imgLoaded && <div aria-hidden="true" className="absolute inset-0 bg-[#181A22]" />}
          <img
            src={resolved.url}
            alt={game.title}
            referrerPolicy="no-referrer"
            loading={priority ? 'eager' : 'lazy'}
            decoding="async"
            onLoad={() => setImgLoaded(true)}
            onError={() => setImgError(true)}
            className={`h-full w-full object-cover object-center transition-[opacity,transform] duration-500 ease-out group-hover:scale-[1.045] ${
              imgLoaded ? 'opacity-100' : 'opacity-0'
            }`}
          />
        </>
      ) : (
        <CartridgeSleeve
          title={game.title}
          family={family}
          platformLabel={platformLabel}
          manufacturerLabel={manufacturerLabel}
          year={game.year}
          status={resolved.verificationStatus}
          statusLabel={statusLabel}
          accent={theme.accent}
          softGlow={theme.softGlow}
          deepBg={theme.deepBg}
          role={role}
          showClassification={showClassification}
          showFamilyEdge={showFamilyEdge}
        />
      )}

      {/* Soft glossy rim light */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[inherit] ring-1 ring-inset ring-white/[0.1]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/[0.08] via-transparent to-black/35"
      />
    </div>
  );
}

function CartridgeSleeve({
  title,
  family,
  platformLabel,
  manufacturerLabel,
  year,
  status,
  statusLabel,
  accent,
  softGlow,
  deepBg,
  role,
  showClassification,
  showFamilyEdge,
}: {
  title: string;
  family: ConsoleFamily;
  platformLabel: string;
  manufacturerLabel: string;
  year: number;
  status: GameVerificationStatus;
  statusLabel: string;
  accent: string;
  softGlow: string;
  deepBg: string;
  role: CoverMediaRole;
  showClassification: boolean;
  showFamilyEdge: boolean;
}) {
  const isThumb = role === 'thumb';
  const isBanner = role === 'banner';

  const statusColor =
    status === 'REAL'
      ? '#2DD4BF'
      : status === 'DEMO'
      ? '#FBBF24'
      : '#D4D4D8';

  if (isThumb) {
    return (
      <div
        className="relative flex h-full w-full flex-col justify-between overflow-hidden p-2 select-none"
        style={{
          background: `radial-gradient(circle at 90% 10%, ${softGlow} 0%, transparent 65%), linear-gradient(155deg, ${deepBg} 0%, #0D0E12 100%)`,
        }}
      >
        <span
          className="font-mono-tabular truncate text-[9.5px] font-bold tracking-[0.06em]"
          style={{ color: accent }}
        >
          {platformLabel}
        </span>
        <span className="font-display line-clamp-2 text-[13px] leading-[0.95] font-extrabold text-[#F5F2EB]">
          {title}
        </span>
      </div>
    );
  }

  return (
    <div
      className={`relative flex h-full w-full flex-col justify-between overflow-hidden select-none ${
        isBanner ? 'p-7 sm:p-10' : 'p-4 sm:p-5'
      }`}
      style={{
        background: `radial-gradient(ellipse 95% 75% at 88% 8%, ${softGlow} 0%, transparent 62%), linear-gradient(155deg, ${deepBg} 0%, #101116 58%, #09090B 100%)`,
      }}
    >
      {/* Dot matrix hardware texture */}
      <div aria-hidden="true" className="evo-dot-grid pointer-events-none absolute inset-0 opacity-70" />

      {/* Large architectural disc/orb behind title */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-10 -bottom-10 rounded-full opacity-[0.14]"
        style={{
          width: isBanner ? '260px' : '155px',
          height: isBanner ? '260px' : '155px',
          backgroundColor: accent,
        }}
      />

      {/* Top colored manufacturer pill strip */}
      <div className="relative z-10 flex items-center justify-between gap-2">
        <span
          className="font-mono-tabular inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold tracking-[0.08em] uppercase"
          style={{
            backgroundColor: showFamilyEdge ? `${accent}24` : 'rgba(255,255,255,0.08)',
            color: accent,
          }}
        >
          <FamilyGlyph family={family} color={accent} className="h-3 w-3 shrink-0" />
          <span className="truncate">{platformLabel}</span>
        </span>

        {showClassification && (
          <span
            className="font-mono-tabular shrink-0 text-[9.5px] font-bold tracking-[0.1em]"
            style={{ color: statusColor }}
          >
            {statusLabel}
          </span>
        )}
      </div>

      {/* Center/Bottom bold editorial title block */}
      <div className="relative z-10 mt-auto pt-6">
        <p className="text-[11px] font-medium text-[#B8BAC4]">{manufacturerLabel}</p>
        <p
          className={`font-display mt-1 leading-[0.9] font-extrabold tracking-tight text-[#F5F2EB] ${
            isBanner ? 'text-4xl sm:text-6xl' : 'text-[28px] sm:text-[32px]'
          }`}
          style={{ textWrap: 'balance' }}
        >
          {title}
        </p>
        <div className="mt-3 flex items-center justify-between border-t border-white/[0.1] pt-2">
          <span className="font-mono-tabular text-[11px] font-semibold text-[#9B9CA6]">{year}</span>
          <span
            aria-hidden="true"
            className="h-1.5 w-8 rounded-full"
            style={{ backgroundColor: accent }}
          />
        </div>
      </div>
    </div>
  );
}
