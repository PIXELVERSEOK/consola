import { useMemo, useState } from 'react';
import { FolderOpen, Heart, MonitorPlay, PlugZap, RefreshCw, Search, X } from 'lucide-react';
import { GameItem, GameSourceId, Language } from '../types/evo';
import { GameSourceDescriptor, PlatformConnectionState } from '../types/platform';
import { Dictionary } from '../data/i18n';
import { GameCover } from '../components/GameCover';
import {
  ConsoleButton,
  ConsoleEmptyState,
  ConsolePageHeader,
  EVO_INPUT_CLASS,
  EVO_SELECT_CLASS,
} from '../components/ConsolePrimitives';

interface PcGamesViewProps {
  games: GameItem[];
  gameSources: GameSourceDescriptor[];
  favoriteIds: string[];
  libraryError: string | null;
  libraryLoading?: boolean;
  language: Language;
  dict: Dictionary;
  libraryRootPath: string;
  connection: PlatformConnectionState;
  onOpenGame: (game: GameItem) => void;
  onToggleFavorite: (gameId: string) => void;
  onConfigurePaths: () => void;
  onCheckConnection: () => void;
  onRescanLibrary?: () => void;
}

type PcSourceId = Extract<GameSourceId, 'steam' | 'heroic' | 'lutris' | 'linux-native'>;

interface PcSourceSpec {
  id: PcSourceId;
  nameEs: string;
  nameEn: string;
  layer: string;
  accent: string;
  glow: string;
  deepBg: string;
  categoriesEs: string[];
  categoriesEn: string[];
  descEs: string;
  descEn: string;
}

const PC_SOURCES: PcSourceSpec[] = [
  {
    id: 'steam',
    nameEs: 'Steam',
    nameEn: 'Steam',
    layer: 'Proton / Native Linux',
    accent: '#2DD4BF',
    glow: 'rgba(45, 212, 191, 0.2)',
    deepBg: '#101B1B',
    categoriesEs: ['Acción', 'RPG', 'Indie', 'Estrategia'],
    categoriesEn: ['Action', 'RPG', 'Indie', 'Strategy'],
    descEs: 'Escaneo futuro de bibliotecas VDF locales y accesos directos de SteamOS/Flatpak.',
    descEn: 'Future scan of local VDF libraries and SteamOS/Flatpak shortcuts.',
  },
  {
    id: 'heroic',
    nameEs: 'Heroic',
    nameEn: 'Heroic',
    layer: 'Wine / GE-Proton',
    accent: '#FF4D2E',
    glow: 'rgba(255, 77, 46, 0.2)',
    deepBg: '#1E1212',
    categoriesEs: ['Epic', 'GOG', 'Amazon'],
    categoriesEn: ['Epic', 'GOG', 'Amazon'],
    descEs: 'Preparado para indexar catálogos de Epic, GOG y Amazon al conectar el daemon Linux.',
    descEn: 'Prepared to index Epic, GOG, and Amazon catalogs once the Linux daemon connects.',
  },
  {
    id: 'lutris',
    nameEs: 'Lutris',
    nameEn: 'Lutris',
    layer: 'Runners Linux',
    accent: '#38BDF8',
    glow: 'rgba(56, 189, 248, 0.19)',
    deepBg: '#101820',
    categoriesEs: ['Clásicos PC', 'Wine', 'Scripts'],
    categoriesEn: ['PC Classics', 'Wine', 'Scripts'],
    descEs: 'Compatibilidad prevista para instaladores y runners administrados desde Lutris.',
    descEn: 'Planned compatibility for installers and runners managed in Lutris.',
  },
  {
    id: 'linux-native',
    nameEs: 'Nativos',
    nameEn: 'Native',
    layer: 'Linux / AppImage / Flatpak',
    accent: '#FBBF24',
    glow: 'rgba(251, 191, 36, 0.18)',
    deepBg: '#1C1610',
    categoriesEs: ['Native ELF', 'AppImage', 'Flatpak'],
    categoriesEn: ['Native ELF', 'AppImage', 'Flatpak'],
    descEs: 'Detección futura de ejecutables en la carpeta raíz definida en Configuración.',
    descEn: 'Future executable detection in the root folder defined in Settings.',
  },
];

const PC_SOURCE_SET = new Set<string>(PC_SOURCES.map((s) => s.id));

