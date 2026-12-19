import { useState } from 'react';
import {
  ArrowRight,
  Cpu,
  Gamepad2,
  Heart,
  Library,
  Monitor,
  Play,
  SlidersHorizontal,
} from 'lucide-react';
import {
  ConnectedGamepadInfo,
  GameItem,
  Language,
  PerformanceProfileId,
  SectionId,
} from '../types/evo';
import { EmulatorRuntimeStatus, PlatformConnectionState } from '../types/platform';
import { Dictionary } from '../data/i18n';
import { CONSOLES, CONSOLES_BY_ID } from '../data/consoles';
import { EMULATORS_BY_ID } from '../data/emulators';
import { getGameVerificationStatus, resolveGameMedia } from '../services/mediaResolver';
import { GameCover } from '../components/GameCover';
import { FAMILY_VISUAL_THEME, FamilyGlyph } from '../components/EvoIdentity';

interface HomeViewProps {
  games: GameItem[];
  recentIds: string[];
  favoriteIds: string[];
  playTimes: Record<string, number>;
  lastPlayedMap: Record<string, string>;
  language: Language;
  dict: Dictionary;
  activeProfile: PerformanceProfileId;
  gamepads: ConnectedGamepadInfo[];
  showDemoMarkers: boolean;
  connection: PlatformConnectionState;
  emulatorStatuses: EmulatorRuntimeStatus[];
  onOpenGame: (game: GameItem) => void;
  onToggleFavorite: (gameId: string) => void;
  onNavigate: (section: SectionId) => void;
  onSelectConsole: (consoleId: string) => void;
  onOpenEmulator: (emulatorId: string) => void;
  onOpenQuickMenu: () => void;
}

const QUICK_CONSOLE_IDS = [
  'ps2',
  'ps3',
  'ps1',
  'gamecube',
  'psp',
  'dreamcast',
  'snes',
  'n64',
  'xbox',
];

