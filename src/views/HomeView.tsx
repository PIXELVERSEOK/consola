import { useState } from 'react';
import { ArrowRight, Play, Heart } from 'lucide-react';
import {
  ConnectedGamepadInfo,
  GameItem,
  Language,
  PerformanceProfileId,
  SectionId,
} from '../types/evo';
import { Dictionary } from '../data/i18n';
import { CONSOLES, CONSOLES_BY_ID } from '../data/consoles';
import { GameCover } from '../components/GameCover';
import { PlatformConnectionState } from '../types/platform';

interface HomeViewProps {
  games: GameItem[];
  recentIds: string[];
  favoriteIds: string[];
  playTimes: Record<string, number>;
  language: Language;
  dict: Dictionary;
  activeProfile: PerformanceProfileId;
  gamepads: ConnectedGamepadInfo[];
  showDemoMarkers: boolean;
  connection: PlatformConnectionState;
  installedEmulatorCount: number;
  onOpenGame: (game: GameItem) => void;
  onToggleFavorite: (gameId: string) => void;
  onNavigate: (section: SectionId) => void;
  onSelectConsole: (consoleId: string) => void;
}

const QUICK_CONSOLE_IDS = ['ps2', 'ps3', 'ps1', 'gamecube', 'psp', 'dreamcast', 'snes', 'n64', 'xbox'];

