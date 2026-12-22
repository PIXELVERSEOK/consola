import { useMemo, useState } from 'react';
import { ArrowRight, Calendar, Cpu, Layers, SlidersHorizontal } from 'lucide-react';
import { ConsoleFamily, ConsolePlatform, GameItem, Language } from '../types/evo';
import { EmulatorRuntimeStatus } from '../types/platform';
import { CONSOLES, CONSOLE_FAMILIES } from '../data/consoles';
import { EMULATORS_BY_ID } from '../data/emulators';
import { Dictionary } from '../data/i18n';
import { getGameVerificationStatus } from '../services/mediaResolver';
import { FAMILY_VISUAL_THEME, FamilyGlyph } from '../components/EvoIdentity';
import { ConsoleButton, ConsolePageHeader } from '../components/ConsolePrimitives';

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
  const selectedGames = games.filter((g) => g.platformId === selectedConsole.id);
  const selectedGamesCount = selectedGames.length;
  const selectedAreDemoOnly =
    selectedGamesCount > 0 &&
    selectedGames.every((g) => getGameVerificationStatus(g) === 'DEMO');
  const selectedTheme = FAMILY_VISUAL_THEME[selectedConsole.family];

  const getCompatibilityLabel = (item: ConsolePlatform) => {
    const rt = item.emulatorId ? statusByEmuId[item.emulatorId] : undefined;
    if (rt?.installed) {
      return {
        text:
          language === 'es' ? 'Emulador instalado y verificado' : 'Emulator installed & verified',
        color: 'text-[#2DD4BF]',
      };
    }
    if (item.readiness === 'native_or_stream_future') {
      return {
        text: language === 'es' ? 'Sin emulación verificada' : 'No verified emulation',
        color: 'text-[#9B9CA6]',
      };
    }
    if (item.readiness === 'experimental_future') {
      return {
        text: language === 'es' ? 'Experimental · No verificado' : 'Experimental · Unverified',
        color: 'text-[#FBBF24]',
      };
    }
    return {
      text: language === 'es' ? 'Previsto · No instalado' : 'Planned · Not installed',
      color: 'text-[#D6D3CB]',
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
    <div className="evo-view-enter">
      <div className="mx-auto max-w-[1960px] space-y-8 px-4 pt-6 pb-12 sm:px-6 lg:px-10 2xl:px-14">
        <ConsolePageHeader
          kicker={language === 'es' ? 'ARQUITECTURAS Y ERAS' : 'SYSTEM ARCHIVE'}
          title={dict.consoles.title}
          subtitle={`${dict.consoles.subtitle} ${dict.consoles.disclaimer}`}
          actions={
            <div className="evo-panel flex items-center gap-1 rounded-full p-1">
              <button
                type="button"
                onClick={() => setBrowseMode('generation')}
                className={`flex h-10 shrink-0 items-center gap-2 rounded-full px-4 text-xs font-bold whitespace-nowrap transition-colors ${
                  browseMode === 'generation'
                    ? 'bg-[#FF4D2E] text-[#F5F2EB] shadow-[0_6px_18px_rgba(255,77,46,0.3)]'
                    : 'text-[#9B9CA6] hover:text-[#F5F2EB]'
                }`}
              >
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{language === 'es' ? 'Por generación' : 'By generation'}</span>
              </button>
              <button
                type="button"
                onClick={() => setBrowseMode('family')}
                className={`flex h-10 shrink-0 items-center gap-2 rounded-full px-4 text-xs font-bold whitespace-nowrap transition-colors ${
                  browseMode === 'family'
                    ? 'bg-[#FF4D2E] text-[#F5F2EB] shadow-[0_6px_18px_rgba(255,77,46,0.3)]'
                    : 'text-[#9B9CA6] hover:text-[#F5F2EB]'
                }`}
              >
                <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{language === 'es' ? 'Por fabricante' : 'By manufacturer'}</span>
              </button>
            </div>
          }
        />

        {/* Combined Floating Timeline + Manufacturer Filter Card */}
        <div className="evo-panel space-y-3.5 rounded-3xl p-4 sm:p-5">
          {/* Interactive Generation Timeline Pills */}
          <div
            aria-label={language === 'es' ? 'Cronología de generaciones' : 'Generation timeline'}
            className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5"
          >
            <button
              type="button"
              onClick={() => setActiveGen('all')}
              className={`h-9 shrink-0 rounded-full px-4 text-xs font-bold whitespace-nowrap transition-colors ${
                activeGen === 'all'
                  ? 'bg-[#F5F2EB] text-[#09090B]'
                  : 'bg-white/[0.05] text-[#9B9CA6] hover:bg-white/[0.1] hover:text-[#F5F2EB]'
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
                  className={`h-9 shrink-0 rounded-full px-4 text-xs font-bold whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-[#2DD4BF] text-[#09090B]'
                      : 'bg-white/[0.05] text-[#9B9CA6] hover:bg-white/[0.1] hover:text-[#F5F2EB]'
                  }`}
                >
                  <span>{formatGeneration(gen)}</span>
                  <span className="font-mono-tabular ml-1.5 opacity-70">{count}</span>
                </button>
              );
            })}
          </div>

          {/* Manufacturer Pills */}
          <div className="no-scrollbar flex items-center gap-2 overflow-x-auto border-t border-white/[0.07] pt-3.5">
            <button
              type="button"
              onClick={() => setActiveFamily('all')}
              className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-bold whitespace-nowrap transition-colors ${
                activeFamily === 'all'
                  ? 'bg-[#FF4D2E] text-[#F5F2EB]'
                  : 'bg-white/[0.05] text-[#9B9CA6] hover:bg-white/[0.1] hover:text-[#F5F2EB]'
              }`}
            >
              {dict.consoles.filterAll}
            </button>
            {CONSOLE_FAMILIES.map((family) => {
              const theme = FAMILY_VISUAL_THEME[family.id];
              const active = activeFamily === family.id;
              return (
                <button
                  key={family.id}
                  type="button"
                  onClick={() => setActiveFamily(family.id)}
                  className={`flex shrink-0 items-center gap-2 rounded-full px-4 py-1.5 text-xs font-bold whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-[#F5F2EB] text-[#09090B]'
                      : 'bg-white/[0.05] text-[#B8BAC4] hover:bg-white/[0.1] hover:text-[#F5F2EB]'
                  }`}
                >
                  <FamilyGlyph
                    family={family.id}
                    color={active ? '#09090B' : theme.accent}
                    className="h-3.5 w-3.5"
                  />
                  <span>{family.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Explorer Split: Left System Gallery + Right Sticky Museum Dossier */}
        <div className="grid gap-8 xl:grid-cols-[minmax(0,1.28fr)_minmax(360px,0.72fr)]">
          <div className="space-y-9">
            {browseMode === 'generation'
              ? GENERATION_ORDER.filter((gen) =>
                  filteredConsoles.some((c) => c.generation === gen)
                ).map((gen) => {
                  const items = filteredConsoles.filter((c) => c.generation === gen);
                  return (
                    <section key={gen} className="space-y-3.5">
                      <div className="flex items-baseline justify-between px-1">
                        <h2 className="font-display text-3xl font-extrabold tracking-wide text-[#F5F2EB]">
                          {formatGeneration(gen)}
                        </h2>
                        <span className="font-mono-tabular rounded-full bg-white/[0.05] px-3 py-1 text-[11px] font-semibold text-[#9B9CA6]">
                          {items.length} {language === 'es' ? 'sistemas' : 'systems'}
                        </span>
                      </div>
                      <div className="grid gap-3.5 sm:grid-cols-2">
                        {items.map((item) => {
                          const selected = item.id === selectedConsole.id;
                          const theme = FAMILY_VISUAL_THEME[item.family];
                          const compat = getCompatibilityLabel(item);
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => setSelectedConsoleId(item.id)}
                              className={`evo-tile relative flex items-center justify-between gap-4 overflow-hidden rounded-3xl border p-5 text-left transition-colors ${
                                selected
                                  ? 'border-[#FF4D2E] ring-2 ring-[#FF4D2E]/40'
                                  : 'border-white/[0.08] hover:border-white/[0.22]'
                              }`}
                              style={{
                                backgroundImage: `radial-gradient(circle at 95% 0%, ${theme.softGlow} 0%, transparent 64%), linear-gradient(160deg, ${theme.deepBg} 0%, #0E0F14 100%)`,
                              }}
                            >
                              <div className="min-w-0">
                                <div className="flex items-baseline gap-2.5">
                                  <span
                                    className="font-display text-3xl leading-none font-extrabold tracking-wider"
                                    style={{ color: theme.accent }}
                                  >
                                    {item.monogram}
                                  </span>
                                  <span className="font-mono-tabular text-xs text-[#9B9CA6]">
                                    {item.years}
                                  </span>
                                </div>
                                <p className="mt-1.5 truncate text-sm font-bold text-[#F5F2EB]">
                                  {item.shortName}
                                </p>
                                <p className={`mt-0.5 truncate text-xs ${compat.color}`}>
                                  {compat.text}
                                </p>
                              </div>
                              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/[0.07]">
                                <FamilyGlyph
                                  family={item.family}
                                  color={selected ? '#FF4D2E' : theme.accent}
                                  className="h-5 w-5"
                                />
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </section>
                  );
                })
              : CONSOLE_FAMILIES.filter((f) =>
                  filteredConsoles.some((c) => c.family === f.id)
                ).map((family) => {
                  const items = filteredConsoles.filter((c) => c.family === family.id);
                  const theme = FAMILY_VISUAL_THEME[family.id];
                  return (
                    <section key={family.id} className="space-y-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                        <div className="flex items-center gap-3">
                          <span
                            className="flex h-9 w-9 items-center justify-center rounded-2xl"
                            style={{ backgroundColor: `${theme.accent}22` }}
                          >
                            <FamilyGlyph
                              family={family.id}
                              color={theme.accent}
                              className="h-4.5 w-4.5"
                            />
                          </span>
                          <h2
                            className="font-display text-3xl font-extrabold tracking-wide"
                            style={{ color: theme.accent }}
                          >
                            {family.label}
                          </h2>
                        </div>
                        <span className="text-xs text-[#9B9CA6]">
                          {language === 'es' ? family.taglineEs : family.taglineEn}
                        </span>
                      </div>
                      <div className="space-y-2.5">
                        {items.map((item) => {
                          const selected = item.id === selectedConsole.id;
                          const compat = getCompatibilityLabel(item);
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => setSelectedConsoleId(item.id)}
                              className={`evo-panel flex w-full items-center justify-between gap-4 rounded-2xl px-5 py-4 text-left transition-colors ${
                                selected
                                  ? 'border-[#FF4D2E] bg-[#1B1618] ring-1 ring-[#FF4D2E]/50'
                                  : 'hover:border-white/[0.18] hover:bg-[#191B23]'
                              }`}
                            >
                              <div className="flex min-w-0 items-center gap-4">
                                <span
                                  className="font-display w-16 shrink-0 text-2xl font-extrabold"
                                  style={{ color: theme.accent }}
                                >
                                  {item.monogram}
                                </span>
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-bold text-[#F5F2EB]">
                                    {item.name}
                                  </p>
                                  <p className="font-mono-tabular text-xs text-[#9B9CA6]">
                                    {item.years} · {formatGeneration(item.generation)}
                                  </p>
                                </div>
                              </div>
                              <span className={`shrink-0 text-xs font-semibold ${compat.color}`}>
                                {compat.text}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </section>
                  );
                })}
          </div>

          {/* Right Sticky Museum Specification Dossier */}
          <aside
            className="evo-panel-strong relative self-start overflow-hidden rounded-[28px] p-7 xl:sticky xl:top-24"
            style={{
              backgroundImage: `radial-gradient(ellipse 90% 60% at 92% 0%, ${selectedTheme.softGlow} 0%, transparent 65%), linear-gradient(170deg, ${selectedTheme.deepBg} 0%, #0E0F14 100%)`,
            }}
          >
            <div aria-hidden="true" className="evo-dot-grid pointer-events-none absolute inset-0 opacity-45" />

            <div className="relative z-10">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span
                    className="font-mono-tabular inline-flex rounded-full px-3 py-1 text-[10px] font-bold tracking-[0.14em] uppercase"
                    style={{
                      backgroundColor: `${selectedTheme.accent}22`,
                      color: selectedTheme.accent,
                    }}
                  >
                    {selectedConsole.familyLabel} · {formatGeneration(selectedConsole.generation)}
                  </span>
                  <h2 className="font-display mt-3 text-5xl leading-[0.88] font-extrabold text-[#F5F2EB]">
                    {selectedConsole.shortName}
                  </h2>
                  <p className="mt-1.5 text-xs text-[#B8BAC4]">{selectedConsole.name}</p>
                </div>
                <div
                  className="flex h-16 w-16 shrink-0 items-center justify-center rounded-3xl border"
                  style={{
                    borderColor: `${selectedTheme.accent}45`,
                    backgroundColor: `${selectedTheme.accent}18`,
                  }}
                >
                  <FamilyGlyph
                    family={selectedConsole.family}
                    color={selectedTheme.accent}
                    className="h-8 w-8"
                  />
                </div>
              </div>

              <dl className="mt-6 grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-2xl bg-black/35 p-4">
                  <dt className="text-[#9B9CA6]">{language === 'es' ? 'Período' : 'Era'}</dt>
                  <dd className="font-mono-tabular mt-1 text-base font-bold text-[#F5F2EB]">
                    {selectedConsole.years}
                  </dd>
                </div>
                <div className="rounded-2xl bg-black/35 p-4">
                  <dt className="text-[#9B9CA6]">
                    {selectedAreDemoOnly
                      ? language === 'es'
                        ? 'Títulos demo'
                        : 'Demo titles'
                      : language === 'es'
                      ? 'Títulos'
                      : 'Titles'}
                  </dt>
                  <dd className="font-mono-tabular mt-1 text-base font-bold text-[#FF4D2E]">
                    {selectedGamesCount}
                  </dd>
                </div>
                <div className="col-span-2 rounded-2xl bg-black/35 p-4">
                  <dt className="text-[#9B9CA6]">
                    {language === 'es'
                      ? 'Compatibilidad / Disponibilidad'
                      : 'Compatibility / Availability'}
                  </dt>
                  <dd className={`mt-1 text-sm font-bold ${selectedCompat.color}`}>
                    {selectedCompat.text}
                  </dd>
                </div>
              </dl>

              <p className="mt-5 text-xs leading-relaxed text-[#D6D3CB]">
                {language === 'es'
                  ? selectedConsole.statusNoteEs
                  : selectedConsole.statusNoteEn}
              </p>

              <div className="mt-5 rounded-2xl bg-black/45 p-4 ring-1 ring-inset ring-white/[0.08]">
                <p className="flex items-center gap-2 text-xs font-medium text-[#9B9CA6]">
                  <Cpu className="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />
                  <span>
                    {language === 'es' ? 'Emulador asociado' : 'Associated emulator'}
                  </span>
                </p>
                <p className="mt-1.5 text-sm font-bold text-[#F5F2EB]">
                  {selectedEmulator ? selectedEmulator.name : dict.consoles.noEmulator}
                </p>
                {selectedEmulator && (
                  <p className="font-mono-tabular mt-1 text-xs text-[#9B9CA6]">
                    {selectedRuntime?.installed
                      ? `${language === 'es' ? 'Detectado' : 'Detected'} · ${selectedRuntime.detectedVersion || 'OK'}`
                      : selectedEmulator.integrationMethod}
                  </p>
                )}
              </div>

              <div className="mt-6 flex flex-col gap-2.5">
                {selectedGamesCount > 0 && (
                  <ConsoleButton
                    variant="primary"
                    size="lg"
                    onClick={() => onViewPlatformGames(selectedConsole.id)}
                    className="w-full"
                  >
                    <span>{dict.consoles.viewGames}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </ConsoleButton>
                )}
                {selectedEmulator && (
                  <ConsoleButton
                    variant="secondary"
                    size="lg"
                    onClick={() => onOpenEmulator(selectedEmulator.id)}
                    className="w-full"
                  >
                    <SlidersHorizontal className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
                    <span>{dict.consoles.openEmulator}</span>
                  </ConsoleButton>
                )}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
