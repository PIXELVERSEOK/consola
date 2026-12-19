import { useMemo, useState } from 'react';
import { ArrowRight, Calendar, Cpu, Layers, SlidersHorizontal } from 'lucide-react';
import { ConsoleFamily, ConsolePlatform, GameItem, Language } from '../types/evo';
import { EmulatorRuntimeStatus } from '../types/platform';
import { CONSOLES, CONSOLE_FAMILIES } from '../data/consoles';
import { EMULATORS_BY_ID } from '../data/emulators';
import { Dictionary } from '../data/i18n';
import { FAMILY_VISUAL_THEME, FamilyGlyph } from '../components/EvoIdentity';

interface ConsolesViewProps {
  games: GameItem[];
  emulatorStatuses: EmulatorRuntimeStatus[];
  language: Language;
  dict: Dictionary;
  onViewPlatformGames: (platformId: string) => void;
  onOpenEmulator: (emulatorId: string) => void;
}

const GENERATION_ORDER = [
  '2.ª–5.ª Gen',
  '3.ª Gen',
  '4.ª Gen',
  '5.ª Gen',
  '6.ª Gen',
  '7.ª Gen',
  '8.ª Gen',
  '8.ª–9.ª Gen',
  '9.ª Gen',
  'Portátil',
];

export function ConsolesView({
  games,
  emulatorStatuses,
  language,
  dict,
  onViewPlatformGames,
  onOpenEmulator,
}: ConsolesViewProps) {
  const [browseMode, setBrowseMode] = useState<'generation' | 'family'>('generation');
  const [activeFamily, setActiveFamily] = useState<'all' | ConsoleFamily>('all');
  const [activeGen, setActiveGen] = useState<string>('all');
  const [selectedConsoleId, setSelectedConsoleId] = useState<string>('ps2');

  const statusByEmuId = useMemo(
    () => Object.fromEntries(emulatorStatuses.map((s) => [s.emulatorId, s])),
    [emulatorStatuses]
  );

  const filteredConsoles = useMemo(() => {
    return CONSOLES.filter((c) => {
      if (activeFamily !== 'all' && c.family !== activeFamily) return false;
      if (activeGen !== 'all' && c.generation !== activeGen) return false;
      return true;
    });
  }, [activeFamily, activeGen]);

  const selectedConsole: ConsolePlatform =
    filteredConsoles.find((c) => c.id === selectedConsoleId) ||
    filteredConsoles[0] ||
    CONSOLES[0];

  const selectedEmulator = selectedConsole.emulatorId
    ? EMULATORS_BY_ID[selectedConsole.emulatorId]
    : null;
  const selectedRuntime = selectedEmulator ? statusByEmuId[selectedEmulator.id] : undefined;
  const selectedGamesCount = games.filter((g) => g.platformId === selectedConsole.id).length;
  const selectedTheme = FAMILY_VISUAL_THEME[selectedConsole.family];

  const getCompatibilityLabel = (item: ConsolePlatform) => {
    const rt = item.emulatorId ? statusByEmuId[item.emulatorId] : undefined;
    if (rt?.installed) {
      return {
        text: language === 'es' ? 'Emulador instalado y verificado' : 'Emulator installed & verified',
        color: 'text-[#0EA5FF]',
      };
    }
    if (item.readiness === 'native_or_stream_future') {
      return {
        text: language === 'es' ? 'Sin emulación verificada' : 'No verified emulation',
        color: 'text-[#8C93A3]',
      };
    }
    if (item.readiness === 'experimental_future') {
      return {
        text: language === 'es' ? 'Experimental · No verificado' : 'Experimental · Unverified',
        color: 'text-[#F5E100]',
      };
    }
    return {
      text: language === 'es' ? 'Previsto · No instalado' : 'Planned · Not installed',
      color: 'text-[#C9CED8]',
    };
  };

  const selectedCompat = getCompatibilityLabel(selectedConsole);

  const formatGeneration = (gen: string) => {
    if (language === 'es') return gen;
    if (gen === 'Portátil') return 'Handheld';
    return gen
      .replace('2.ª–5.ª', '2nd–5th')
      .replace('8.ª–9.ª', '8th–9th')
      .replace('3.ª', '3rd')
      .replace('4.ª', '4th')
      .replace('5.ª', '5th')
      .replace('6.ª', '6th')
      .replace('7.ª', '7th')
      .replace('8.ª', '8th')
      .replace('9.ª', '9th');
  };

  return (
    <div className="evo-view-enter evo-ambient-top">
      <div className="mx-auto max-w-[2040px] space-y-8 px-4 py-8 sm:px-6 lg:px-10 2xl:px-14">
        {/* Header + Mode Switch */}
        <header className="flex flex-col justify-between gap-4 border-b border-white/[0.07] pb-6 md:flex-row md:items-end">
          <div>
            <h1 className="font-display text-5xl font-extrabold tracking-tight text-[#F4F4F6] sm:text-6xl">
              {dict.consoles.title}
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-[#8C93A3]">
              {dict.consoles.subtitle} {dict.consoles.disclaimer}
            </p>
          </div>

          <div className="flex items-center gap-1 self-start bg-[#0C0E13] p-1 ring-1 ring-inset ring-white/[0.08] md:self-auto">
            <button
              type="button"
              onClick={() => setBrowseMode('generation')}
              className={`flex h-10 items-center gap-2 px-4 text-xs font-semibold transition-colors whitespace-nowrap ${
                browseMode === 'generation'
                  ? 'bg-[#F5E100] text-[#070709]'
                  : 'text-[#9CA3AF] hover:text-[#F4F4F6]'
              }`}
            >
              <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{language === 'es' ? 'Por generación' : 'By generation'}</span>
            </button>
            <button
              type="button"
              onClick={() => setBrowseMode('family')}
              className={`flex h-10 items-center gap-2 px-4 text-xs font-semibold transition-colors whitespace-nowrap ${
                browseMode === 'family'
                  ? 'bg-[#F5E100] text-[#070709]'
                  : 'text-[#9CA3AF] hover:text-[#F4F4F6]'
              }`}
            >
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{language === 'es' ? 'Por fabricante' : 'By manufacturer'}</span>
            </button>
          </div>
        </header>

        {/* Interactive Generation Timeline Ribbon */}
        <section
          aria-label={language === 'es' ? 'Cronología de generaciones' : 'Generation timeline'}
          className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1"
        >
          <button
            type="button"
            onClick={() => setActiveGen('all')}
            className={`h-10 shrink-0 px-4 text-xs font-semibold transition-colors whitespace-nowrap ${
              activeGen === 'all'
                ? 'bg-[#0EA5FF] text-[#070709]'
                : 'bg-[#0C0E13] text-[#9CA3AF] hover:bg-[#141925] hover:text-[#F4F4F6]'
            }`}
          >
            {language === 'es' ? 'Todas las eras' : 'All eras'}
          </button>
          {GENERATION_ORDER.map((gen) => {
            const count = CONSOLES.filter((c) => c.generation === gen).length;
            if (count === 0) return null;
            const active = activeGen === gen;
            return (
              <button
                key={gen}
                type="button"
                onClick={() => setActiveGen(gen)}
                className={`h-10 shrink-0 px-4 text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#0EA5FF] text-[#070709]'
                    : 'bg-[#0C0E13] text-[#9CA3AF] hover:bg-[#141925] hover:text-[#F4F4F6]'
                }`}
              >
                <span>{formatGeneration(gen)}</span>
                <span className="font-mono-tabular ml-1.5 opacity-75">{count}</span>
              </button>
            );
          })}
        </section>

        {/* Manufacturer Strip */}
        <div className="no-scrollbar flex items-center gap-6 overflow-x-auto border-y border-white/[0.07] py-3">
          <button
            type="button"
            onClick={() => setActiveFamily('all')}
            className={`relative pb-1 text-xs font-semibold tracking-[0.06em] transition-colors whitespace-nowrap shrink-0 ${
              activeFamily === 'all' ? 'text-[#F5E100]' : 'text-[#8C93A3] hover:text-[#F4F4F6]'
            }`}
          >
            {dict.consoles.filterAll}
            {activeFamily === 'all' && (
              <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[2px] bg-[#F5E100]" />
            )}
          </button>
          {CONSOLE_FAMILIES.map((family) => {
            const theme = FAMILY_VISUAL_THEME[family.id];
            const active = activeFamily === family.id;
            return (
              <button
                key={family.id}
                type="button"
                onClick={() => setActiveFamily(family.id)}
                className={`relative flex items-center gap-2 pb-1 text-xs font-semibold tracking-[0.06em] transition-colors whitespace-nowrap shrink-0 ${
                  active ? 'text-[#F5E100]' : 'text-[#8C93A3] hover:text-[#F4F4F6]'
                }`}
              >
                <FamilyGlyph family={family.id} color={active ? '#F5E100' : theme.accent} className="h-3.5 w-3.5" />
                <span>{family.label}</span>
                {active && (
                  <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[2px] bg-[#F5E100]" />
                )}
              </button>
            );
          })}
        </div>

        {/* Explorer Split: Left Chronology/Families Roster + Right Sticky Console Dossier */}
        <div className="grid gap-8 xl:grid-cols-[minmax(0,1.25fr)_minmax(340px,0.75fr)]">
          <div className="space-y-9">
            {browseMode === 'generation' ? (
              GENERATION_ORDER.filter((gen) =>
                filteredConsoles.some((c) => c.generation === gen)
              ).map((gen) => {
                const items = filteredConsoles.filter((c) => c.generation === gen);
                return (
                  <section key={gen} className="space-y-3">
                    <div className="flex items-baseline justify-between border-b border-white/[0.08] pb-2">
                      <h2 className="font-display text-3xl font-bold tracking-wide text-[#F4F4F6]">
                        {formatGeneration(gen)}
                      </h2>
                      <span className="font-mono-tabular text-xs text-[#9CA3AF]">
                        {items.length} {language === 'es' ? 'sistemas' : 'systems'}
                      </span>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {items.map((item) => {
                        const selected = item.id === selectedConsole.id;
                        const theme = FAMILY_VISUAL_THEME[item.family];
                        const compat = getCompatibilityLabel(item);
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setSelectedConsoleId(item.id)}
                            className={`evo-tile flex items-center justify-between gap-4 p-4 text-left transition-colors ${
                              selected
                                ? 'bg-[#151A25] ring-1 ring-inset ring-[#F5E100]'
                                : 'bg-[#0C0E13] hover:bg-[#141925]'
                            }`}
                            style={{
                              backgroundImage: `radial-gradient(circle at 100% 0%, ${theme.softGlow} 0%, transparent 65%)`,
                            }}
                          >
                            <div className="min-w-0">
                              <div className="flex items-baseline gap-2.5">
                                <span
                                  className="font-display text-2xl font-extrabold tracking-wider"
                                  style={{ color: item.accentColor }}
                                >
                                  {item.monogram}
                                </span>
                                <span className="font-mono-tabular text-xs text-[#8C93A3]">
                                  {item.years}
                                </span>
                              </div>
                              <p className="mt-1 truncate text-sm font-semibold text-[#F4F4F6]">
                                {item.shortName}
                              </p>
                              <p className={`mt-0.5 truncate text-xs ${compat.color}`}>
                                {compat.text}
                              </p>
                            </div>
                            <FamilyGlyph
                              family={item.family}
                              color={selected ? '#F5E100' : theme.accent}
                              className="h-5 w-5 shrink-0 opacity-85"
                            />
                          </button>
                        );
                      })}
                    </div>
                  </section>
                );
              })
            ) : (
              CONSOLE_FAMILIES.filter((f) =>
                filteredConsoles.some((c) => c.family === f.id)
              ).map((family) => {
                const items = filteredConsoles.filter((c) => c.family === family.id);
                const theme = FAMILY_VISUAL_THEME[family.id];
                return (
                  <section key={family.id} className="space-y-3">
                    <div className="flex items-center justify-between border-b border-white/[0.08] pb-2">
                      <div className="flex items-center gap-3">
                        <FamilyGlyph family={family.id} color={theme.accent} className="h-5 w-5" />
                        <h2
                          className="font-display text-3xl font-bold tracking-wide"
                          style={{ color: theme.accent }}
                        >
                          {family.label}
                        </h2>
                      </div>
                      <span className="text-xs text-[#8C93A3]">
                        {language === 'es' ? family.taglineEs : family.taglineEn}
                      </span>
                    </div>
                    <div className="divide-y divide-white/[0.06] bg-[#0C0E13]">
                      {items.map((item) => {
                        const selected = item.id === selectedConsole.id;
                        const compat = getCompatibilityLabel(item);
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setSelectedConsoleId(item.id)}
                            className={`flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors ${
                              selected ? 'bg-[#151A25]' : 'hover:bg-white/[0.035]'
                            }`}
                          >
                            <div className="flex min-w-0 items-center gap-4">
                              <span
                                className="font-display w-14 shrink-0 text-2xl font-extrabold"
                                style={{ color: item.accentColor }}
                              >
                                {item.monogram}
                              </span>
                              <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-[#F4F4F6]">
                                  {item.name}
                                </p>
                                <p className="font-mono-tabular text-xs text-[#8C93A3]">
                                  {item.years} · {formatGeneration(item.generation)}
                                </p>
                              </div>
                            </div>
                            <span className={`shrink-0 text-xs font-medium ${compat.color}`}>
                              {compat.text}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                );
              })
            )}
          </div>

          {/* Right Sticky Console Specification Dossier */}
          <aside
            className="self-start bg-[#0C0E13] p-7 xl:sticky xl:top-24"
            style={{
              backgroundImage: `radial-gradient(circle at 100% 0%, ${selectedTheme.softGlow} 0%, transparent 65%)`,
            }}
          >
            <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] pb-5">
              <div>
                <p className="font-mono-tabular text-xs font-semibold text-[#0EA5FF]">
                  {selectedConsole.familyLabel} · {formatGeneration(selectedConsole.generation)}
                </p>
                <h2 className="font-display mt-1 text-5xl font-extrabold leading-none text-[#F4F4F6]">
                  {selectedConsole.shortName}
                </h2>
                <p className="mt-1.5 text-xs text-[#9CA3AF]">{selectedConsole.name}</p>
              </div>
              <FamilyGlyph
                family={selectedConsole.family}
                color={selectedTheme.accent}
                className="h-9 w-9 shrink-0"
              />
            </div>

            <dl className="grid grid-cols-2 gap-4 border-b border-white/[0.08] py-5 text-xs">
              <div>
                <dt className="text-[#8C93A3]">
                  {language === 'es' ? 'Período' : 'Era'}
                </dt>
                <dd className="font-mono-tabular mt-1 text-sm font-semibold text-[#F4F4F6]">
                  {selectedConsole.years}
                </dd>
              </div>
              <div>
                <dt className="text-[#8C93A3]">
                  {language === 'es' ? 'Títulos demo' : 'Demo titles'}
                </dt>
                <dd className="font-mono-tabular mt-1 text-sm font-semibold text-[#F5E100]">
                  {selectedGamesCount}
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="text-[#8C93A3]">
                  {language === 'es' ? 'Compatibilidad / Disponibilidad' : 'Compatibility / Availability'}
                </dt>
                <dd className={`mt-1 text-sm font-semibold ${selectedCompat.color}`}>
                  {selectedCompat.text}
                </dd>
              </div>
            </dl>

            <div className="space-y-4 py-5">
              <p className="text-xs leading-relaxed text-[#D1D5DB]">
                {language === 'es'
                  ? selectedConsole.statusNoteEs
                  : selectedConsole.statusNoteEn}
              </p>

              <div className="bg-[#070709]/85 p-4">
                <p className="flex items-center gap-2 text-xs font-medium text-[#9CA3AF]">
                  <Cpu className="h-3.5 w-3.5 text-[#0EA5FF]" aria-hidden="true" />
                  <span>
                    {language === 'es' ? 'Emulador asociado' : 'Associated emulator'}
                  </span>
                </p>
                <p className="mt-1.5 text-sm font-semibold text-[#F4F4F6]">
                  {selectedEmulator ? selectedEmulator.name : dict.consoles.noEmulator}
                </p>
                {selectedEmulator && (
                  <p className="font-mono-tabular mt-1 text-xs text-[#8C93A3]">
                    {selectedRuntime?.installed
                      ? `${language === 'es' ? 'Detectado' : 'Detected'} · ${selectedRuntime.detectedVersion || 'OK'}`
                      : selectedEmulator.integrationMethod}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-2.5 pt-1">
              {selectedGamesCount > 0 && (
                <button
                  type="button"
                  onClick={() => onViewPlatformGames(selectedConsole.id)}
                  className="flex h-12 w-full items-center justify-center gap-2 bg-[#F5E100] px-5 text-xs font-bold tracking-wide text-[#070709] transition-all hover:brightness-105"
                >
                  <span>{dict.consoles.viewGames}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
              {selectedEmulator && (
                <button
                  type="button"
                  onClick={() => onOpenEmulator(selectedEmulator.id)}
                  className="flex h-12 w-full items-center justify-center gap-2 bg-white/[0.07] px-5 text-xs font-semibold text-[#F4F4F6] transition-colors hover:bg-white/[0.13] hover:text-[#0EA5FF]"
                >
                  <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                  <span>{dict.consoles.openEmulator}</span>
                </button>
              )}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
