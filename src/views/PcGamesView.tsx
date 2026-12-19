import { useState } from 'react';
import { FolderOpen, Heart, MonitorPlay, PlugZap, Search, X } from 'lucide-react';
import { Language } from '../types/evo';
import { PlatformConnectionState } from '../types/platform';
import { Dictionary } from '../data/i18n';

interface PcGamesViewProps {
  language: Language;
  dict: Dictionary;
  libraryRootPath: string;
  connection: PlatformConnectionState;
  onConfigurePaths: () => void;
  onCheckConnection: () => void;
}

interface PcSourceSpec {
  id: 'steam' | 'heroic' | 'lutris' | 'native';
  nameEs: string;
  nameEn: string;
  layer: string;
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
    categoriesEs: ['Acción', 'RPG', 'Indie', 'Estrategia'],
    categoriesEn: ['Action', 'RPG', 'Indie', 'Strategy'],
    descEs:
      'Escaneo futuro de bibliotecas VDF locales y accesos directos de SteamOS/Flatpak.',
    descEn:
      'Future scan of local VDF libraries and SteamOS/Flatpak shortcuts.',
  },
  {
    id: 'heroic',
    nameEs: 'Heroic',
    nameEn: 'Heroic',
    layer: 'Wine / GE-Proton',
    categoriesEs: ['Epic', 'GOG', 'Amazon'],
    categoriesEn: ['Epic', 'GOG', 'Amazon'],
    descEs:
      'Preparado para indexar catálogos de Epic, GOG y Amazon al conectar el daemon Linux.',
    descEn:
      'Prepared to index Epic, GOG, and Amazon catalogs once the Linux daemon connects.',
  },
  {
    id: 'lutris',
    nameEs: 'Lutris',
    nameEn: 'Lutris',
    layer: 'Runners Linux',
    categoriesEs: ['Clásicos PC', 'Wine', 'Scripts'],
    categoriesEn: ['PC Classics', 'Wine', 'Scripts'],
    descEs:
      'Compatibilidad prevista para instaladores y runners administrados desde Lutris.',
    descEn:
      'Planned compatibility for installers and runners managed in Lutris.',
  },
  {
    id: 'native',
    nameEs: 'Nativos',
    nameEn: 'Native',
    layer: 'Linux / AppImage / Flatpak',
    categoriesEs: ['Native ELF', 'AppImage', 'Flatpak'],
    categoriesEn: ['Native ELF', 'AppImage', 'Flatpak'],
    descEs:
      'Detección futura de ejecutables en la carpeta raíz definida en Configuración.',
    descEn:
      'Future executable detection in the root folder defined in Settings.',
  },
];

