import { useEffect, useMemo, useState } from 'react';
import { FileTerminal, RotateCcw, Save, Search, ShieldAlert, X } from 'lucide-react';
import { EmulatorConfig, Language, VideoBackend } from '../types/evo';
import { EmulatorRuntimeStatus } from '../types/platform';
import { EMULATORS, EMULATORS_BY_ID } from '../data/emulators';
import { CONSOLES_BY_ID } from '../data/consoles';
import { Dictionary } from '../data/i18n';

interface EmulatorsViewProps {
  emulatorConfigs: Record<string, EmulatorConfig>;
  emulatorStatuses: EmulatorRuntimeStatus[];
  initialEmulatorId: string | null;
  language: Language;
  dict: Dictionary;
  onSaveConfig: (emulatorId: string, config: EmulatorConfig) => void;
}

type RuntimeStateKind = 'INSTALADO' | 'DISPONIBLE' | 'NO INSTALADO' | 'NO VERIFICADO';

export function EmulatorsView({
  emulatorConfigs,
  emulatorStatuses,
  initialEmulatorId,
  language,
  dict,
  onSaveConfig,
}: EmulatorsViewProps) {
  const statusById = useMemo(
    () => Object.fromEntries(emulatorStatuses.map((s) => [s.emulatorId, s])),
    [emulatorStatuses]
  );

  const [query, setQuery] = useState('');
  const [stateFilter, setStateFilter] = useState<'all' | RuntimeStateKind>('all');
  const [selectedId, setSelectedId] = useState<string>(initialEmulatorId || EMULATORS[0].id);
  const [draft, setDraft] = useState<EmulatorConfig>(
    () => emulatorConfigs[initialEmulatorId || EMULATORS[0].id] || EMULATORS[0].defaultConfig
  );
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (initialEmulatorId && EMULATORS_BY_ID[initialEmulatorId]) {
      setSelectedId(initialEmulatorId);
    }
  }, [initialEmulatorId]);

  useEffect(() => {
    const info = EMULATORS_BY_ID[selectedId] || EMULATORS[0];
    setDraft({ ...(emulatorConfigs[selectedId] || info.defaultConfig) });
    setSavedNotice(false);
  }, [selectedId, emulatorConfigs]);

  const classifyEmulator = (emuId: string, fallbackStatus: string): RuntimeStateKind => {
    const rt = statusById[emuId];
    if (rt?.installed) return 'INSTALADO';
    if (fallbackStatus === 'experimental') return 'NO VERIFICADO';
    if (fallbackStatus === 'planned_flatpak') return 'DISPONIBLE';
    return 'NO INSTALADO';
  };

  const stateLabel = (kind: RuntimeStateKind) => {
    if (language === 'en') {
      if (kind === 'INSTALADO') return 'INSTALLED';
      if (kind === 'DISPONIBLE') return 'AVAILABLE';
      if (kind === 'NO VERIFICADO') return 'UNVERIFIED';
      return 'NOT INSTALLED';
    }
    return kind;
  };

  const stateColor = (kind: RuntimeStateKind) => {
    if (kind === 'INSTALADO') return 'text-[#0EA5FF]';
    if (kind === 'DISPONIBLE') return 'text-[#F5E100]';
    if (kind === 'NO VERIFICADO') return 'text-[#9CA3AF]';
    return 'text-red-300';
  };

  const counts = useMemo(() => {
    const res = {
      INSTALADO: 0,
      DISPONIBLE: 0,
      'NO INSTALADO': 0,
      'NO VERIFICADO': 0,
    };
    for (const emu of EMULATORS) {
      res[classifyEmulator(emu.id, emu.status)] += 1;
    }
    return res;
  }, [statusById]);

  const filteredEmulators = useMemo(() => {
    const q = query.trim().toLowerCase();
    return EMULATORS.filter((emu) => {
      const kind = classifyEmulator(emu.id, emu.status);
      if (stateFilter !== 'all' && kind !== stateFilter) return false;
      if (!q) return true;
      const platNames = emu.supportedPlatforms
        .map((id) => CONSOLES_BY_ID[id]?.shortName || id)
        .join(' ')
        .toLowerCase();
      return (
        emu.name.toLowerCase().includes(q) ||
        emu.integrationMethod.toLowerCase().includes(q) ||
        platNames.includes(q)
      );
    });
  }, [query, stateFilter, statusById]);

  const selected = EMULATORS_BY_ID[selectedId] || filteredEmulators[0] || EMULATORS[0];
  const selectedRuntime = statusById[selected.id];
  const selectedKind = classifyEmulator(selected.id, selected.status);

  const handleSave = () => {
    onSaveConfig(selected.id, draft);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2600);
  };

  const handleReset = () => {
    const defaults = { ...selected.defaultConfig };
    setDraft(defaults);
    onSaveConfig(selected.id, defaults);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2600);
  };

  return (
    <div className="evo-view-enter evo-ambient-top">
      <div className="mx-auto max-w-[2040px] space-y-8 px-4 py-8 sm:px-6 lg:px-10 2xl:px-14">
        <header className="space-y-2">
          <h1 className="font-display text-5xl font-extrabold tracking-tight text-[#F4F4F6] sm:text-6xl">
            {dict.emulators.title}
          </h1>
          <p className="max-w-3xl text-sm text-[#8C93A3]">
            {dict.emulators.subtitle} {dict.emulators.disclaimer}
          </p>
        </header>

        {/* Honest 4-state availability bar */}
        <section className="grid grid-cols-2 divide-x divide-white/[0.07] border-y border-white/[0.07] md:grid-cols-4">
          {(
            [
              ['INSTALADO', counts.INSTALADO, 'text-[#0EA5FF]'],
              ['DISPONIBLE', counts.DISPONIBLE, 'text-[#F5E100]'],
              ['NO INSTALADO', counts['NO INSTALADO'], 'text-red-300'],
              ['NO VERIFICADO', counts['NO VERIFICADO'], 'text-[#9CA3AF]'],
            ] as const
          ).map(([kind, count, color]) => {
            const active = stateFilter === kind;
            return (
              <button
                key={kind}
                type="button"
                onClick={() => setStateFilter((prev) => (prev === kind ? 'all' : kind))}
                className={`px-4 py-5 text-left transition-colors ${
                  active ? 'bg-white/[0.05]' : 'hover:bg-white/[0.025]'
                }`}
              >
                <p className="text-xs font-semibold tracking-[0.06em] text-[#9CA3AF]">
                  {stateLabel(kind)}
                </p>
                <p className={`font-display mt-1 text-4xl font-bold tabular-nums ${color}`}>
                  {count}
                </p>
              </button>
            );
          })}
        </section>

        {/* Search & Filter Row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative min-w-[240px] flex-1 max-w-md">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8C93A3]"
              aria-hidden="true"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                language === 'es'
                  ? 'Buscar emulador, sistema o Flatpak…'
                  : 'Search emulator, system, or Flatpak…'
              }
              className="h-11 w-full bg-[#0C0E13] pr-9 pl-10 text-sm text-[#F4F4F6] placeholder-[#8C93A3] ring-1 ring-inset ring-white/[0.08] focus:ring-[#F5E100] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label={language === 'es' ? 'Limpiar búsqueda' : 'Clear search'}
                className="absolute top-1/2 right-3 -translate-y-1/2 text-[#8C93A3] hover:text-[#F4F4F6]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          {stateFilter !== 'all' && (
            <button
              type="button"
              onClick={() => setStateFilter('all')}
              className="h-10 bg-white/[0.06] px-4 text-xs font-semibold text-[#F4F4F6] hover:bg-white/[0.12]"
            >
              {dict.library.resetFilters}
            </button>
          )}
        </div>

        {/* Split Administration Center */}
        <div className="grid gap-8 xl:grid-cols-[0.95fr_1.05fr]">
          {/* Left Emulator Catalog */}
          <div className="divide-y divide-white/[0.06] border-t border-white/[0.07]">
            {filteredEmulators.length === 0 ? (
              <div className="bg-[#0C0E13] px-6 py-14 text-center text-xs text-[#8C93A3]">
                {dict.library.emptyTitle}
              </div>
            ) : (
              filteredEmulators.map((emu) => {
                const isSelected = emu.id === selected.id;
                const kind = classifyEmulator(emu.id, emu.status);
                const rt = statusById[emu.id];
                return (
                  <button
                    key={emu.id}
                    type="button"
                    onClick={() => setSelectedId(emu.id)}
                    className={`flex w-full items-center justify-between gap-4 px-4 py-4 text-left transition-colors ${
                      isSelected ? 'bg-[#141824]' : 'hover:bg-white/[0.025]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-baseline gap-2.5">
                        <span
                          className={`font-display text-2xl font-bold tracking-wide ${
                            isSelected ? 'text-[#F5E100]' : 'text-[#F4F4F6]'
                          }`}
                        >
                          {emu.name}
                        </span>
                        <span className="font-mono-tabular text-xs text-[#8C93A3]">
                          {rt?.detectedVersion || emu.plannedVersion}
                        </span>
                      </div>
                      <p className="mt-1 truncate text-xs text-[#9CA3AF]">
                        {emu.supportedPlatforms
                          .slice(0, 4)
                          .map((id) => CONSOLES_BY_ID[id]?.shortName || id.toUpperCase())
                          .join(', ')}
                        {emu.supportedPlatforms.length > 4
                          ? ` +${emu.supportedPlatforms.length - 4}`
                          : ''}
                      </p>
                    </div>
                    <span
                      className={`font-mono-tabular shrink-0 text-xs font-semibold ${stateColor(kind)}`}
                    >
                      {stateLabel(kind)}
                    </span>
                  </button>
                );
              })
            )}
          </div>

          {/* Right Configuration & Diagnostics Inspector */}
          <section className="self-start bg-[#0C0E13] p-6 sm:p-8 xl:sticky xl:top-24">
            <div className="border-b border-white/[0.08] pb-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono-tabular text-xs font-medium text-[#0EA5FF]">
                  {selected.integrationMethod}
                </span>
                <span className={`font-mono-tabular text-xs font-bold ${stateColor(selectedKind)}`}>
                  {stateLabel(selectedKind)}
                </span>
              </div>
              <h2 className="font-display mt-2 text-5xl font-extrabold tracking-tight text-[#F4F4F6]">
                {selected.name}
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-[#D1D5DB]">
                {language === 'es' ? selected.compatibilityEs : selected.compatibilityEn}
              </p>

              {/* Runtime Executable & Dependency Details */}
              <div className="mt-4 grid gap-3 bg-[#070709]/85 p-4 text-xs sm:grid-cols-2">
                <div>
                  <p className="flex items-center gap-1.5 text-xs text-[#8C93A3]">
                    <FileTerminal className="h-3.5 w-3.5 text-[#0EA5FF]" aria-hidden="true" />
                    <span>{language === 'es' ? 'Ruta de ejecutable' : 'Executable path'}</span>
                  </p>
                  <p className="font-mono-tabular mt-1 truncate text-[#E5E7EB]">
                    {selectedRuntime?.executablePath ||
                      (language === 'es' ? 'No detectado (modo DEMO)' : 'Not detected (DEMO mode)')}
                  </p>
                </div>
                <div>
                  <p className="flex items-center gap-1.5 text-xs text-[#8C93A3]">
                    <ShieldAlert className="h-3.5 w-3.5 text-[#F5E100]" aria-hidden="true" />
                    <span>{language === 'es' ? 'Dependencias' : 'Dependencies'}</span>
                  </p>
                  <p className="mt-1 text-[#D1D5DB]">
                    {selected.defaultConfig.videoBackend} · SDL2/SDL3 ·{' '}
                    {selected.supportedPlatforms.length}{' '}
                    {language === 'es' ? 'plataformas' : 'platforms'}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 space-y-6">
              {/* Video */}
              <div className="space-y-4">
                <p className="text-xs font-semibold tracking-[0.06em] text-[#F5E100]">
                  {language === 'es' ? 'Vídeo y renderizado' : 'Video & rendering'}
                </p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="space-y-1.5 text-xs">
                    <span className="block text-[#8C93A3]">{dict.emulators.backend}</span>
                    <select
                      value={draft.videoBackend}
                      onChange={(e) =>
                        setDraft((d) => ({ ...d, videoBackend: e.target.value as VideoBackend }))
                      }
                      className="h-10 w-full bg-[#070709] px-3 text-sm text-[#F4F4F6] ring-1 ring-inset ring-white/[0.09] focus:ring-[#F5E100] focus:outline-none"
                    >
                      <option value="Vulkan">Vulkan</option>
                      <option value="OpenGL">OpenGL</option>
                      <option value="Software">Software</option>
                    </select>
                  </label>

                  <label className="space-y-1.5 text-xs">
                    <span className="block text-[#8C93A3]">{dict.emulators.resolution}</span>
                    <input
                      type="text"
                      value={draft.internalResolution}
                      onChange={(e) =>
                        setDraft((d) => ({ ...d, internalResolution: e.target.value }))
                      }
                      className="h-10 w-full bg-[#070709] px-3 text-sm text-[#F4F4F6] ring-1 ring-inset ring-white/[0.09] focus:ring-[#F5E100] focus:outline-none"
                    />
                  </label>

                  <label className="space-y-1.5 text-xs">
                    <span className="block text-[#8C93A3]">{dict.emulators.shader}</span>
                    <input
                      type="text"
                      value={draft.shaderPreset}
                      onChange={(e) => setDraft((d) => ({ ...d, shaderPreset: e.target.value }))}
                      className="h-10 w-full bg-[#070709] px-3 text-sm text-[#F4F4F6] ring-1 ring-inset ring-white/[0.09] focus:ring-[#F5E100] focus:outline-none"
                    />
                  </label>

                  <label className="space-y-1.5 text-xs">
                    <span className="block text-[#8C93A3]">{dict.emulators.frameLimit}</span>
                    <input
                      type="number"
                      min={30}
                      max={240}
                      step={10}
                      value={draft.frameLimit}
                      onChange={(e) =>
                        setDraft((d) => ({ ...d, frameLimit: Number(e.target.value) || 60 }))
                      }
                      className="font-mono-tabular h-10 w-full bg-[#070709] px-3 text-sm text-[#F4F4F6] ring-1 ring-inset ring-white/[0.09] focus:ring-[#F5E100] focus:outline-none"
                    />
                  </label>
                </div>

                <div className="divide-y divide-white/[0.06] border-y border-white/[0.06]">
                  <ConsoleSwitchRow
                    label={dict.emulators.vsync}
                    checked={draft.vsync}
                    onToggle={() => setDraft((d) => ({ ...d, vsync: !d.vsync }))}
                  />
                  <ConsoleSwitchRow
                    label={dict.emulators.integerScaling}
                    checked={draft.integerScaling}
                    onToggle={() => setDraft((d) => ({ ...d, integerScaling: !d.integerScaling }))}
                  />
                </div>
              </div>

              {/* Audio, Input & Saves */}
              <div className="space-y-4">
                <p className="text-xs font-semibold tracking-[0.06em] text-[#0EA5FF]">
                  {language === 'es' ? 'Audio, entrada y rutas' : 'Audio, input & paths'}
                </p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="space-y-1.5 text-xs">
                    <span className="block text-[#8C93A3]">{dict.emulators.controllerPreset}</span>
                    <select
                      value={draft.controllerProfile}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          controllerProfile: e.target.value as 'xbox' | 'playstation' | 'auto',
                        }))
                      }
                      className="h-10 w-full bg-[#070709] px-3 text-sm text-[#F4F4F6] ring-1 ring-inset ring-white/[0.09] focus:ring-[#F5E100] focus:outline-none"
                    >
                      <option value="auto">Auto (SDL)</option>
                      <option value="xbox">Xbox Layout</option>
                      <option value="playstation">PlayStation Layout</option>
                    </select>
                  </label>

                  <label className="space-y-1.5 text-xs">
                    <span className="block text-[#8C93A3]">{dict.emulators.audioLatency}</span>
                    <input
                      type="number"
                      min={8}
                      max={128}
                      step={4}
                      value={draft.audioLatencyMs}
                      onChange={(e) =>
                        setDraft((d) => ({ ...d, audioLatencyMs: Number(e.target.value) || 32 }))
                      }
                      className="font-mono-tabular h-10 w-full bg-[#070709] px-3 text-sm text-[#F4F4F6] ring-1 ring-inset ring-white/[0.09] focus:ring-[#F5E100] focus:outline-none"
                    />
                  </label>
                </div>

                <label className="block space-y-1.5 text-xs">
                  <span className="block text-[#8C93A3]">{dict.emulators.savesPath}</span>
                  <input
                    type="text"
                    value={draft.savesPath}
                    onChange={(e) => setDraft((d) => ({ ...d, savesPath: e.target.value }))}
                    className="font-mono-tabular h-10 w-full bg-[#070709] px-3 text-xs text-[#F4F4F6] ring-1 ring-inset ring-white/[0.09] focus:ring-[#F5E100] focus:outline-none"
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-3 border-t border-white/[0.08] pt-5">
                <button
                  type="button"
                  onClick={handleSave}
                  className="flex h-11 items-center gap-2 bg-[#F5E100] px-6 text-xs font-bold tracking-wide text-[#070709] transition-all hover:brightness-105 active:scale-[0.98]"
                >
                  <Save className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{dict.emulators.saveConfig}</span>
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  className="flex h-11 items-center gap-2 bg-white/[0.05] px-5 text-xs font-semibold text-[#D1D5DB] transition-colors hover:bg-white/[0.1]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{dict.emulators.resetConfig}</span>
                </button>
                {savedNotice && (
                  <span className="text-xs font-semibold text-[#0EA5FF]">
                    {dict.emulators.savedFeedback}
                  </span>
                )}
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

function ConsoleSwitchRow({
  label,
  checked,
  onToggle,
}: {
  label: string;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onToggle}
      className="flex w-full items-center justify-between gap-4 py-3 text-left text-xs text-[#D1D5DB] transition-colors hover:text-[#F4F4F6]"
    >
      <span>{label}</span>
      <span
        aria-hidden="true"
        className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${
          checked ? 'bg-[#F5E100]' : 'bg-white/15'
        }`}
      >
        <span
          className={`absolute top-0.5 h-4 w-4 rounded-full transition-transform ${
            checked ? 'translate-x-4 bg-[#070709]' : 'translate-x-0.5 bg-[#D1D5DB]'
          }`}
        />
      </span>
    </button>
  );
}
