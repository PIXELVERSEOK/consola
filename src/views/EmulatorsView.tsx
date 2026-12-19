import { useEffect, useState } from 'react';
import { RotateCcw, Save } from 'lucide-react';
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

export function EmulatorsView({
  emulatorConfigs,
  emulatorStatuses,
  initialEmulatorId,
  language,
  dict,
  onSaveConfig,
}: EmulatorsViewProps) {
  const statusById = Object.fromEntries(emulatorStatuses.map((s) => [s.emulatorId, s]));
  const installedCount = emulatorStatuses.filter((s) => s.installed).length;
  const flatpakCount = EMULATORS.filter((e) => e.status === 'planned_flatpak').length;
  const experimentalCount = EMULATORS.filter((e) => e.status === 'experimental').length;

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

  const selected = EMULATORS_BY_ID[selectedId] || EMULATORS[0];
  const selectedRuntime = statusById[selected.id];

  const getStatusText = (status: string) => {
    if (status === 'planned_flatpak') return dict.emulators.statusPlanned;
    if (status === 'experimental') return dict.emulators.statusExperimental;
    return dict.emulators.statusNotInstalled;
  };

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
      <div className="mx-auto max-w-[1640px] space-y-10 px-5 py-10 sm:px-8 lg:px-14">
        <div className="space-y-2">
          <h1 className="font-display text-5xl font-extrabold tracking-tight text-[#F4F4F6] sm:text-6xl">
            {dict.emulators.title}
          </h1>
          <p className="max-w-3xl text-sm text-[#8C93A3]">
            {dict.emulators.subtitle} {dict.emulators.disclaimer}
          </p>
        </div>

        {/* Summary metrics strip */}
        <div className="grid grid-cols-2 divide-x divide-white/[0.07] border-y border-white/[0.07] md:grid-cols-4">
          <div className="py-5 pr-5">
            <p className="text-xs text-[#8C93A3]">
              {language === 'es' ? 'Registrados' : 'Registered'}
            </p>
            <p className="font-display mt-1 text-4xl font-bold text-[#F4F4F6] tabular-nums">
              {EMULATORS.length}
            </p>
          </div>
          <div className="px-5 py-5">
            <p className="text-xs text-[#8C93A3]">
              {language === 'es' ? 'Instalados reales' : 'Actually installed'}
            </p>
            <p className="font-display mt-1 text-4xl font-bold text-[#0EA5FF] tabular-nums">
              {installedCount}
            </p>
          </div>
          <div className="px-5 py-5">
            <p className="text-xs text-[#8C93A3]">
              {language === 'es' ? 'Previstos Flatpak' : 'Planned Flatpak'}
            </p>
            <p className="font-display mt-1 text-4xl font-bold text-[#F5E100] tabular-nums">
              {flatpakCount}
            </p>
          </div>
          <div className="py-5 pl-5">
            <p className="text-xs text-[#8C93A3]">
              {language === 'es' ? 'Experimentales' : 'Experimental'}
            </p>
            <p className="font-display mt-1 text-4xl font-bold text-[#9CA3AF] tabular-nums">
              {experimentalCount}
            </p>
          </div>
        </div>

        {/* Control Center Split */}
        <div className="grid gap-10 lg:grid-cols-[0.95fr_1.05fr]">
          {/* Left Emulator Roster */}
          <div className="divide-y divide-white/[0.06] border-t border-white/[0.07]">
            {EMULATORS.map((emu) => {
              const isSelected = emu.id === selected.id;
              const isInstalled = Boolean(statusById[emu.id]?.installed);
              return (
                <button
                  key={emu.id}
                  type="button"
                  onClick={() => setSelectedId(emu.id)}
                  className={`flex w-full items-center justify-between gap-4 px-4 py-4 text-left transition-colors ${
                    isSelected
                      ? 'bg-[#141720] text-[#F4F4F6]'
                      : 'text-[#C9CED8] hover:bg-white/[0.025]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-baseline gap-3">
                      <span
                        className={`font-display text-2xl font-bold tracking-wide transition-colors ${
                          isSelected ? 'text-[#F5E100]' : 'text-[#F4F4F6]'
                        }`}
                      >
                        {emu.name}
                      </span>
                      <span className="font-mono-tabular text-[11px] text-[#6E7687]">
                        {emu.plannedVersion}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-xs text-[#8C93A3]">
                      {isInstalled
                        ? `${language === 'es' ? 'Instalado' : 'Installed'} (${statusById[emu.id].source})`
                        : getStatusText(emu.status)}{' '}
                      ·{' '}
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
                    className={`shrink-0 text-xs font-semibold ${
                      isSelected ? 'text-[#F5E100]' : 'text-[#6E7687]'
                    }`}
                  >
                    {dict.emulators.configure}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Right Configuration Inspector */}
          <section className="self-start bg-[#0C0E13] p-7 ring-1 ring-inset ring-white/[0.07] sm:p-9 lg:sticky lg:top-24">
            <div className="border-b border-white/[0.08] pb-6">
              <p className="font-mono-tabular text-xs font-medium text-[#0EA5FF]">
                {selected.integrationMethod}
              </p>
              <div className="mt-1.5 flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-display text-5xl font-extrabold tracking-tight text-[#F4F4F6]">
                  {selected.name}
                </h2>
                <span className="font-mono-tabular text-xs text-[#8C93A3]">
                  {selectedRuntime?.installed
                    ? `${language === 'es' ? 'Detectado' : 'Detected'}: ${selectedRuntime.detectedVersion || 'OK'}`
                    : language === 'es'
                    ? 'No instalado'
                    : 'Not installed'}
                </span>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-[#C9CED8]">
                {language === 'es' ? selected.compatibilityEs : selected.compatibilityEn}
              </p>
              <p className="mt-3 text-xs text-[#8C93A3]">
                <strong className="font-semibold text-[#D1D5DB]">{dict.emulators.platforms}:</strong>{' '}
                {selected.supportedPlatforms
                  .map((id) => CONSOLES_BY_ID[id]?.shortName || id.toUpperCase())
                  .join(' · ')}
              </p>
            </div>

            <div className="mt-7 space-y-7">
              {/* Group 1: Video */}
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

              {/* Group 2: Audio & Input */}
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

              <p className="text-xs leading-relaxed text-[#6E7687]">
                {dict.emulators.noteNotInstalled}
              </p>

              <div className="flex flex-wrap items-center gap-3 border-t border-white/[0.08] pt-5">
                <button
                  type="button"
                  onClick={handleSave}
                  className="flex h-11 items-center gap-2 bg-[#F5E100] px-6 text-xs font-bold tracking-wide text-[#070709] transition-all hover:brightness-105 active:scale-[0.98] whitespace-nowrap shrink-0"
                >
                  <Save className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{dict.emulators.saveConfig}</span>
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  className="flex h-11 items-center gap-2 bg-white/[0.05] px-5 text-xs font-semibold text-[#D1D5DB] transition-colors hover:bg-white/[0.1] whitespace-nowrap shrink-0"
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