export function PcGamesView({
  language,
  dict,
  libraryRootPath,
  connection,
  onConfigurePaths,
  onCheckConnection,
}: PcGamesViewProps) {
  const [selectedSource, setSelectedSource] = useState<'all' | PcSourceSpec['id']>('all');
  const [installFilter, setInstallFilter] = useState<'all' | 'installed' | 'uninstalled'>('all');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const isLinuxConnected =
    connection.mode === 'linux' && connection.status === 'CONNECTED';

  const activeSourceSpec =
    selectedSource === 'all'
      ? null
      : PC_SOURCES.find((s) => s.id === selectedSource) ?? null;

  const hasActiveFilter =
    selectedSource !== 'all' ||
    installFilter !== 'all' ||
    onlyFavorites ||
    searchQuery.trim().length > 0;

  return (
    <div className="evo-view-enter evo-ambient-top">
      <div className="mx-auto max-w-[2040px] space-y-8 px-4 py-8 sm:px-6 lg:px-10 2xl:px-14">
        {/* Header */}
        <header className="flex flex-col justify-between gap-4 border-b border-white/[0.07] pb-6 md:flex-row md:items-end">
          <div>
            <h1 className="font-display text-5xl font-extrabold tracking-tight text-[#F4F4F6] sm:text-6xl">
              {dict.pcGames.title}
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-[#8C93A3]">
              {dict.pcGames.subtitle}
            </p>
          </div>
          <span
            className={`font-mono-tabular text-xs font-semibold ${
              isLinuxConnected ? 'text-[#0EA5FF]' : 'text-[#F5E100]'
            }`}
          >
            {isLinuxConnected
              ? language === 'es'
                ? 'DAEMON CONECTADO · 0 TÍTULOS'
                : 'DAEMON CONNECTED · 0 TITLES'
              : language === 'es'
              ? 'NO DETECTADO · MODO DEMO'
              : 'NOT DETECTED · DEMO MODE'}
          </span>
        </header>

        {/* Launcher Shelf (Distinct Horizontal Deck) */}
        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {PC_SOURCES.map((source) => {
            const active = selectedSource === source.id;
            return (
              <button
                key={source.id}
                type="button"
                onClick={() =>
                  setSelectedSource((prev) => (prev === source.id ? 'all' : source.id))
                }
                className={`evo-tile flex flex-col justify-between p-5 text-left transition-colors ${
                  active
                    ? 'bg-[#151A25] ring-1 ring-inset ring-[#F5E100]'
                    : 'bg-[#0C0E13] hover:bg-[#141925]'
                }`}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <h2
                    className={`font-display text-3xl font-extrabold ${
                      active ? 'text-[#F5E100]' : 'text-[#F4F4F6]'
                    }`}
                  >
                    {language === 'es' ? source.nameEs : source.nameEn}
                  </h2>
                  <span className="font-mono-tabular text-[11px] font-semibold text-[#8C93A3]">
                    {language === 'es' ? 'NO DETECTADO' : 'NOT DETECTED'}
                  </span>
                </div>
                <p className="mt-1 text-xs font-medium text-[#0EA5FF]">
                  {source.layer}
                </p>
                <p className="mt-3 text-xs leading-relaxed text-[#9CA3AF]">
                  {language === 'es' ? source.descEs : source.descEn}
                </p>
              </button>
            );
          })}
        </section>

        {/* Search, Installation State, and Favorites Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-y border-white/[0.07] py-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative min-w-[220px] flex-1 sm:w-72 sm:flex-none">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#8C93A3]"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  language === 'es'
                    ? 'Buscar en biblioteca PC…'
                    : 'Search PC library…'
                }
                className="h-10 w-full bg-[#0C0E13] pr-8 pl-9 text-sm text-[#F4F4F6] placeholder-[#8C93A3] ring-1 ring-inset ring-white/[0.08] focus:ring-[#F5E100] focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label={language === 'es' ? 'Limpiar búsqueda' : 'Clear search'}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 text-[#8C93A3] hover:text-[#F4F4F6]"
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
              className="h-10 bg-[#0C0E13] px-3.5 text-xs font-medium text-[#F4F4F6] ring-1 ring-inset ring-white/[0.08] focus:ring-[#F5E100] focus:outline-none"
            >
              <option value="all">
                {language === 'es' ? 'Todos los estados' : 'All states'}
              </option>
              <option value="installed">
                {language === 'es' ? 'Instalados' : 'Installed'}
              </option>
              <option value="uninstalled">
                {language === 'es' ? 'No instalados' : 'Not installed'}
              </option>
            </select>

            <button
              type="button"
              onClick={() => setOnlyFavorites((prev) => !prev)}
              aria-pressed={onlyFavorites}
              className={`flex h-10 items-center gap-2 px-3.5 text-xs font-semibold transition-colors ${
                onlyFavorites
                  ? 'bg-[#F5E100] text-[#070709]'
                  : 'bg-[#0C0E13] text-[#C9CED8] ring-1 ring-inset ring-white/[0.08] hover:text-[#F4F4F6]'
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
            <button
              type="button"
              onClick={() => {
                setSelectedSource('all');
                setInstallFilter('all');
                setOnlyFavorites(false);
                setSearchQuery('');
              }}
              className="h-9 bg-white/[0.06] px-3.5 text-xs font-semibold text-[#F4F4F6] hover:bg-white/[0.12]"
            >
              {dict.library.resetFilters}
            </button>
          )}
        </div>

        {/* Selected Source Details + Honest Empty Library Canvas */}
        <section className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
          <div className="flex flex-col items-center justify-center bg-[#0C0E13] px-6 py-16 text-center">
            <MonitorPlay
              className="h-11 w-11 text-[#8C93A3]"
              aria-hidden="true"
            />
            <h2 className="font-display mt-4 text-4xl font-bold text-[#F4F4F6]">
              {activeSourceSpec
                ? `${language === 'es' ? activeSourceSpec.nameEs : activeSourceSpec.nameEn} · ${dict.pcGames.emptyTitle}`
                : dict.pcGames.emptyTitle}
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#9CA3AF]">
              {dict.pcGames.honestyBanner}
            </p>
            <p className="font-mono-tabular mt-4 text-xs text-[#8C93A3]">
              {libraryRootPath}
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={onConfigurePaths}
                className="flex h-12 items-center gap-2 bg-[#F5E100] px-6 text-xs font-bold text-[#070709] transition-all hover:brightness-105"
              >
                <FolderOpen className="h-4 w-4" aria-hidden="true" />
                <span>{dict.pcGames.configurePaths}</span>
              </button>
              <button
                type="button"
                onClick={onCheckConnection}
                className="flex h-12 items-center gap-2 bg-white/[0.08] px-6 text-xs font-semibold text-[#F4F4F6] transition-colors hover:bg-white/[0.14]"
              >
                <PlugZap className="h-4 w-4 text-[#0EA5FF]" aria-hidden="true" />
                <span>{dict.pcGames.checkConnection}</span>
              </button>
            </div>
          </div>

          {/* Right PC Environment Specification Panel */}
          <aside className="space-y-5 bg-[#0C0E13] p-6">
            <h3 className="font-display text-2xl font-bold text-[#F4F4F6]">
              {language === 'es' ? 'Estado de detección' : 'Detection status'}
            </h3>
            <dl className="divide-y divide-white/[0.06] text-xs">
              {PC_SOURCES.map((src) => (
                <div key={src.id} className="flex items-center justify-between py-3">
                  <dt className="font-semibold text-[#E5E7EB]">
                    {language === 'es' ? src.nameEs : src.nameEn}
                  </dt>
                  <dd className="font-mono-tabular text-[#8C93A3]">
                    {language === 'es' ? 'No detectado' : 'Not detected'}
                  </dd>
                </div>
              ))}
            </dl>
            <div className="border-t border-white/[0.07] pt-4">
              <p className="text-xs font-medium text-[#9CA3AF]">
                {language === 'es' ? 'Categorías previstas' : 'Planned categories'}
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-[#D1D5DB]">
                {(activeSourceSpec
                  ? language === 'es'
                    ? activeSourceSpec.categoriesEs
                    : activeSourceSpec.categoriesEn
                  : language === 'es'
                  ? ['Acción', 'RPG', 'Indie', 'Estrategia', 'Epic', 'GOG', 'Native ELF']
                  : ['Action', 'RPG', 'Indie', 'Strategy', 'Epic', 'GOG', 'Native ELF']
                ).join(' · ')}
              </p>
            </div>
          </aside>
        </section>
      </div>
    </div>
  );
}
