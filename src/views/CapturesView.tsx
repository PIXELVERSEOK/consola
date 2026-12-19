import { useMemo, useState } from 'react';
import { Camera, FolderOpen, HardDrive, ImageOff, Play } from 'lucide-react';
import { GameItem, Language } from '../types/evo';
import { PlatformConnectionState } from '../types/platform';
import { CONSOLES_BY_ID } from '../data/consoles';
import { Dictionary } from '../data/i18n';
import { GameCover } from '../components/GameCover';

interface CapturesViewProps {
  games: GameItem[];
  recentIds: string[];
  playTimes: Record<string, number>;
  lastPlayedMap: Record<string, string>;
  savesPath: string;
  language: Language;
  connection: PlatformConnectionState;
  dict: Dictionary;
  onOpenGame: (game: GameItem) => void;
  onConfigureSaves: () => void;
}

export function CapturesView({
  games,
  recentIds,
  playTimes,
  lastPlayedMap,
  savesPath,
  language,
  connection,
  dict,
  onOpenGame,
  onConfigureSaves,
}: CapturesViewProps) {
  const [tab, setTab] = useState<'saves' | 'captures'>('saves');
  const [gameFilter, setGameFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'date' | 'alpha'>('date');

  const gamesById = useMemo(
    () => Object.fromEntries(games.map((g) => [g.id, g])),
    [games]
  );

  const orderedGames = useMemo(() => {
    const base =
      gameFilter === 'all'
        ? [
            ...recentIds.map((id) => gamesById[id]).filter(Boolean),
            ...games.filter((g) => !recentIds.includes(g.id)),
          ]
        : games.filter((g) => g.id === gameFilter);

    const list = base as GameItem[];
    if (sortBy === 'alpha') {
      return [...list].sort((a, b) => a.title.localeCompare(b.title));
    }
    return [...list].sort((a, b) => {
      const aIso = lastPlayedMap[a.id] ?? a.lastPlayedIso;
      const bIso = lastPlayedMap[b.id] ?? b.lastPlayedIso;
      const aTime = aIso ? new Date(aIso).getTime() : 0;
      const bTime = bIso ? new Date(bIso).getTime() : 0;
      return bTime - aTime;
    });
  }, [games, gamesById, recentIds, gameFilter, sortBy, lastPlayedMap]);

  const [selectedSaveGameId, setSelectedSaveGameId] = useState<string>(
    orderedGames[0]?.id || games[0]?.id || ''
  );
  const previewGame: GameItem | undefined =
    gamesById[selectedSaveGameId] || orderedGames[0] || games[0];
  const previewIso = previewGame
    ? (lastPlayedMap[previewGame.id] ?? previewGame.lastPlayedIso)
    : null;
  const previewHours = previewGame
    ? ((playTimes[previewGame.id] ?? previewGame.playTimeMinutes) / 60).toFixed(1)
    : '0.0';

  return (
    <div className="evo-view-enter evo-ambient-top">
      <div className="mx-auto max-w-[2040px] space-y-8 px-4 py-8 sm:px-6 lg:px-10 2xl:px-14">
        {/* Header */}
        <header className="flex flex-col justify-between gap-4 border-b border-white/[0.07] pb-6 md:flex-row md:items-end">
          <div>
            <h1 className="font-display text-5xl font-extrabold tracking-tight text-[#F4F4F6] sm:text-6xl">
              {dict.captures.title}
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-[#8C93A3]">
              {dict.captures.subtitle}
            </p>
          </div>

          <div className="flex gap-1 self-start bg-[#0C0E13] p-1 ring-1 ring-inset ring-white/[0.08] md:self-auto">
            <button
              type="button"
              onClick={() => setTab('saves')}
              className={`flex h-10 items-center gap-2 px-4 text-xs font-semibold transition-colors whitespace-nowrap ${
                tab === 'saves'
                  ? 'bg-[#F5E100] text-[#070709]'
                  : 'text-[#9CA3AF] hover:text-[#F4F4F6]'
              }`}
            >
              <HardDrive className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{dict.captures.tabSaves}</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('captures')}
              className={`flex h-10 items-center gap-2 px-4 text-xs font-semibold transition-colors whitespace-nowrap ${
                tab === 'captures'
                  ? 'bg-[#F5E100] text-[#070709]'
                  : 'text-[#9CA3AF] hover:text-[#F4F4F6]'
              }`}
            >
              <Camera className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{dict.captures.tabCaptures}</span>
            </button>
          </div>
        </header>

        {/* Storage & Filter Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-4 bg-[#0C0E13] px-5 py-4">
          <div className="flex min-w-0 flex-wrap items-center gap-4">
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#9CA3AF]">
                {dict.captures.savesPathLabel}
              </p>
              <p className="font-mono-tabular mt-0.5 truncate text-xs text-[#F4F4F6]">
                {savesPath}
              </p>
            </div>
            <span className="font-mono-tabular text-xs font-medium text-[#0EA5FF]">
              {connection.mode.toUpperCase()} · {connection.status}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={gameFilter}
              onChange={(e) => setGameFilter(e.target.value)}
              aria-label={language === 'es' ? 'Filtrar por juego' : 'Filter by game'}
              className="h-10 bg-[#070709] px-3 text-xs text-[#F4F4F6] ring-1 ring-inset ring-white/[0.09] focus:ring-[#F5E100] focus:outline-none"
            >
              <option value="all">
                {language === 'es' ? 'Todos los juegos' : 'All games'}
              </option>
              {games.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.title}
                </option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'date' | 'alpha')}
              aria-label={language === 'es' ? 'Ordenar' : 'Sort'}
              className="h-10 bg-[#070709] px-3 text-xs text-[#F4F4F6] ring-1 ring-inset ring-white/[0.09] focus:ring-[#F5E100] focus:outline-none"
            >
              <option value="date">
                {language === 'es' ? 'Por fecha' : 'By date'}
              </option>
              <option value="alpha">
                {language === 'es' ? 'Alfabético' : 'Alphabetical'}
              </option>
            </select>

            <button
              type="button"
              onClick={onConfigureSaves}
              className="flex h-10 items-center gap-2 bg-white/[0.07] px-4 text-xs font-semibold text-[#F4F4F6] transition-colors hover:bg-[#F5E100] hover:text-[#070709] whitespace-nowrap"
            >
              <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{dict.captures.configureSaves}</span>
            </button>
          </div>
        </div>

        {tab === 'captures' ? (
          <section className="space-y-6">
            <p className="max-w-4xl text-xs leading-relaxed text-[#9CA3AF]">
              {dict.captures.honestyBanner}
            </p>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div className="col-span-full flex flex-col items-center justify-center bg-[#0C0E13] px-6 py-16 text-center">
                <ImageOff
                  className="h-11 w-11 text-[#8C93A3]"
                  aria-hidden="true"
                />
                <h2 className="font-display mt-4 text-4xl font-bold text-[#F4F4F6]">
                  {dict.captures.emptyCapturesTitle}
                </h2>
                <p className="mt-2 max-w-lg text-sm leading-relaxed text-[#9CA3AF]">
                  {dict.captures.emptyCapturesDesc}
                </p>
                <p className="mt-4 text-xs font-semibold text-[#8C93A3]">
                  {dict.captures.pendingDaemon}
                </p>
              </div>
            </div>
          </section>
        ) : !previewGame ? (
          <section className="flex flex-col items-center justify-center bg-[#0C0E13] px-6 py-16 text-center">
            <HardDrive className="h-11 w-11 text-[#8C93A3]" aria-hidden="true" />
            <h2 className="font-display mt-4 text-4xl font-bold text-[#F4F4F6]">
              {language === 'es' ? 'Sin registros de partidas' : 'No save records'}
            </h2>
            <p className="mt-2 max-w-lg text-sm text-[#9CA3AF]">
              {dict.captures.honestyBanner}
            </p>
          </section>
        ) : (
          /* Save Data Library + Interactive Preview Inspector */
          <section className="grid gap-8 xl:grid-cols-[minmax(0,1.25fr)_minmax(340px,0.75fr)]">
            <div className="divide-y divide-white/[0.06] bg-[#0C0E13]">
              {orderedGames.map((game) => {
                const platform = CONSOLES_BY_ID[game.platformId];
                const lastIso = lastPlayedMap[game.id] ?? game.lastPlayedIso;
                const hours = (
                  (playTimes[game.id] ?? game.playTimeMinutes) / 60
                ).toFixed(1);
                const selected = game.id === previewGame.id;
                return (
                  <button
                    key={game.id}
                    type="button"
                    onClick={() => setSelectedSaveGameId(game.id)}
                    className={`flex w-full items-center justify-between gap-4 p-4 text-left transition-colors ${
                      selected ? 'bg-[#151A25]' : 'hover:bg-white/[0.035]'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-4">
                      <GameCover
                        game={game}
                        role="thumb"
                        showFamilyEdge={false}
                        className="h-16 w-12 shrink-0"
                      />
                      <div className="min-w-0">
                        <h3
                          className={`font-display truncate text-2xl font-bold ${
                            selected ? 'text-[#F5E100]' : 'text-[#F4F4F6]'
                          }`}
                        >
                          {game.title}
                        </h3>
                        <p className="text-xs text-[#9CA3AF]">
                          {platform?.shortName} ·{' '}
                          <span className="font-mono-tabular">{hours} h</span>
                          {lastIso && (
                            <>
                              {' '}
                              ·{' '}
                              <span className="font-mono-tabular text-[#E5E7EB]">
                                {new Date(lastIso).toLocaleDateString()}
                              </span>
                            </>
                          )}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono-tabular shrink-0 text-xs text-[#8C93A3]">
                      {lastIso ? 'Slot 01' : dict.captures.emptySlot}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Sticky Preview Inspector */}
            <aside className="self-start bg-[#0C0E13] p-6 xl:sticky xl:top-24">
              <div className="relative overflow-hidden bg-[#070709]">
                <GameCover
                  game={previewGame}
                  role="banner"
                  priority
                  showFamilyEdge={false}
                  className="aspect-[16/9] w-full"
                />
              </div>

              <div className="mt-5 space-y-4">
                <div>
                  <p className="font-mono-tabular text-xs font-semibold text-[#0EA5FF]">
                    {CONSOLES_BY_ID[previewGame.platformId]?.shortName} · {previewGame.region}
                  </p>
                  <h2 className="font-display mt-1 text-4xl font-extrabold text-[#F4F4F6]">
                    {previewGame.title}
                  </h2>
                </div>

                <dl className="grid grid-cols-2 gap-3 border-y border-white/[0.07] py-4 text-xs">
                  <div>
                    <dt className="text-[#7F8797]">{dict.modal.playTime}</dt>
                    <dd className="font-mono-tabular mt-1 text-sm font-semibold text-[#F4F4F6]">
                      {previewHours} h
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#7F8797]">{dict.captures.lastRecord}</dt>
                    <dd className="font-mono-tabular mt-1 text-sm font-semibold text-[#D1D5DB]">
                      {previewIso ? new Date(previewIso).toLocaleDateString() : '—'}
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-[#7F8797]">
                      {language === 'es' ? 'Espacio en disco' : 'Disk usage'}
                    </dt>
                    <dd className="font-mono-tabular mt-1 text-xs text-[#8C93A3]">
                      {language === 'es'
                        ? 'No verificado (requiere daemon Linux)'
                        : 'Unverified (requires Linux daemon)'}
                    </dd>
                  </div>
                </dl>

                <div className="grid grid-cols-3 gap-2">
                  {[1, 2, 3].map((slot) => {
                    const hasRecord = slot === 1 && Boolean(previewIso);
                    return (
                      <div
                        key={slot}
                        className={`p-3 text-xs ${
                          hasRecord ? 'bg-[#151A25]' : 'bg-white/[0.04]'
                        }`}
                      >
                        <p className="font-mono-tabular font-semibold text-[#E5E7EB]">
                          S0{slot}
                        </p>
                        <p className="mt-1 truncate text-[#9CA3AF]">
                          {hasRecord && previewIso
                            ? new Date(previewIso).toLocaleDateString()
                            : '—'}
                        </p>
                      </div>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => onOpenGame(previewGame)}
                  className="flex h-12 w-full items-center justify-center gap-2 bg-[#F5E100] px-5 text-xs font-bold tracking-wide text-[#070709] transition-all hover:brightness-105"
                >
                  <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                  <span>{dict.captures.openGame}</span>
                </button>
              </div>
            </aside>
          </section>
        )}
      </div>
    </div>
  );
}