export function PcGamesView({
  games,
  gameSources,
  favoriteIds,
  libraryError,
  libraryLoading = false,
  language,
  dict,
  libraryRootPath,
  connection,
  onOpenGame,
  onToggleFavorite,
  onConfigurePaths,
  onCheckConnection,
  onRescanLibrary,
}: PcGamesViewProps) {
  const [selectedSource, setSelectedSource] = useState<'all' | PcSourceId>('all');
  const [installFilter, setInstallFilter] = useState<'all' | 'installed' | 'uninstalled'>('all');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const isLinuxConnected =
    connection.mode === 'linux' && connection.status === 'CONNECTED';

  const sourceDescriptorById = useMemo(
    () => Object.fromEntries(gameSources.map((s) => [s.id, s])),
    [gameSources]
  );

  const pcGames = useMemo(
    () => games.filter((g) => PC_SOURCE_SET.has(g.sourceId)),
    [games]
  );

  const filteredPcGames = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return pcGames.filter((game) => {
      if (selectedSource !== 'all' && game.sourceId !== selectedSource) return false;
      if (installFilter === 'installed' && game.installState !== 'installed') return false;
      if (installFilter === 'uninstalled' && game.installState === 'installed') return false;
      if (onlyFavorites && !favoriteIds.includes(game.id)) return false;
      if (q) {
        const hay = `${game.title} ${game.genre} ${game.developer} ${game.sourceId}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [pcGames, selectedSource, installFilter, onlyFavorites, favoriteIds, searchQuery]);

  const activeSourceSpec =
    selectedSource === 'all'
      ? null
      : PC_SOURCES.find((s) => s.id === selectedSource) ?? null;

  const hasActiveFilter =
    selectedSource !== 'all' ||
    installFilter !== 'all' ||
    onlyFavorites ||
    searchQuery.trim().length > 0;

  const sourceStatusLabel = (srcId: PcSourceId) => {
    const desc = sourceDescriptorById[srcId];
    if (!desc) return language === 'es' ? 'NO DETECTADO' : 'NOT DETECTED';
    if (desc.status === 'available') {
      return `${desc.gameCount} ${language === 'es' ? 'TÍTULOS' : 'TITLES'}`;
    }
    if (desc.status === 'error') {
      return 'ERROR';
    }
    if (desc.status === 'unavailable') {
      return language === 'es' ? 'DESCONECTADO' : 'DISCONNECTED';
    }
    return language === 'es' ? 'NO DETECTADO' : 'NOT DETECTED';
  };

  return (
    <div className="evo-view-enter">
      <div className="mx-auto max-w-[1960px] space-y-8 px-4 pt-6 pb-12 sm:px-6 lg:px-10 2xl:px-14">
        <ConsolePageHeader
          kicker={language === 'es' ? 'PLATAFORMAS DE ESCRITORIO' : 'DESKTOP LAUNCHERS'}
          title={dict.pcGames.title}
          subtitle={dict.pcGames.subtitle}
          actions={
            <div className="flex flex-wrap items-center gap-3">
              {isLinuxConnected && onRescanLibrary && (
                <ConsoleButton
                  variant="secondary"
                  size="sm"
                  onClick={onRescanLibrary}
                  disabled={libraryLoading}
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 text-[#2DD4BF] ${libraryLoading ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  <span>{language === 'es' ? 'Actualizar' : 'Rescan'}</span>
                </ConsoleButton>
              )}
              <span
                className={`font-mono-tabular rounded-full px-4 py-1.5 text-[11px] font-bold tracking-[0.08em] ${
                  isLinuxConnected
                    ? 'bg-[#2DD4BF]/16 text-[#2DD4BF]'
                    : 'bg-[#FBBF24]/16 text-[#FBBF24]'
                }`}
              >
                {isLinuxConnected
                  ? `${language === 'es' ? 'DAEMON CONECTADO' : 'DAEMON CONNECTED'} · ${pcGames.length} ${language === 'es' ? 'TÍTULOS' : 'TITLES'}`
                  : language === 'es'
                  ? `NO DETECTADO · ${connection.mode.toUpperCase()}`
                  : `NOT DETECTED · ${connection.mode.toUpperCase()}`}
              </span>
            </div>
          }
        />

        {/* Monumental 4-Tile Hardware Launcher Deck */}
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {PC_SOURCES.map((source) => {
            const active = selectedSource === source.id;
            const desc = sourceDescriptorById[source.id];
            const isAvailable = desc?.status === 'available';
            return (
              <button
                key={source.id}
                type="button"
                onClick={() =>
                  setSelectedSource((prev) => (prev === source.id ? 'all' : source.id))
                }
                className={`evo-tile group relative flex min-h-[168px] flex-col justify-between overflow-hidden rounded-3xl border p-6 text-left transition-colors ${
                  active
                    ? 'border-[#FF4D2E] ring-2 ring-[#FF4D2E]/40'
                    : 'border-white/[0.08] hover:border-white/[0.22]'
                }`}
                style={{
                  backgroundImage: `radial-gradient(circle at 95% 0%, ${source.glow} 0%, transparent 62%), linear-gradient(160deg, ${source.deepBg} 0%, #0E0F14 100%)`,
                }}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2
                      className={`font-display text-4xl leading-none font-extrabold tracking-wide ${
                        active ? 'text-[#FF4D2E]' : 'text-[#F5F2EB]'
                      }`}
                    >
                      {language === 'es' ? source.nameEs : source.nameEn}
                    </h2>
                    <p
                      className="font-mono-tabular mt-1.5 text-[11px] font-semibold"
                      style={{ color: source.accent }}
                    >
                      {source.layer}
                    </p>
                  </div>
                  <span
                    className={`font-mono-tabular shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold ${
                      isAvailable
                        ? 'bg-[#2DD4BF]/18 text-[#2DD4BF]'
                        : 'bg-white/[0.07] text-[#B8BAC4]'
                    }`}
                  >
                    {sourceStatusLabel(source.id)}
                  </span>
                </div>
                <p className="mt-4 text-xs leading-relaxed text-[#B8BAC4]">
                  {desc?.reason || (language === 'es' ? source.descEs : source.descEn)}
                </p>
              </button>
            );
          })}
        </section>

        {/* Floating Pill Toolbar */}
        <div className="evo-panel flex flex-wrap items-center justify-between gap-3 rounded-3xl p-4">
          <div className="flex flex-1 flex-wrap items-center gap-2.5">
            <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
              <Search
                className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[#9B9CA6]"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  language === 'es' ? 'Buscar en biblioteca PC…' : 'Search PC library…'
                }
                className={`${EVO_INPUT_CLASS} w-full pr-10 pl-11`}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label={language === 'es' ? 'Limpiar búsqueda' : 'Clear search'}
                  className="absolute top-1/2 right-3.5 -translate-y-1/2 text-[#9B9CA6] hover:text-[#F5F2EB]"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            <select
              value={installFilter}
              onChange={(e) =>
                setInstallFilter(e.target.value as 'all' | 'installed' | 'uninstalled')
              }
              aria-label={language === 'es' ? 'Estado de instalación' : 'Installation status'}
              className={`${EVO_SELECT_CLASS} text-xs font-semibold`}
            >
              <option value="all">{language === 'es' ? 'Todos los estados' : 'All states'}</option>
              <option value="installed">{language === 'es' ? 'Instalados' : 'Installed'}</option>
              <option value="uninstalled">
                {language === 'es' ? 'No instalados' : 'Not installed'}
              </option>
            </select>

            <button
              type="button"
              onClick={() => setOnlyFavorites((prev) => !prev)}
              aria-pressed={onlyFavorites}
              className={`inline-flex h-11 shrink-0 items-center gap-2 rounded-full px-5 text-xs font-bold whitespace-nowrap transition-colors ${
                onlyFavorites
                  ? 'bg-[#FF4D2E] text-[#F5F2EB] shadow-[0_8px_22px_rgba(255,77,46,0.3)]'
                  : 'bg-white/[0.06] text-[#F5F2EB] hover:bg-white/[0.12]'
              }`}
            >
              <Heart
                className={`h-3.5 w-3.5 ${onlyFavorites ? 'fill-current' : ''}`}
                aria-hidden="true"
              />
              <span>{dict.library.tabFavorites}</span>
            </button>
          </div>

          {hasActiveFilter && (
            <ConsoleButton
              variant="secondary"
              size="sm"
              onClick={() => {
                setSelectedSource('all');
                setInstallFilter('all');
                setOnlyFavorites(false);
                setSearchQuery('');
              }}
            >
              {dict.library.resetFilters}
            </ConsoleButton>
          )}
        </div>

        {/* Real PC Library Grid OR Honest Empty State + Detection Sidebar */}
        <section className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
          {filteredPcGames.length > 0 ? (
            <div className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
              {filteredPcGames.map((game) => {
                const isFav = favoriteIds.includes(game.id);
                return (
                  <div key={game.id} className="group flex flex-col">
                    <div className="relative">
                      <button
                        type="button"
                        data-game-id={game.id}
                        onClick={() => onOpenGame(game)}
                        className="evo-tile block w-full overflow-hidden rounded-2xl text-left shadow-[0_18px_40px_rgba(0,0,0,0.48)] ring-1 ring-white/[0.09] hover:ring-[#FF4D2E]"
                      >
                        <GameCover
                          game={game}
                          language={language}
                          showClassification
                          className="aspect-[3/4] w-full"
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleFavorite(game.id)}
                        aria-label={isFav ? dict.modal.favoriteRemove : dict.modal.favoriteAdd}
                        className={`absolute top-2.5 right-2.5 flex h-9 w-9 items-center justify-center rounded-full backdrop-blur-md transition-all ${
                          isFav
                            ? 'bg-[#FF4D2E] text-[#F5F2EB] shadow-md'
                            : 'bg-[#09090B]/70 text-[#F5F2EB] opacity-0 group-hover:opacity-100 focus-visible:opacity-100 hover:bg-[#09090B]'
                        }`}
                      >
                        <Heart
                          className={`h-3.5 w-3.5 ${isFav ? 'fill-current' : ''}`}
                          aria-hidden="true"
                        />
                      </button>
                    </div>
                    <div className="mt-3 flex items-baseline justify-between gap-2 px-0.5">
                      <h3 className="truncate text-sm font-bold text-[#F5F2EB] transition-colors group-hover:text-[#FF4D2E]">
                        {game.title}
                      </h3>
                      <span className="font-mono-tabular shrink-0 text-[11px] font-semibold text-[#2DD4BF]">
                        {game.sourceId}
                      </span>
                    </div>
                    <p className="mt-0.5 px-0.5 text-xs text-[#9B9CA6]">
                      {game.installState === 'installed'
                        ? language === 'es'
                          ? 'Instalado'
                          : 'Installed'
                        : language === 'es'
                        ? 'No instalado'
                        : 'Not installed'}
                    </p>
                  </div>
                );
              })}
            </div>
          ) : (
            <ConsoleEmptyState
              icon={<MonitorPlay className="h-6 w-6" aria-hidden="true" />}
              title={
                activeSourceSpec
                  ? `${language === 'es' ? activeSourceSpec.nameEs : activeSourceSpec.nameEn} · ${dict.pcGames.emptyTitle}`
                  : dict.pcGames.emptyTitle
              }
              description={`${libraryError || dict.pcGames.honestyBanner} (${libraryRootPath})`}
              accent="blue"
              action={
                <>
                  <ConsoleButton variant="primary" size="lg" onClick={onConfigurePaths}>
                    <FolderOpen className="h-4 w-4" aria-hidden="true" />
                    <span>{dict.pcGames.configurePaths}</span>
                  </ConsoleButton>
                  <ConsoleButton variant="secondary" size="lg" onClick={onCheckConnection}>
                    <PlugZap className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
                    <span>{dict.pcGames.checkConnection}</span>
                  </ConsoleButton>
                </>
              }
            />
          )}

          {/* Right Detection Status Panel */}
          <aside className="evo-panel-strong self-start rounded-[28px] p-6 xl:sticky xl:top-24">
            <h3 className="font-display text-3xl font-extrabold tracking-wide text-[#F5F2EB]">
              {language === 'es' ? 'Estado de detección' : 'Detection status'}
            </h3>
            <dl className="mt-5 space-y-2.5 text-xs">
              {PC_SOURCES.map((src) => {
                const desc = sourceDescriptorById[src.id];
                const available = desc?.status === 'available';
                return (
                  <div
                    key={src.id}
                    className="flex items-center justify-between rounded-2xl bg-white/[0.04] px-4 py-3"
                  >
                    <dt className="flex items-center gap-2.5 font-semibold text-[#F5F2EB]">
                      <span
                        aria-hidden="true"
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: src.accent }}
                      />
                      <span>{language === 'es' ? src.nameEs : src.nameEn}</span>
                    </dt>
                    <dd
                      className={`font-mono-tabular rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        available
                          ? 'bg-[#2DD4BF]/18 text-[#2DD4BF]'
                          : 'bg-white/[0.06] text-[#9B9CA6]'
                      }`}
                    >
                      {available
                        ? `${desc.installedCount}/${desc.gameCount}`
                        : language === 'es'
                        ? 'No detectado'
                        : 'Not detected'}
                    </dd>
                  </div>
                );
              })}
            </dl>
            <div className="mt-6 border-t border-white/[0.08] pt-5">
              <p className="font-mono-tabular text-[10px] font-bold tracking-[0.14em] text-[#9B9CA6] uppercase">
                {language === 'es' ? 'Categorías previstas' : 'Planned categories'}
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {(activeSourceSpec
                  ? language === 'es'
                    ? activeSourceSpec.categoriesEs
                    : activeSourceSpec.categoriesEn
                  : language === 'es'
                  ? ['Acción', 'RPG', 'Indie', 'Estrategia', 'Epic', 'GOG', 'Native ELF']
                  : ['Action', 'RPG', 'Indie', 'Strategy', 'Epic', 'GOG', 'Native ELF']
                ).map((cat) => (
                  <span
                    key={cat}
                    className="rounded-full bg-white/[0.06] px-3 py-1 text-[11px] font-medium text-[#D6D3CB]"
                  >
                    {cat}
                  </span>
                ))}
              </div>
            </div>
          </aside>
        </section>
      </div>
    </div>
  );
}