export function HomeView({
  games,
  recentIds,
  favoriteIds,
  playTimes,
  lastPlayedMap,
  language,
  dict,
  activeProfile,
  gamepads,
  showDemoMarkers,
  connection,
  emulatorStatuses,
  onOpenGame,
  onToggleFavorite,
  onNavigate,
  onSelectConsole,
  onOpenEmulator,
  onOpenQuickMenu,
}: HomeViewProps) {
  const gamesById = Object.fromEntries(games.map((g) => [g.id, g]));
  const recentGames = recentIds
    .map((id) => gamesById[id])
    .filter(Boolean) as GameItem[];
  const favoriteGames = favoriteIds
    .map((id) => gamesById[id])
    .filter(Boolean) as GameItem[];
  const defaultFeatured: GameItem | undefined = recentGames[0] || games[0];
  const [spotlightId, setSpotlightId] = useState<string>(defaultFeatured?.id ?? '');

  const featured: GameItem | undefined = gamesById[spotlightId] || defaultFeatured;
  const featuredPlatform = featured ? CONSOLES_BY_ID[featured.platformId] : undefined;
  const featuredHours = featured
    ? ((playTimes[featured.id] ?? featured.playTimeMinutes) / 60).toFixed(1)
    : '0.0';
  const featuredIsFav = featured ? favoriteIds.includes(featured.id) : false;

  const quickConsoles = QUICK_CONSOLE_IDS.map((id) => CONSOLES_BY_ID[id]).filter(
    Boolean
  );

  // Derive recently used emulators strictly from recent games
  const statusByEmuId = Object.fromEntries(
    emulatorStatuses.map((s) => [s.emulatorId, s])
  );
  const recentEmulatorIds: string[] = [];
  for (const g of recentGames) {
    const plat = CONSOLES_BY_ID[g.platformId];
    if (plat?.emulatorId && !recentEmulatorIds.includes(plat.emulatorId)) {
      recentEmulatorIds.push(plat.emulatorId);
    }
    if (recentEmulatorIds.length >= 4) break;
  }

  // Derive honest activity timeline strictly from real stored timestamps
  const activityEntries = recentGames
    .map((game) => {
      const iso = lastPlayedMap[game.id] ?? game.lastPlayedIso;
      if (!iso) return null;
      return { game, iso, platform: CONSOLES_BY_ID[game.platformId] };
    })
    .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry))
    .sort((a, b) => new Date(b.iso).getTime() - new Date(a.iso).getTime())
    .slice(0, 4);

  const installedEmulatorCount = emulatorStatuses.filter((e) => e.installed).length;

  const profileLabels: Record<PerformanceProfileId, string> = {
    silent: dict.performance.profileSilent,
    balanced: dict.performance.profileBalanced,
    performance: dict.performance.profilePerf,
    custom: dict.performance.profileCustom,
  };

  const featuredBanner = featured ? resolveGameMedia(featured, 'banner') : null;
  const featuredTheme = FAMILY_VISUAL_THEME[featuredPlatform?.family || 'playstation'];
  const featuredStatus = featured ? getGameVerificationStatus(featured) : 'UNVERIFIED';

  return (
    <div className="evo-view-enter evo-ambient-top">
      <div className="mx-auto max-w-[2040px] space-y-12 px-4 py-6 sm:px-6 lg:px-10 lg:py-8 2xl:px-14">
        {/* ROW 1: EDITORIAL OPERATIONS STAGE (Asymmetric Spotlight + Continue Playing + Live System) */}
        <section className="grid items-stretch gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(380px,0.85fr)]">
          {/* Primary Spotlight Module (image shown ONLY if verified landscape hero exists) */}
          <div
            className="group relative flex min-h-[410px] flex-col justify-end overflow-hidden bg-[#0A0C11] sm:min-h-[460px] 2xl:min-h-[520px]"
            style={{
              backgroundImage: `radial-gradient(ellipse at 82% 20%, ${featuredTheme.softGlow} 0%, transparent 58%), linear-gradient(135deg, #131824 0%, #070709 68%)`,
            }}
          >
            {featured && featuredBanner?.verified && featuredBanner.url ? (
              <img
                key={featured.id}
                src={featuredBanner.url}
                alt={featured.title}
                referrerPolicy="no-referrer"
                loading="eager"
                decoding="async"
                className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.015]"
              />
            ) : (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-8 right-8 hidden flex-col items-end gap-2 select-none sm:flex"
              >
                <span
                  className="font-display text-6xl font-extrabold tracking-[0.14em] opacity-18 lg:text-8xl"
                  style={{ color: featuredTheme.accent }}
                >
                  {featuredPlatform?.monogram || 'EVO'}
                </span>
                <span className="font-mono-tabular text-xs tracking-[0.1em] text-[#9CA3AF]/75">
                  {featured
                    ? dict.home.typographicSleeveLabel
                    : connection.mode === 'linux'
                    ? language === 'es'
                      ? 'Sin biblioteca sincronizada desde el daemon Linux'
                      : 'No library synced from Linux daemon'
                    : ''}
                </span>
              </div>
            )}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-[#070709]/92 via-[#070709]/68 to-transparent"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#070709] via-[#070709]/24 to-transparent"
            />

            {featured ? (
              <div className="relative z-10 max-w-2xl p-6 sm:p-9 lg:p-11">
                <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#C9CED8]">
                  <span className="font-semibold tracking-[0.16em] text-[#F5E100]">
                    {dict.home.featuredLabel}
                  </span>
                  <span aria-hidden="true" className="text-white/25">·</span>
                  <span className="font-semibold text-[#0EA5FF]">
                    {featuredPlatform?.shortName}
                  </span>
                  <span aria-hidden="true" className="text-white/25">·</span>
                  <span className="text-[#D1D5DB]">
                    {featuredPlatform?.familyLabel || featuredTheme.label}
                  </span>
                  <span aria-hidden="true" className="text-white/25">·</span>
                  <span className="tabular-nums">{featured.year}</span>
                  {showDemoMarkers && (
                    <>
                      <span aria-hidden="true" className="text-white/25">·</span>
                      <span
                        className={
                          featuredStatus === 'REAL'
                            ? 'font-mono-tabular font-semibold text-[#0EA5FF]'
                            : 'font-mono-tabular font-semibold text-[#F5E100]'
                        }
                      >
                        {dict.verification[featuredStatus]}
                      </span>
                    </>
                  )}
                </div>

                <h1
                  className="font-display mt-3 text-5xl leading-[0.9] font-extrabold tracking-tight text-[#F4F4F6] sm:text-7xl"
                  style={{ textWrap: 'balance' }}
                >
                  {featured.title}
                </h1>

                <p className="mt-3.5 max-w-xl text-sm leading-relaxed text-[#D1D5DB]/90 sm:text-[15px]">
                  {language === 'es' ? featured.summaryEs : featured.summaryEn}
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-2.5 text-xs text-[#9CA3AF]">
                  <span>{featured.genre}</span>
                  <span aria-hidden="true" className="text-white/25">·</span>
                  <span className="font-mono-tabular text-[#E5E7EB]">
                    {featuredHours} h {dict.home.hoursPlayed}
                  </span>
                </div>

                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    data-game-id={featured.id}
                    onClick={() => onOpenGame(featured)}
                    className="flex h-12 items-center gap-2.5 bg-[#F5E100] px-7 text-sm font-bold tracking-wide text-[#070709] transition-all hover:brightness-105 active:scale-[0.98] whitespace-nowrap shrink-0"
                  >
                    <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                    <span>{dict.home.resume}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(featured.id)}
                    aria-label={
                      featuredIsFav ? dict.modal.favoriteRemove : dict.modal.favoriteAdd
                    }
                    className={`flex h-12 items-center gap-2 px-5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      featuredIsFav
                        ? 'bg-[#F5E100]/16 text-[#F5E100] ring-1 ring-inset ring-[#F5E100]/50'
                        : 'bg-white/[0.08] text-[#F4F4F6] hover:bg-white/[0.15]'
                    }`}
                  >
                    <Heart
                      className={`h-4 w-4 ${featuredIsFav ? 'fill-current' : ''}`}
                      aria-hidden="true"
                    />
                    <span>
                      {featuredIsFav
                        ? dict.modal.favoriteRemove
                        : dict.modal.favoriteAdd}
                    </span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="relative z-10 max-w-2xl p-6 sm:p-9 lg:p-11">
                <p className="font-mono-tabular text-xs font-semibold tracking-[0.14em] text-[#F5E100]">
                  {connection.mode.toUpperCase()} · {connection.status}
                </p>
                <h1 className="font-display mt-3 text-5xl leading-[0.92] font-extrabold tracking-tight text-[#F4F4F6] sm:text-6xl">
                  {language === 'es'
                    ? 'Sin juegos indexados en Linux'
                    : 'No Linux games indexed'}
                </h1>
                <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#C9CED8]">
                  {language === 'es'
                    ? 'EVO no mezcla datos DEMO cuando el modo LINUX está activo. Conecta el servicio local en Configuración → Sistema para cargar Steam, Heroic, Lutris, juegos nativos y ROMs.'
                    : 'EVO never mixes DEMO entries into LINUX mode. Connect the local daemon in Settings → System to load Steam, Heroic, Lutris, native titles, and ROMs.'}
                </p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => onNavigate('settings')}
                    className="flex h-12 items-center gap-2 bg-[#F5E100] px-6 text-xs font-bold tracking-wide text-[#070709]"
                  >
                    <span>{dict.pcGames.checkConnection}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Right Operations Column: Continue Playing + Real Connection & Profile */}
          <div className="flex flex-col justify-between gap-4">
            {/* Continue Playing Stack */}
            <div className="flex flex-1 flex-col justify-between bg-[#0C0E13] p-5 sm:p-6">
              <div className="flex items-center justify-between border-b border-white/[0.07] pb-3.5">
                <h2 className="font-display text-2xl font-bold tracking-wide text-[#F4F4F6]">
                  {dict.home.continuePlaying}
                </h2>
                <span className="font-mono-tabular text-xs text-[#8C93A3]">
                  {recentGames.length}
                </span>
              </div>

              <div className="mt-4 space-y-3">
                {recentGames.slice(0, 2).map((game) => {
                  const platform = CONSOLES_BY_ID[game.platformId];
                  const hours = (
                    (playTimes[game.id] ?? game.playTimeMinutes) / 60
                  ).toFixed(1);
                  const isSpot = featured ? game.id === featured.id : false;
                  return (
                    <button
                      key={game.id}
                      type="button"
                      data-game-id={game.id}
                      onMouseEnter={() => setSpotlightId(game.id)}
                      onFocus={() => setSpotlightId(game.id)}
                      onClick={() => onOpenGame(game)}
                      className={`evo-tile flex w-full items-center gap-4 p-3 text-left transition-colors ${
                        isSpot
                          ? 'bg-[#151A25] ring-1 ring-inset ring-[#F5E100]/75'
                          : 'bg-[#121620] hover:bg-[#171C28]'
                      }`}
                    >
                      <GameCover
                        game={game}
                        role="thumb"
                        priority
                        language={language}
                        showFamilyEdge={false}
                        className="h-20 w-15 shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="font-display truncate text-2xl font-bold tracking-wide text-[#F4F4F6]">
                          {game.title}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-[#9CA3AF]">
                          {platform?.shortName} · {game.genre} · {game.year}
                        </p>
                        <p className="font-mono-tabular mt-1.5 text-xs font-medium text-[#0EA5FF]">
                          {hours} h {dict.home.hoursPlayed}
                        </p>
                      </div>
                      <Play
                        className={`mr-1 h-4 w-4 shrink-0 ${
                          isSpot ? 'text-[#F5E100] fill-current' : 'text-[#8C93A3]'
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Real System & Performance Summary Strip */}
            <div className="bg-[#0C0E13] p-5 sm:p-6">
              <div className="grid grid-cols-2 gap-x-5 gap-y-4">
                <button
                  type="button"
                  onClick={() => onNavigate('settings')}
                  className="text-left transition-opacity hover:opacity-85"
                >
                  <p className="text-xs font-medium text-[#9CA3AF]">
                    {dict.home.environmentLabel}
                  </p>
                  <p className="mt-1 text-sm font-semibold">
                    <span className="font-mono-tabular text-[#F5E100]">
                      {connection.mode.toUpperCase()}
                    </span>
                    <span aria-hidden="true" className="mx-1.5 text-white/25">·</span>
                    <span
                      className={
                        connection.status === 'CONNECTED'
                          ? 'text-[#0EA5FF]'
                          : connection.status === 'ERROR'
                          ? 'text-red-400'
                          : 'text-[#D1D5DB]'
                      }
                    >
                      {connection.status}
                    </span>
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('performance')}
                  className="text-left transition-opacity hover:opacity-85"
                >
                  <p className="text-xs font-medium text-[#9CA3AF]">
                    {dict.home.profileLabel}
                  </p>
                  <p className="font-display mt-0.5 text-2xl font-bold tracking-wide text-[#0EA5FF]">
                    {profileLabels[activeProfile]}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('emulators')}
                  className="text-left transition-opacity hover:opacity-85"
                >
                  <p className="text-xs font-medium text-[#9CA3AF]">
                    {dict.home.emulatorsLabel}
                  </p>
                  <p className="font-mono-tabular mt-1 text-xs font-semibold text-[#F4F4F6]">
                    {installedEmulatorCount} {language === 'es' ? 'instalados' : 'installed'}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={onOpenQuickMenu}
                  className="flex h-12 items-center justify-between bg-[#151A25] px-3.5 text-left text-xs font-semibold text-[#F4F4F6] transition-colors hover:bg-[#1E2535] hover:text-[#F5E100]"
                >
                  <span>{dict.home.openQuickMenu}</span>
                  <SlidersHorizontal
                    className="h-4 w-4 shrink-0 text-[#0EA5FF]"
                    aria-hidden="true"
                  />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* QUICK ACCESS: SINGLE NON-DUPLICATED ROUTES (Library, Consoles, PC Games) */}
        <section aria-label={dict.home.quickAccess} className="grid gap-3 md:grid-cols-3">
          <button
            type="button"
            onClick={() => onNavigate('library')}
            className="evo-tile group flex items-center justify-between gap-4 bg-[#0C0E13] px-6 py-5 text-left transition-colors hover:bg-[#141925]"
          >
            <div className="flex min-w-0 items-center gap-4">
              <Library className="h-5 w-5 shrink-0 text-[#F5E100]" aria-hidden="true" />
              <div className="min-w-0">
                <p className="font-display truncate text-2xl font-bold tracking-wide text-[#F4F4F6] group-hover:text-[#F5E100] transition-colors">
                  {dict.home.openLibrary}
                </p>
                <p className="truncate text-xs text-[#9CA3AF]">
                  {games.length} {dict.verification.DEMO.toLowerCase()} · {dict.home.libraryAccessDesc}
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-[#8C93A3] group-hover:text-[#F5E100]" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('consoles')}
            className="evo-tile group flex items-center justify-between gap-4 bg-[#0C0E13] px-6 py-5 text-left transition-colors hover:bg-[#141925]"
          >
            <div className="flex min-w-0 items-center gap-4">
              <Gamepad2 className="h-5 w-5 shrink-0 text-[#0EA5FF]" aria-hidden="true" />
              <div className="min-w-0">
                <p className="font-display truncate text-2xl font-bold tracking-wide text-[#F4F4F6] group-hover:text-[#0EA5FF] transition-colors">
                  {dict.consoles.title}
                </p>
                <p className="truncate text-xs text-[#9CA3AF]">
                  {CONSOLES.length} · {dict.home.consolesAccessDesc}
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-[#8C93A3] group-hover:text-[#0EA5FF]" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('pc-games')}
            className="evo-tile group flex items-center justify-between gap-4 bg-[#0C0E13] px-6 py-5 text-left transition-colors hover:bg-[#141925]"
          >
            <div className="flex min-w-0 items-center gap-4">
              <Monitor className="h-5 w-5 shrink-0 text-[#F4F4F6]" aria-hidden="true" />
              <div className="min-w-0">
                <p className="font-display truncate text-2xl font-bold tracking-wide text-[#F4F4F6] group-hover:text-[#F5E100] transition-colors">
                  {dict.pcGames.title}
                </p>
                <p className="truncate text-xs text-[#9CA3AF]">
                  {dict.home.pcGamesAccessDesc}
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-[#8C93A3] group-hover:text-[#F5E100]" aria-hidden="true" />
          </button>
        </section>

        {/* ROW 2: RECENT GAMES — INTERACTIVE TYPOGRAPHIC SLEEVE RAIL */}
        <section className="space-y-4">
          <div className="flex items-end justify-between border-b border-white/[0.07] pb-3">
            <h2 className="font-display text-3xl font-bold tracking-wide text-[#F4F4F6]">
              {dict.home.recentGames}
            </h2>
            <span className="font-mono-tabular text-xs text-[#8C93A3]">
              {Math.min(recentGames.length, 6)} / {games.length}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {recentGames.slice(0, 6).map((game) => {
              const platform = CONSOLES_BY_ID[game.platformId];
              const isFav = favoriteIds.includes(game.id);
              const isSpotlight = featured ? game.id === featured.id : false;
              return (
                <div key={game.id} className="group flex flex-col">
                  <div className="relative">
                    <button
                      type="button"
                      data-game-id={game.id}
                      onMouseEnter={() => setSpotlightId(game.id)}
                      onFocus={() => setSpotlightId(game.id)}
                      onClick={() => onOpenGame(game)}
                      className={`evo-tile block w-full overflow-hidden text-left shadow-[0_12px_28px_rgba(0,0,0,0.45)] ${
                        isSpotlight
                          ? 'ring-2 ring-[#F5E100]'
                          : 'ring-1 ring-white/[0.08] hover:ring-[#F5E100]/70'
                      }`}
                    >
                      <GameCover
                        game={game}
                        role="cover"
                        priority={isSpotlight}
                        language={language}
                        showClassification={showDemoMarkers}
                        className="aspect-[3/4] w-full"
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(game.id)}
                      aria-label={
                        isFav ? dict.modal.favoriteRemove : dict.modal.favoriteAdd
                      }
                      className={`absolute top-2.5 right-2.5 flex h-9 w-9 items-center justify-center rounded-full bg-[#070709]/80 backdrop-blur-sm transition-all ${
                        isFav
                          ? 'text-[#F5E100] ring-1 ring-[#F5E100]/60'
                          : 'text-[#C9CED8] opacity-0 group-hover:opacity-100 focus-visible:opacity-100 hover:text-[#F4F4F6]'
                      }`}
                    >
                      <Heart
                        className={`h-3.5 w-3.5 ${isFav ? 'fill-current' : ''}`}
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                  <div className="mt-2.5 flex items-baseline justify-between gap-2">
                    <h3
                      className={`truncate text-sm font-semibold transition-colors ${
                        isSpotlight ? 'text-[#F5E100]' : 'text-[#F4F4F6]'
                      }`}
                    >
                      {game.title}
                    </h3>
                    <span className="font-mono-tabular shrink-0 text-xs text-[#9CA3AF]">
                      {platform?.shortName}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-[#8C93A3]">
                    {game.genre} · {game.year}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* ROW 3: EDITORIAL SPLIT (Favorites + Recent Emulators + Honest Activity) */}
        <section className="grid gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,0.9fr)]">
          {/* Favorites */}
          <div className="space-y-4">
            <div className="flex items-end justify-between border-b border-white/[0.07] pb-3">
              <h2 className="font-display text-3xl font-bold tracking-wide text-[#F4F4F6]">
                {dict.home.favoriteGames}
              </h2>
              <span className="font-mono-tabular text-xs text-[#8C93A3]">
                {favoriteGames.length}
              </span>
            </div>

            {favoriteGames.length === 0 ? (
              <div className="bg-[#0C0E13] px-6 py-12 text-center">
                <p className="text-sm font-medium text-[#F4F4F6]">
                  {dict.home.noFavorites}
                </p>
                <p className="mt-1 text-xs text-[#9CA3AF]">
                  {dict.home.addFavoritesHint}
                </p>
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {favoriteGames.slice(0, 4).map((game) => {
                  const platform = CONSOLES_BY_ID[game.platformId];
                  const hours = (
                    (playTimes[game.id] ?? game.playTimeMinutes) / 60
                  ).toFixed(1);
                  return (
                    <button
                      key={game.id}
                      type="button"
                      data-game-id={game.id}
                      onClick={() => onOpenGame(game)}
                      className="evo-tile flex items-center gap-4 bg-[#0C0E13] p-3.5 text-left transition-colors hover:bg-[#141925]"
                    >
                      <GameCover
                        game={game}
                        role="thumb"
                        language={language}
                        showFamilyEdge={false}
                        className="h-20 w-15 shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="font-display truncate text-2xl font-bold tracking-wide text-[#F4F4F6]">
                          {game.title}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-[#9CA3AF]">
                          {platform?.shortName} · {game.genre}
                        </p>
                        <p className="font-mono-tabular mt-1.5 text-xs font-medium text-[#0EA5FF]">
                          {hours} h {dict.home.hoursPlayed}
                        </p>
                      </div>
                      <ArrowRight
                        className="mr-1 h-4 w-4 shrink-0 text-[#8C93A3]"
                        aria-hidden="true"
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Secondary Modules: Recent Emulators & Activity */}
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-1">
            {/* Recent Emulators */}
            <div className="space-y-3">
              <div className="flex items-end justify-between border-b border-white/[0.07] pb-3">
                <h2 className="font-display text-2xl font-bold tracking-wide text-[#F4F4F6]">
                  {dict.home.recentEmulators}
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('emulators')}
                  className="text-xs font-semibold text-[#9CA3AF] hover:text-[#F5E100]"
                >
                  {dict.home.viewAll}
                </button>
              </div>
              <div className="divide-y divide-white/[0.06] bg-[#0C0E13]">
                {recentEmulatorIds.map((emuId) => {
                  const emu = EMULATORS_BY_ID[emuId];
                  if (!emu) return null;
                  const runtime = statusByEmuId[emuId];
                  return (
                    <button
                      key={emuId}
                      type="button"
                      onClick={() => onOpenEmulator(emuId)}
                      className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-[#141925]"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <Cpu
                          className="h-4 w-4 shrink-0 text-[#0EA5FF]"
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[#F4F4F6]">
                            {emu.name}
                          </p>
                          <p className="truncate text-xs text-[#8C93A3]">
                            {emu.supportedPlatforms.slice(0, 3).join(', ').toUpperCase()}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`font-mono-tabular shrink-0 text-xs font-medium ${
                          runtime?.installed ? 'text-[#0EA5FF]' : 'text-[#9CA3AF]'
                        }`}
                      >
                        {runtime?.installed
                          ? language === 'es'
                            ? 'Instalado'
                            : 'Installed'
                          : language === 'es'
                          ? 'No instalado'
                          : 'Not installed'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Honest Recent Activity */}
            <div className="space-y-3">
              <div className="flex items-end justify-between border-b border-white/[0.07] pb-3">
                <h2 className="font-display text-2xl font-bold tracking-wide text-[#F4F4F6]">
                  {dict.home.recentActivity}
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('captures')}
                  className="text-xs font-semibold text-[#9CA3AF] hover:text-[#F5E100]"
                >
                  {dict.nav.captures}
                </button>
              </div>
              {activityEntries.length === 0 ? (
                <p className="bg-[#0C0E13] px-4 py-6 text-xs text-[#9CA3AF]">
                  {dict.home.noActivity}
                </p>
              ) : (
                <ul className="divide-y divide-white/[0.06] bg-[#0C0E13]">
                  {activityEntries.map(({ game, iso, platform }) => (
                    <li key={game.id}>
                      <button
                        type="button"
                        onClick={() => onOpenGame(game)}
                        className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left text-xs transition-colors hover:bg-[#141925]"
                      >
                        <div className="min-w-0">
                          <span className="truncate font-semibold text-[#E5E7EB]">
                            {game.title}
                          </span>
                          <span className="ml-2 text-[#8C93A3]">
                            {platform?.shortName}
                          </span>
                        </div>
                        <span className="font-mono-tabular shrink-0 text-xs text-[#9CA3AF]">
                          {new Date(iso).toLocaleDateString()}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>

        {/* ROW 4: QUICK CONSOLES — EMBLEM SHELF (direct platform filters) */}
        <section className="space-y-4 pb-8">
          <div className="flex items-end justify-between border-b border-white/[0.07] pb-3">
            <h2 className="font-display text-3xl font-bold tracking-wide text-[#F4F4F6]">
              {dict.home.quickConsoles}
            </h2>
            <span className="font-mono-tabular text-xs text-[#8C93A3]">
              {quickConsoles.length} / {CONSOLES.length}
            </span>
          </div>

          <div className="no-scrollbar flex gap-3 overflow-x-auto pb-2">
            {quickConsoles.map((consoleItem) => {
              const count = games.filter(
                (g) => g.platformId === consoleItem.id
              ).length;
              const theme = FAMILY_VISUAL_THEME[consoleItem.family];
              return (
                <button
                  key={consoleItem.id}
                  type="button"
                  onClick={() => onSelectConsole(consoleItem.id)}
                  className="evo-tile group flex min-w-[148px] flex-1 flex-col justify-between bg-[#0C0E13] px-5 py-5 text-left transition-colors hover:bg-[#141925]"
                  style={{
                    backgroundImage: `radial-gradient(circle at 100% 0%, ${theme.softGlow} 0%, transparent 64%)`,
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="font-display text-3xl font-extrabold tracking-wider transition-transform duration-200 group-hover:translate-x-0.5"
                      style={{ color: consoleItem.accentColor }}
                    >
                      {consoleItem.monogram}
                    </span>
                    <FamilyGlyph
                      family={consoleItem.family}
                      color={theme.accent}
                      className="h-4.5 w-4.5 opacity-80"
                    />
                  </div>
                  <div className="mt-5">
                    <p className="truncate text-xs font-semibold text-[#F4F4F6]">
                      {consoleItem.shortName}
                    </p>
                    <p className="font-mono-tabular mt-0.5 text-xs text-[#8C93A3]">
                      {count} demo
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