export function HomeView({
  games,
  recentIds,
  favoriteIds,
  playTimes,
  language,
  dict,
  activeProfile,
  gamepads,
  showDemoMarkers,
  connection,
  installedEmulatorCount,
  onOpenGame,
  onToggleFavorite,
  onNavigate,
  onSelectConsole,
}: HomeViewProps) {
  const gamesById = Object.fromEntries(games.map((g) => [g.id, g]));
  const recentGames = recentIds.map((id) => gamesById[id]).filter(Boolean) as GameItem[];
  const favoriteGames = favoriteIds.map((id) => gamesById[id]).filter(Boolean) as GameItem[];
  const defaultFeatured = recentGames[0] || games[0];
  const [spotlightId, setSpotlightId] = useState<string>(defaultFeatured.id);

  const featured = gamesById[spotlightId] || defaultFeatured;
  const featuredPlatform = CONSOLES_BY_ID[featured.platformId];
  const featuredHours = ((playTimes[featured.id] ?? featured.playTimeMinutes) / 60).toFixed(1);
  const quickConsoles = QUICK_CONSOLE_IDS.map((id) => CONSOLES_BY_ID[id]).filter(Boolean);

  const profileLabels: Record<PerformanceProfileId, string> = {
    silent: dict.performance.profileSilent,
    balanced: dict.performance.profileBalanced,
    performance: dict.performance.profilePerf,
    custom: dict.performance.profileCustom,
  };

  return (
    <div className="evo-view-enter space-y-14 pb-16">
      {/* CINEMATIC FULL-BLEED SPOTLIGHT HERO */}
      <section className="relative flex min-h-[540px] w-full flex-col justify-between overflow-hidden bg-[#070709] sm:min-h-[600px]">
        {/* Dynamic spotlight backdrop */}
        <img
          key={featured.id}
          src={
            featured.heroImage ||
            featured.coverImage ||
            '/src/assets/images/hero_evo_apex_1797663416733.jpg'
          }
          alt={featured.title}
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-500"
        />
        {/* Measured contrast scrims */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#070709] via-[#070709]/80 to-[#070709]/20"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#070709] via-[#070709]/25 to-[#070709]/45"
        />

        {/* Hero focal content */}
        <div className="relative mx-auto flex w-full max-w-[1640px] flex-1 flex-col justify-end px-5 pt-20 pb-10 sm:px-8 lg:px-14">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2.5 text-xs font-medium text-[#C9CED8]">
              <span className="font-semibold tracking-[0.2em] text-[#F5E100]">
                EVO CONSOLE OS
              </span>
              <span aria-hidden="true" className="text-white/25">·</span>
              <span className="tracking-[0.12em] text-[#9CA3AF]">{dict.motto}</span>
            </div>

            <h1
              className="font-display mt-4 text-6xl leading-[0.9] font-extrabold tracking-tight text-[#F4F4F6] sm:text-8xl"
              style={{ textWrap: 'balance' }}
            >
              {featured.title}
            </h1>

            <div className="mt-4 flex flex-wrap items-center gap-2.5 text-sm text-[#D1D5DB]">
              <span className="font-semibold text-[#0EA5FF]">
                {featuredPlatform?.shortName}
              </span>
              <span aria-hidden="true" className="text-white/25">·</span>
              <span className="tabular-nums">{featured.year}</span>
              <span aria-hidden="true" className="text-white/25">·</span>
              <span>{featured.genre}</span>
              <span aria-hidden="true" className="text-white/25">·</span>
              <span className="font-mono-tabular">
                {featuredHours} h {dict.home.hoursPlayed}
              </span>
              {showDemoMarkers && (
                <>
                  <span aria-hidden="true" className="text-white/25">·</span>
                  <span className="text-[#8C93A3]">Demo</span>
                </>
              )}
            </div>

            <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#C9CED8]/90 sm:text-[15px]">
              {language === 'es' ? featured.summaryEs : featured.summaryEn}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={() => onOpenGame(featured)}
                className="flex h-12 items-center gap-2.5 bg-[#F5E100] px-8 text-sm font-bold tracking-wide text-[#070709] transition-all hover:brightness-105 active:scale-[0.98] whitespace-nowrap shrink-0"
              >
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                <span>{dict.home.resume}</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('library')}
                className="flex h-12 items-center gap-2 bg-white/[0.08] px-6 text-sm font-semibold text-[#F4F4F6] backdrop-blur-md transition-colors hover:bg-white/[0.14] hover:text-[#F5E100] whitespace-nowrap shrink-0"
              >
                <span>{dict.home.exploreLibrary}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* Seamless hairline system status shelf anchored to hero bottom */}
        <div className="relative w-full border-y border-white/[0.08] bg-[#070709]/65 backdrop-blur-md">
          <div className="mx-auto grid max-w-[1640px] grid-cols-2 divide-x divide-white/[0.07] px-5 sm:px-8 md:grid-cols-4 lg:px-14">
            <button
              type="button"
              onClick={() => onNavigate('performance')}
              className="py-4 pr-4 text-left transition-colors hover:bg-white/[0.03]"
            >
              <p className="text-[11px] font-medium text-[#8C93A3]">{dict.home.profileLabel}</p>
              <p className="font-display mt-0.5 text-2xl font-bold tracking-wide text-[#F5E100]">
                {profileLabels[activeProfile]}
              </p>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className="px-4 py-4 text-left transition-colors hover:bg-white/[0.03]"
            >
              <p className="text-[11px] font-medium text-[#8C93A3]">{dict.home.controllerLabel}</p>
              <p className="font-display mt-0.5 truncate text-2xl font-bold tracking-wide text-[#F4F4F6]">
                {gamepads.length > 0
                  ? `${gamepads[0].detectedType.toUpperCase()} (${gamepads.length})`
                  : dict.controls.keyboard}
              </p>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('emulators')}
              className="px-4 py-4 text-left transition-colors hover:bg-white/[0.03]"
            >
              <p className="text-[11px] font-medium text-[#8C93A3]">{dict.home.emulatorsLabel}</p>
              <p className="font-display mt-0.5 text-2xl font-bold tracking-wide text-[#0EA5FF]">
                {installedEmulatorCount} {language === 'es' ? 'instalados' : 'installed'}
              </p>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className="py-4 pl-4 text-left transition-colors hover:bg-white/[0.03]"
            >
              <p className="text-[11px] font-medium text-[#8C93A3]">{dict.home.environmentLabel}</p>
              <p className="mt-1.5 text-sm font-semibold">
                <span className="font-mono-tabular text-[#F5E100]">
                  {connection.mode.toUpperCase()}
                </span>
                <span aria-hidden="true" className="mx-2 text-white/25">·</span>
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
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1640px] space-y-14 px-5 sm:px-8 lg:px-14">
        {/* RECENT GAMES — INTERACTIVE SPOTLIGHT RAIL */}
        <section className="space-y-5">
          <div className="flex items-end justify-between pb-1">
            <div>
              <h2 className="font-display text-3xl font-bold tracking-wide text-[#F4F4F6] sm:text-4xl">
                {dict.home.recentGames}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('library')}
              className="flex items-center gap-1.5 text-xs font-semibold text-[#9CA3AF] transition-colors hover:text-[#F5E100] whitespace-nowrap shrink-0"
            >
              <span>{dict.home.viewAll}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {recentGames.slice(0, 6).map((game) => {
              const platform = CONSOLES_BY_ID[game.platformId];
              const isFav = favoriteIds.includes(game.id);
              const isSpotlight = game.id === featured.id;
              return (
                <div key={game.id} className="group flex flex-col">
                  <div className="relative">
                    <button
                      type="button"
                      onMouseEnter={() => setSpotlightId(game.id)}
                      onFocus={() => setSpotlightId(game.id)}
                      onClick={() => onOpenGame(game)}
                      className={`evo-tile block w-full overflow-hidden text-left shadow-[0_12px_30px_rgba(0,0,0,0.45)] ${
                        isSpotlight
                          ? 'ring-2 ring-[#F5E100]'
                          : 'ring-1 ring-white/[0.08] hover:ring-[#F5E100]/75'
                      }`}
                    >
                      <GameCover game={game} className="aspect-[3/4] w-full" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(game.id)}
                      aria-label={isFav ? dict.modal.favoriteRemove : dict.modal.favoriteAdd}
                      className={`absolute top-2.5 right-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-[#070709]/75 backdrop-blur-sm transition-all ${
                        isFav
                          ? 'text-[#F5E100] ring-1 ring-[#F5E100]/60'
                          : 'text-[#C9CED8] opacity-0 group-hover:opacity-100 focus-visible:opacity-100 hover:text-[#F4F4F6]'
                      }`}
                    >
                      <Heart className={`h-3.5 w-3.5 ${isFav ? 'fill-current' : ''}`} aria-hidden="true" />
                    </button>
                  </div>
                  <div className="mt-3 flex items-baseline justify-between gap-2">
                    <h3
                      className={`truncate text-sm font-semibold transition-colors ${
                        isSpotlight ? 'text-[#F5E100]' : 'text-[#F4F4F6]'
                      }`}
                    >
                      {game.title}
                    </h3>
                    <span className="font-mono-tabular shrink-0 text-[11px] text-[#8C93A3]">
                      {platform?.shortName}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-[#6E7687]">
                    {game.genre} · {game.year}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* QUICK CONSOLES — EMBLEM SHELF */}
        <section className="space-y-5">
          <div className="flex items-end justify-between border-b border-white/[0.07] pb-3">
            <h2 className="font-display text-3xl font-bold tracking-wide text-[#F4F4F6]">
              {dict.home.quickConsoles}
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('consoles')}
              className="flex items-center gap-1.5 text-xs font-semibold text-[#9CA3AF] transition-colors hover:text-[#F5E100] whitespace-nowrap shrink-0"
            >
              <span>{CONSOLES.length} {dict.nav.consoles.toLowerCase()}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="no-scrollbar flex gap-3 overflow-x-auto pb-2">
            {quickConsoles.map((consoleItem) => {
              const count = games.filter((g) => g.platformId === consoleItem.id).length;
              return (
                <button
                  key={consoleItem.id}
                  type="button"
                  onClick={() => onSelectConsole(consoleItem.id)}
                  className="evo-tile group flex min-w-[146px] flex-1 flex-col justify-between bg-[#0C0E13] px-5 py-5 text-left ring-1 ring-inset ring-white/[0.06] hover:bg-[#141720] hover:ring-white/[0.18]"
                  style={{
                    backgroundImage: `radial-gradient(circle at 100% 0%, ${consoleItem.accentColor}14 0%, transparent 62%)`,
                  }}
                >
                  <span
                    className="font-display text-3xl font-extrabold tracking-wider transition-transform duration-200 group-hover:translate-x-0.5"
                    style={{ color: consoleItem.accentColor }}
                  >
                    {consoleItem.monogram}
                  </span>
                  <div className="mt-6">
                    <p className="truncate text-xs font-semibold text-[#F4F4F6]">
                      {consoleItem.shortName}
                    </p>
                    <p className="font-mono-tabular mt-0.5 text-[11px] text-[#6E7687]">
                      {count} demo
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* FAVORITES — EDITORIAL HORIZONTAL LIST */}
        <section className="space-y-5">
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
              <p className="text-sm font-medium text-[#F4F4F6]">{dict.home.noFavorites}</p>
              <p className="mt-1 text-xs text-[#8C93A3]">{dict.home.addFavoritesHint}</p>
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {favoriteGames.slice(0, 6).map((game) => {
                const platform = CONSOLES_BY_ID[game.platformId];
                const hours = ((playTimes[game.id] ?? game.playTimeMinutes) / 60).toFixed(1);
                return (
                  <button
                    key={game.id}
                    type="button"
                    onClick={() => onOpenGame(game)}
                    className="evo-tile flex items-center gap-4 bg-[#0C0E13] p-3 text-left ring-1 ring-inset ring-white/[0.06] hover:bg-[#141720] hover:ring-white/[0.16]"
                  >
                    <GameCover game={game} className="h-20 w-15 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-display text-2xl font-bold tracking-wide text-[#F4F4F6]">
                        {game.title}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-[#8C93A3]">
                        {platform?.shortName} · {game.genre} · {game.year}
                      </p>
                      <p className="font-mono-tabular mt-2 text-[11px] font-medium text-[#0EA5FF]">
                        {hours} h {dict.home.hoursPlayed}
                      </p>
                    </div>
                    <ArrowRight className="mr-1 h-4 w-4 shrink-0 text-[#6E7687]" aria-hidden="true" />
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
