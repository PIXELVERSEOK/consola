import { useMemo, useState } from 'react';
import { Heart, LayoutGrid, RefreshCw, Rows3, Search, X } from 'lucide-react';
import { GameItem, GameVerificationStatus, Language } from '../types/evo';
import { CONSOLES, CONSOLES_BY_ID } from '../data/consoles';
import { Dictionary } from '../data/i18n';
import { getGameVerificationStatus } from '../services/mediaResolver';
import { GameCover } from '../components/GameCover';

interface LibraryViewProps {
  games: GameItem[];
  favoriteIds: string[];
  recentIds: string[];
  playTimes: Record<string, number>;
  initialPlatformFilter: string;
  hideUninstalledDemo: boolean;
  showDemoMarkers: boolean;
  isLinuxConnected?: boolean;
  libraryLoading?: boolean;
  language: Language;
  dict: Dictionary;
  onPlatformFilterChange: (platformId: string) => void;
  onOpenGame: (game: GameItem) => void;
  onToggleFavorite: (gameId: string) => void;
  onRescanLibrary?: () => void;
}

type LibraryTab = 'all' | 'favorites' | 'recent';
type SortMode = 'recent' | 'alpha' | 'year' | 'time';
type DensityMode = 'poster' | 'list';
type VerificationFilter = 'all' | GameVerificationStatus;

