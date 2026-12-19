import { useState } from 'react';
import { GameItem } from '../types/evo';
import { CONSOLES_BY_ID } from '../data/consoles';

interface GameCoverProps {
  game: GameItem;
  className?: string;
  showTitleOverlay?: boolean;
}

export function GameCover({ game, className = '', showTitleOverlay = false }: GameCoverProps) {
  const [imgError, setImgError] = useState(false);
  const platform = CONSOLES_BY_ID[game.platformId];
  const hasRealImage = Boolean(game.coverImage) && !imgError;

  return (
    <div className={`relative overflow-hidden bg-[#0C0E13] ${className}`}>
      {hasRealImage ? (
        <img
          src={game.coverImage}
          alt={game.title}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgError(true)}
          className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]"
        />
      ) : (
        <GeometricCoverArt game={game} platformLabel={platform?.monogram || 'EVO'} />
      )}

      {/* Subtle glass-edge top sheen for physical console cover feel */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-white/[0.08]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-white/[0.06] to-transparent"
      />

      {showTitleOverlay && (
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070709]/92 via-[#070709]/25 to-transparent" />
      )}
    </div>
  );
}

function GeometricCoverArt({
  game,
  platformLabel,
}: {
  game: GameItem;
  platformLabel: string;
}) {
  const accent = game.coverAccent || '#F5E100';

  return (
    <div
      className="relative flex h-full w-full flex-col justify-between overflow-hidden p-4 select-none"
      style={{
        background: `radial-gradient(circle at 80% 18%, ${accent}1F 0%, transparent 52%), linear-gradient(165deg, #151923 0%, #090A0E 100%)`,
      }}
    >
      {/* Bespoke geometric console archive artwork */}
      <svg
        aria-hidden="true"
        viewBox="0 0 240 320"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-45 transition-transform duration-500 ease-out group-hover:scale-[1.05]"
        preserveAspectRatio="xMidYMid slice"
      >
        {game.coverVariant === 'vector' && (
          <>
            <line x1="-10" y1="245" x2="250" y2="75" stroke={accent} strokeWidth="1.6" />
            <line x1="-10" y1="275" x2="250" y2="105" stroke="rgba(255,255,255,0.18)" strokeWidth="1" />
            <polygon points="120,58 196,192 44,192" fill={accent} fillOpacity="0.06" stroke={accent} strokeWidth="1.3" />
            <circle cx="120" cy="148" r="24" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="1" />
          </>
        )}
        {game.coverVariant === 'horizon' && (
          <>
            <circle cx="120" cy="138" r="66" fill={accent} fillOpacity="0.05" stroke={accent} strokeWidth="1.6" />
            <line x1="0" y1="184" x2="240" y2="184" stroke="rgba(255,255,255,0.32)" strokeWidth="1" />
            <line x1="0" y1="204" x2="240" y2="204" stroke={accent} strokeWidth="1.2" strokeOpacity="0.7" />
            <line x1="0" y1="228" x2="240" y2="228" stroke="rgba(255,255,255,0.18)" strokeWidth="1" />
            <line x1="0" y1="258" x2="240" y2="258" stroke="rgba(255,255,255,0.09)" strokeWidth="1" />
          </>
        )}
        {game.coverVariant === 'circuit' && (
          <>
            <path d="M16 48 H98 V116 H188 V224" fill="none" stroke={accent} strokeWidth="1.6" />
            <path d="M224 62 H148 V172 H68 V282" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="1" />
            <rect x="88" y="106" width="20" height="20" fill={accent} fillOpacity="0.14" stroke={accent} strokeWidth="1.2" />
            <rect x="138" y="162" width="20" height="20" fill={accent} fillOpacity="0.28" />
          </>
        )}
        {game.coverVariant === 'signal' && (
          <>
            <path d="M0 160 Q60 82 120 160 T240 160" fill="none" stroke={accent} strokeWidth="1.8" />
            <path d="M0 186 Q60 118 120 186 T240 186" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="1" />
            <path d="M0 132 Q60 62 120 132 T240 132" fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="1" />
          </>
        )}
        {game.coverVariant === 'strata' && (
          <>
            <rect x="26" y="64" width="188" height="20" fill={accent} fillOpacity="0.2" />
            <rect x="26" y="96" width="138" height="12" fill="rgba(255,255,255,0.18)" />
            <rect x="26" y="120" width="164" height="12" fill="rgba(255,255,255,0.1)" />
            <rect x="26" y="156" width="96" height="84" fill={accent} fillOpacity="0.06" stroke={accent} strokeWidth="1.3" />
          </>
        )}
        {game.coverVariant === 'monolith' && (
          <>
            <rect x="84" y="40" width="72" height="190" fill="#171B26" stroke={accent} strokeWidth="1.4" />
            <line x1="120" y1="40" x2="120" y2="230" stroke="rgba(255,255,255,0.18)" strokeWidth="1" />
            <line x1="0" y1="230" x2="240" y2="230" stroke={accent} strokeWidth="1.4" strokeOpacity="0.6" />
          </>
        )}
      </svg>

      <div className="relative z-10 flex items-center justify-between text-[10px] font-semibold">
        <span className="font-mono-tabular tracking-[0.16em]" style={{ color: accent }}>
          {platformLabel}
        </span>
        <span className="font-mono-tabular text-[#8C93A3]">{game.year}</span>
      </div>

      <div className="relative z-10">
        <p className="font-display text-[26px] leading-[0.98] font-bold tracking-wide text-[#F4F4F6]">
          {game.title}
        </p>
        <p className="mt-1.5 text-[11px] font-medium text-[#9CA3AF]">{game.genre}</p>
      </div>
    </div>
  );
}
