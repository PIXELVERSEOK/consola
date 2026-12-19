import { ConsoleFamily } from '../types/evo';

/**
 * EVO original geometric brand mark — minimal angular chevron + wordmark.
 */
export function EvoBrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <path d="M3 5H15L11.5 11H3V5Z" fill="#F5E100" />
        <path d="M3 13H17.5L14 19H3V13Z" fill="#0EA5FF" />
        <path d="M18.5 5H21.5L17.5 19H14.5L18.5 5Z" fill="#F5E100" />
      </svg>
      {!compact && (
        <span className="font-display text-[30px] leading-none font-extrabold tracking-[0.16em] text-[#F5E100]">
          EVO
        </span>
      )}
    </span>
  );
}

/**
 * Original non-trademarked geometric emblems representing each console manufacturer family.
 * Used consistently across Home, Consoles, and GameCover fallback frames.
 */
export function FamilyGlyph({
  family,
  color = 'currentColor',
  className = 'h-5 w-5',
}: {
  family: ConsoleFamily;
  color?: string;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="1.8"
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
      className={className}
    >
      {family === 'atari' && (
        <>
          <line x1="12" y1="4" x2="12" y2="20" />
          <path d="M8 5C8 11 6.5 15.5 4 19" />
          <path d="M16 5C16 11 17.5 15.5 20 19" />
        </>
      )}
      {family === 'nintendo' && (
        <>
          <rect x="4" y="7" width="16" height="10" rx="5" />
          <line x1="9" y1="10" x2="9" y2="14" />
          <line x1="7" y1="12" x2="11" y2="12" />
          <circle cx="15.5" cy="11" r="0.8" fill={color} stroke="none" />
          <circle cx="17.2" cy="13" r="0.8" fill={color} stroke="none" />
        </>
      )}
      {family === 'sega' && (
        <>
          <path d="M5 17C5 10.5 9.5 6 16 6H19" />
          <path d="M9.5 18C9.5 13 12.5 10.5 17.5 10.5H19" />
        </>
      )}
      {family === 'playstation' && (
        <>
          <polygon points="12,4 20,18 4,18" />
          <line x1="12" y1="9" x2="12" y2="15" />
        </>
      )}
      {family === 'xbox' && (
        <>
          <circle cx="12" cy="12" r="8" />
          <path d="M7.5 7.5L16.5 16.5" />
          <path d="M16.5 7.5L7.5 16.5" />
        </>
      )}
    </svg>
  );
}

/**
 * Shared visual treatment palette per manufacturer family for consistent console framing.
 */
export const FAMILY_VISUAL_THEME: Record<
  ConsoleFamily,
  { accent: string; softGlow: string; label: string }
> = {
  atari: {
    accent: '#F5E100',
    softGlow: 'rgba(245, 225, 0, 0.14)',
    label: 'Atari',
  },
  nintendo: {
    accent: '#0EA5FF',
    softGlow: 'rgba(14, 165, 255, 0.15)',
    label: 'Nintendo',
  },
  sega: {
    accent: '#F5E100',
    softGlow: 'rgba(245, 225, 0, 0.13)',
    label: 'Sega',
  },
  playstation: {
    accent: '#0EA5FF',
    softGlow: 'rgba(14, 165, 255, 0.16)',
    label: 'PlayStation',
  },
  xbox: {
    accent: '#F5E100',
    softGlow: 'rgba(245, 225, 0, 0.14)',
    label: 'Xbox',
  },
};

/**
 * Original geometric console OS navigation symbols for the EVO Side Rail.
 * Distinct stroke weight and angular geometry aligned with the EVO brand mark.
 */
export function EvoNavGlyph({
  section,
  active = false,
  className = 'h-5 w-5',
}: {
  section:
    | 'home'
    | 'library'
    | 'consoles'
    | 'emulators'
    | 'pc-games'
    | 'performance'
    | 'captures'
    | 'settings';
  active?: boolean;
  className?: string;
}) {
  const stroke = active ? '#F5E100' : 'currentColor';
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke={stroke}
      strokeWidth={active ? '2' : '1.75'}
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
      className={className}
    >
      {section === 'home' && (
        <>
          <polygon points="4,11 12,4 20,11 20,20 4,20" />
          <line x1="9.5" y1="20" x2="9.5" y2="14" />
          <line x1="14.5" y1="20" x2="14.5" y2="14" />
          <line x1="9.5" y1="14" x2="14.5" y2="14" />
        </>
      )}
      {section === 'library' && (
        <>
          <rect x="4" y="5" width="4.5" height="14" />
          <rect x="10" y="5" width="4.5" height="14" />
          <path d="M16.5 6L20 18.5" />
          <line x1="4" y1="19" x2="20" y2="19" />
        </>
      )}
      {section === 'consoles' && (
        <>
          <path d="M4 9.5C4 7.5 5.5 6 7.5 6H16.5C18.5 6 20 7.5 20 9.5V15.5C20 17.2 18.6 18.5 17 18.5H15L13.5 16.5H10.5L9 18.5H7C5.4 18.5 4 17.2 4 15.5V9.5Z" />
          <line x1="8" y1="10" x2="8" y2="14" />
          <line x1="6" y1="12" x2="10" y2="12" />
          <circle cx="15.5" cy="11" r="0.8" fill={stroke} stroke="none" />
          <circle cx="17.2" cy="13.2" r="0.8" fill={stroke} stroke="none" />
        </>
      )}
      {section === 'emulators' && (
        <>
          <rect x="5" y="5" width="14" height="14" />
          <rect x="9" y="9" width="6" height="6" />
          <line x1="9" y1="3" x2="9" y2="5" />
          <line x1="15" y1="3" x2="15" y2="5" />
          <line x1="9" y1="19" x2="9" y2="21" />
          <line x1="15" y1="19" x2="15" y2="21" />
        </>
      )}
      {section === 'pc-games' && (
        <>
          <rect x="3.5" y="4.5" width="17" height="11.5" />
          <line x1="12" y1="16" x2="12" y2="19.5" />
          <line x1="8" y1="19.5" x2="16" y2="19.5" />
          <path d="M9.5 10.25H14.5M12 7.75V12.75" />
        </>
      )}
      {section === 'performance' && (
        <>
          <path d="M4.5 17A8.5 8.5 0 1 1 19.5 17" />
          <line x1="12" y1="13" x2="16.2" y2="8.8" />
          <circle cx="12" cy="13.5" r="1.4" fill={stroke} stroke="none" />
        </>
      )}
      {section === 'captures' && (
        <>
          <rect x="3.5" y="6" width="17" height="12.5" />
          <circle cx="12" cy="12.25" r="3" />
          <line x1="7" y1="6" x2="8.5" y2="4" />
          <line x1="17" y1="6" x2="15.5" y2="4" />
        </>
      )}
      {section === 'settings' && (
        <>
          <line x1="4" y1="7" x2="20" y2="7" />
          <line x1="4" y1="12" x2="20" y2="12" />
          <line x1="4" y1="17" x2="20" y2="17" />
          <rect x="7" y="5" width="3.5" height="4" fill="#070709" />
          <rect x="13.5" y="10" width="3.5" height="4" fill="#070709" />
          <rect x="8.5" y="15" width="3.5" height="4" fill="#070709" />
        </>
      )}
    </svg>
  );
}