export function LibraryView({
  games,
  favoriteIds,
  recentIds,
  playTimes,
  initialPlatformFilter,
  hideUninstalledDemo,
  showDemoMarkers,
  isLinuxConnected = false,
  libraryLoading = false,
  language,
  dict,
  onPlatformFilterChange,
  onOpenGame,
  onToggleFavorite,
  onRescanLibrary,
}: LibraryViewProps) {
  const [tab, setTab] = useState<LibraryTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('recent');
  const [density, setDensity] = useState<DensityMode>('poster');
  const [verificationFilter, setVerificationFilter] = useState<VerificationFilter>('all');

  const classificationCounts = useMemo(() => {
    const counts: Record<GameVerificationStatus, number> = {
      REAL: 0,
      DEMO: 0,
      UNVERIFIED: 0,
    };
    for (const game of games) {
      counts[getGameVerificationStatus(game)] += 1;
    }
    return counts;
  }, [games]);

  const availablePlatforms = useMemo(() => {
    const ids = new Set(games.map((g) => g.platformId));
    return CONSOLES.filter((c) => ids.has(c.id));
  }, [games]);

  const filteredGames = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = games.filter((game) => {
      if (hideUninstalledDemo && !game.installedDemo) return false;
      if (tab === 'favorites' && !favoriteIds.includes(game.id)) return false;
      if (tab === 'recent' && !recentIds.includes(game.id)) return false;
      if (initialPlatformFilter !== 'all' && game.platformId !== initialPlatformFilter) return false;
      if (verificationFilter !== 'all' && getGameVerificationStatus(game) !== verificationFilter) {
        return false;
      }
      if (q) {
        const platform = CONSOLES_BY_ID[game.platformId];
        const haystack = `${game.title} ${game.genre} ${platform?.name || ''} ${platform?.familyLabel || ''} ${game.platformId}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...list];
    if (sortMode === 'alpha') {
      sorted.sort((a, b) => a.title.localeCompare(b.title));
    } else if (sortMode === 'year') {
      sorted.sort((a, b) => b.year - a.year);
    } else if (sortMode === 'time') {
      sorted.sort(
        (a, b) => (playTimes[b.id] ?? b.playTimeMinutes) - (playTimes[a.id] ?? a.playTimeMinutes)
      );
    } else {
      sorted.sort((a, b) => {
        const idxA = recentIds.indexOf(a.id);
        const idxB = recentIds.indexOf(b.id);
        if (idxA === -1 && idxB === -1) return a.title.localeCompare(b.title);
        if (idxA === -1) return 1;
        if (idxB === -1) return -1;
        return idxA - idxB;
      });
    }
    return sorted;
  }, [games, favoriteIds, recentIds, playTimes, tab, initialPlatformFilter, verificationFilter, searchQuery, sortMode, hideUninstalledDemo]);

  const resetFilters = () => {
    setTab('all');
    setSearchQuery('');
    setSortMode('recent');
    setVerificationFilter('all');
    onPlatformFilterChange('all');
  };

  return (
    <div className="evo-view-enter evo-ambient-top">
      <div className="mx-auto max-w-[2040px] space-y-8 px-4 py-8 sm:px-6 lg:px-10 2xl:px-14">
        {/* Clean open header with honest classification summary */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="font-display text-5xl font-extrabold tracking-tight text-[#F4F4F6] sm:text-6xl">
              {dict.library.title}
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-[#9CA3AF]">
              {dict.library.subtitle}
              {showDemoMarkers ? ` · ${dict.library.demoBanner}` : ''}
            </p>
            <p className="font-mono-tabular mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#9CA3AF]">
              <span>
                {dict.verification.REAL}:{' '}
                <strong className="text-[#0EA5FF]">{classificationCounts.REAL}</strong>
              </span>
              <span aria-hidden="true" className="text-white/20">·</span>
              <span>
                {dict.verification.DEMO}:{' '}
                <strong className="text-[#F5E100]">{classificationCounts.DEMO}</strong>
              </span>
              <span aria-hidden="true" className="text-white/20">·</span>
              <span>
                {dict.verification.UNVERIFIED}:{' '}
                <strong className="text-[#E5E7EB]">{classificationCounts.UNVERIFIED}</strong>
              </span>
            </p>
          </div>
          <div className="flex items-center gap-4">
            {isLinuxConnected && onRescanLibrary && (
              <button
                type="button"
                onClick={onRescanLibrary}
                disabled={libraryLoading}
                className="flex h-9 items-center gap-2 bg-white/[0.06] px-3.5 text-xs font-semibold text-[#F4F4F6] ring-1 ring-inset ring-white/[0.1] transition-colors hover:bg-white/[0.12] disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 text-[#0EA5FF] ${libraryLoading ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>{language === 'es' ? 'Actualizar' : 'Rescan'}</span>
              </button>
            )}
            <span className="font-display text-3xl font-bold text-[#F5E100] tabular-nums">
              {filteredGames.length}
              <span className="text-xl text-[#8C93A3]"> / {games.length}</span>
            </span>
          </div>
        </div>

        {/* Sleek console filter bar */}
        <div className="space-y-4 border-y border-white/[0.07] py-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-6">
              {([
                ['all', dict.library.tabAll],
                ['favorites', dict.library.tabFavorites],
                ['recent', dict.library.tabRecent],
              ] as [LibraryTab, string][]).map(([id, label]) => {
                const active = tab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setTab(id)}
                    className={`relative pb-1.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      active ? 'text-[#F5E100]' : 'text-[#8C93A3] hover:text-[#F4F4F6]'
                    }`}
                  >
                    {label}
                    {active && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-0 bottom-0 h-[2px] bg-[#F5E100]"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-1 flex-wrap items-center gap-3 lg:justify-end">
              <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#8C93A3]"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={dict.library.searchPlaceholder}
                  className="h-10 w-full bg-[#0C0E13] pr-8 pl-9 text-sm text-[#F4F4F6] placeholder-[#8C93A3] ring-1 ring-inset ring-white/[0.08] focus:ring-[#F5E100] focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 text-[#8C93A3] hover:text-[#F4F4F6]"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              <select
                value={verificationFilter}
                onChange={(e) => setVerificationFilter(e.target.value as VerificationFilter)}
                aria-label={dict.verification.filterAll}
                className="h-10 bg-[#0C0E13] px-3.5 text-xs font-medium text-[#F4F4F6] ring-1 ring-inset ring-white/[0.08] focus:ring-[#F5E100] focus:outline-none"
              >
                <option value="all">{dict.verification.filterAll}</option>
                <option value="REAL">{dict.verification.REAL}</option>
                <option value="DEMO">{dict.verification.DEMO}</option>
                <option value="UNVERIFIED">{dict.verification.UNVERIFIED}</option>
              </select>

              <select
                value={sortMode}
                onChange={(e) => setSortMode(e.target.value as SortMode)}
                aria-label="Sort"
                className="h-10 bg-[#0C0E13] px-3.5 text-xs font-medium text-[#F4F4F6] ring-1 ring-inset ring-white/[0.08] focus:ring-[#F5E100] focus:outline-none"
              >
                <option value="recent">{dict.library.sortRecent}</option>
                <option value="alpha">{dict.library.sortAlpha}</option>
                <option value="year">{dict.library.sortYear}</option>
                <option value="time">{dict.library.sortTime}</option>
              </select>

              <div className="flex items-center bg-[#0C0E13] p-0.5 ring-1 ring-inset ring-white/[0.08]">
                <button
                  type="button"
                  onClick={() => setDensity('poster')}
                  aria-label="Poster grid view"
                  aria-pressed={density === 'poster'}
                  className={`flex h-9 w-9 items-center justify-center transition-colors ${
                    density === 'poster'
                      ? 'bg-white/[0.12] text-[#F5E100]'
                      : 'text-[#8C93A3] hover:text-[#F4F4F6]'
                  }`}
                >
                  <LayoutGrid className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setDensity('list')}
                  aria-label="List view"
                  aria-pressed={density === 'list'}
                  className={`flex h-9 w-9 items-center justify-center transition-colors ${
                    density === 'list'
                      ? 'bg-white/[0.12] text-[#F5E100]'
                      : 'text-[#8C93A3] hover:text-[#F4F4F6]'
                  }`}
                >
                  <Rows3 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

          {/* Horizontal platform quick-filter rail */}
          <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pt-1">
            <button
              type="button"
              onClick={() => onPlatformFilterChange('all')}
              className={`shrink-0 px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                initialPlatformFilter === 'all'
                  ? 'bg-[#F5E100] text-[#070709]'
                  : 'bg-white/[0.04] text-[#9CA3AF] hover:bg-white/[0.09] hover:text-[#F4F4F6]'
              }`}
            >
              {dict.library.allPlatforms}
            </button>
            {availablePlatforms.map((p) => {
              const active = initialPlatformFilter === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onPlatformFilterChange(p.id)}
                  className={`shrink-0 px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#0EA5FF] text-[#070709]'
                      : 'bg-white/[0.04] text-[#9CA3AF] hover:bg-white/[0.09] hover:text-[#F4F4F6]'
                  }`}
                >
                  {p.shortName}
                </button>
              );
            })}
          </div>
        </div>

        {/* CONTENT: POSTER WALL, LIST, OR EMPTY STATE */}
        {filteredGames.length === 0 ? (
          <div className="flex flex-col items-center justify-center bg-[#0C0E13] px-6 py-24 text-center">
            <p className="font-display text-4xl font-bold text-[#F4F4F6]">
              {dict.library.emptyTitle}
            </p>
            <p className="mt-2 max-w-md text-sm text-[#8C93A3]">{dict.library.emptyDesc}</p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-7 bg-[#F5E100] px-6 py-3 text-xs font-bold tracking-wide text-[#070709] transition-all hover:brightness-105"
            >
              {dict.library.resetFilters}
            </button>
          </div>
        ) : density === 'poster' ? (
          <div className="grid grid-cols-2 gap-x-5 gap-y-9 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
            {filteredGames.map((game) => {
              const platform = CONSOLES_BY_ID[game.platformId];
              const isFav = favoriteIds.includes(game.id);
              const mins = playTimes[game.id] ?? game.playTimeMinutes;
              return (
                <div key={game.id} className="group flex flex-col">
                  <div className="relative">
                    <button
                      type="button"
                      data-game-id={game.id}
                      onClick={() => onOpenGame(game)}
                      className="evo-tile block w-full overflow-hidden text-left shadow-[0_14px_34px_rgba(0,0,0,0.45)] ring-1 ring-white/[0.07] hover:ring-[#F5E100]"
                    >
                      <GameCover
                        game={game}
                        language={language}
                        showClassification={showDemoMarkers}
                        className="aspect-[3/4] w-full"
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(game.id)}
                      aria-label={isFav ? dict.modal.favoriteRemove : dict.modal.favoriteAdd}
                      className={`absolute top-2.5 right-2.5 flex h-9 w-9 items-center justify-center rounded-full bg-[#070709]/80 backdrop-blur-sm transition-all ${
                        isFav
                          ? 'text-[#F5E100] ring-1 ring-[#F5E100]/60'
                          : 'text-[#C9CED8] opacity-0 group-hover:opacity-100 focus-visible:opacity-100 hover:text-[#F4F4F6]'
                      }`}
                    >
                      <Heart className={`h-3.5 w-3.5 ${isFav ? 'fill-current' : ''}`} aria-hidden="true" />
                    </button>
                  </div>

                  <div className="mt-3 flex items-baseline justify-between gap-2">
                    <h3 className="truncate text-sm font-semibold text-[#F4F4F6] group-hover:text-[#F5E100] transition-colors">
                      {game.title}
                    </h3>
                    <span className="font-mono-tabular shrink-0 text-xs font-medium text-[#0EA5FF]">
                      {platform?.shortName}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-[#8C93A3]">
                    {game.genre} · <span className="tabular-nums">{game.year}</span>
                    {mins > 0 && (
                      <>
                        {' · '}
                        <span className="font-mono-tabular text-[#9CA3AF]">
                          {(mins / 60).toFixed(1)}h
                        </span>
                      </>
                    )}
                  </p>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="divide-y divide-white/[0.06] border-b border-white/[0.06]">
            {filteredGames.map((game) => {
              const platform = CONSOLES_BY_ID[game.platformId];
              const isFav = favoriteIds.includes(game.id);
              const mins = playTimes[game.id] ?? game.playTimeMinutes;
              return (
                <div
                  key={game.id}
                  className="group flex items-center gap-4 py-3.5 transition-colors hover:bg-white/[0.025]"
                >
                  <button
                    type="button"
                    data-game-id={game.id}
                    onClick={() => onOpenGame(game)}
                    className="flex min-w-0 flex-1 items-center gap-5 text-left"
                  >
                    <GameCover
                      game={game}
                      role="thumb"
                      language={language}
                      showFamilyEdge={false}
                      className="h-16 w-12 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline gap-2.5">
                        <h3 className="font-display truncate text-2xl font-bold tracking-wide text-[#F4F4F6] group-hover:text-[#F5E100] transition-colors">
                          {game.title}
                        </h3>
                        <span
                          className={`font-mono-tabular shrink-0 text-[10px] font-bold tracking-[0.08em] ${
                            getGameVerificationStatus(game) === 'REAL'
                              ? 'text-[#0EA5FF]'
                              : getGameVerificationStatus(game) === 'DEMO'
                              ? 'text-[#F5E100]'
                              : 'text-[#D1D5DB]'
                          }`}
                        >
                          {dict.verification[getGameVerificationStatus(game)]}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-[#8C93A3]">
                        {platform?.name} · {platform?.familyLabel} · {game.genre} ·{' '}
                        <span className="tabular-nums">{game.year}</span>
                      </p>
                    </div>
                    <span className="font-mono-tabular hidden text-xs text-[#0EA5FF] sm:inline">
                      {mins > 0 ? `${(mins / 60).toFixed(1)} h` : '—'}
                    </span>
                    <span className="font-mono-tabular hidden text-xs text-[#9CA3AF] md:inline">
                      {game.estimatedSizeGb} GB
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(game.id)}
                    aria-label={isFav ? dict.modal.favoriteRemove : dict.modal.favoriteAdd}
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors ${
                      isFav
                        ? 'text-[#F5E100] bg-[#F5E100]/14'
                        : 'text-[#8C93A3] hover:bg-white/[0.06] hover:text-[#F4F4F6]'
                    }`}
                  >
                    <Heart className={`h-4 w-4 ${isFav ? 'fill-current' : ''}`} aria-hidden="true" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
