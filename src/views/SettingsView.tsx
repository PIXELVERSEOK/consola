import { ChangeEvent, useEffect, useRef, useState } from 'react';
import {
  ArchiveRestore,
  Cpu,
  Download,
  DownloadCloud,
  FolderOpen,
  Gamepad2,
  Globe,
  Monitor,
  RotateCcw,
  SlidersHorizontal,
  Upload,
  User,
  Volume2,
} from 'lucide-react';
import {
  ConnectedGamepadInfo,
  EvoPersistedState,
  EvoSettings,
} from '../types/evo';
import {
  EmulatorRuntimeStatus,
  PlatformCapabilities,
  PlatformConnectionState,
} from '../types/platform';
import { EMULATORS } from '../data/emulators';
import { Dictionary } from '../data/i18n';
import { playUiSound } from '../services/sound';
import {
  ConsoleButton,
  ConsolePageHeader,
  ConsoleSwitch,
  EVO_INPUT_CLASS,
  EVO_SELECT_CLASS,
} from '../components/ConsolePrimitives';

export type SettingsCategoryId =
  | 'profile'
  | 'display'
  | 'sound'
  | 'controllers'
  | 'language'
  | 'library'
  | 'emulators'
  | 'system'
  | 'updates'
  | 'backup';

interface SettingsViewProps {
  settings: EvoSettings;
  fullState: EvoPersistedState;
  emulatorStatuses: EmulatorRuntimeStatus[];
  initialCategory?: SettingsCategoryId;
  gamepads: ConnectedGamepadInfo[];
  connection: PlatformConnectionState;
  capabilities: PlatformCapabilities;
  lastUpdateCheckIso: string | null;
  dict: Dictionary;
  onUpdateSettings: (patch: Partial<EvoSettings>) => void;
  onConnectPlatform: () => Promise<PlatformConnectionState>;
  onDisconnectPlatform: () => void;
  onOpenEmulators: () => void;
  onRestoreBackup: (next: EvoPersistedState) => void;
  onCheckUpdatesDemo: () => void;
  onResetAll: () => void;
}

export function SettingsView({
  settings,
  fullState,
  emulatorStatuses,
  initialCategory = 'language',
  gamepads,
  connection,
  capabilities,
  lastUpdateCheckIso,
  dict,
  onUpdateSettings,
  onConnectPlatform,
  onDisconnectPlatform,
  onOpenEmulators,
  onRestoreBackup,
  onCheckUpdatesDemo,
  onResetAll,
}: SettingsViewProps) {
  const [category, setCategory] = useState<SettingsCategoryId>(initialCategory);
  const [confirmReset, setConfirmReset] = useState(false);
  const [backupFeedback, setBackupFeedback] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setCategory(initialCategory);
  }, [initialCategory]);

  const categories: { id: SettingsCategoryId; label: string; icon: typeof Globe }[] = [
    { id: 'profile', label: settings.language === 'es' ? 'Perfil' : 'Profile', icon: User },
    { id: 'display', label: dict.settings.categories.display, icon: Monitor },
    { id: 'sound', label: dict.settings.categories.sound, icon: Volume2 },
    { id: 'controllers', label: dict.settings.categories.controllers, icon: Gamepad2 },
    { id: 'language', label: dict.settings.categories.language, icon: Globe },
    { id: 'library', label: dict.settings.categories.library, icon: FolderOpen },
    {
      id: 'emulators',
      label: settings.language === 'es' ? 'Emuladores' : 'Emulators',
      icon: SlidersHorizontal,
    },
    { id: 'system', label: dict.settings.categories.system, icon: Cpu },
    { id: 'updates', label: dict.settings.categories.updates, icon: DownloadCloud },
    {
      id: 'backup',
      label: settings.language === 'es' ? 'Copias de seguridad' : 'Backups',
      icon: ArchiveRestore,
    },
  ];

  const installedEmuCount = emulatorStatuses.filter((e) => e.installed).length;

  const handleResetClick = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      window.setTimeout(() => setConfirmReset(false), 4000);
      return;
    }
    onResetAll();
    setConfirmReset(false);
  };

  const handleExportBackup = () => {
    const payload = {
      schema: 'evo-console-os-backup-v2',
      exportedAtIso: new Date().toISOString(),
      state: fullState,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `evo-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupFeedback(
      settings.language === 'es'
        ? 'Copia de seguridad descargada correctamente.'
        : 'Backup file downloaded successfully.'
    );
  };

  const handleImportFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const candidate = parsed?.state ?? parsed;
        if (!candidate || typeof candidate !== 'object' || !candidate.settings) {
          throw new Error('Invalid format');
        }
        onRestoreBackup({
          ...fullState,
          ...candidate,
          settings: { ...fullState.settings, ...candidate.settings },
        });
        setBackupFeedback(
          settings.language === 'es'
            ? 'Copia restaurada en almacenamiento local.'
            : 'Backup restored to local storage.'
        );
      } catch {
        setBackupFeedback(
          settings.language === 'es'
            ? 'El archivo seleccionado no es una copia válida de EVO.'
            : 'Selected file is not a valid EVO backup.'
        );
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="evo-view-enter">
      <div className="mx-auto max-w-[1960px] space-y-8 px-4 pt-6 pb-12 sm:px-6 lg:px-10 2xl:px-14">
        <ConsolePageHeader
          kicker={settings.language === 'es' ? 'PREFERENCIAS DEL SISTEMA' : 'SYSTEM PREFERENCES'}
          title={dict.settings.title}
          subtitle={dict.settings.subtitle}
        />

        <div className="grid gap-8 lg:grid-cols-[288px_1fr]">
          {/* Soft Floating Category Rail */}
          <nav
            aria-label={dict.settings.title}
            className="no-scrollbar evo-panel flex flex-row gap-1.5 overflow-x-auto rounded-3xl p-2 lg:sticky lg:top-24 lg:flex-col lg:self-start"
          >
            {categories.map((cat) => {
              const Icon = cat.icon;
              const active = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`flex shrink-0 items-center gap-3 rounded-2xl px-4 py-3 text-left text-sm whitespace-nowrap transition-all ${
                    active
                      ? 'bg-[#FF4D2E] font-bold text-[#F5F2EB] shadow-[0_10px_24px_rgba(255,77,46,0.28)]'
                      : 'text-[#9B9CA6] hover:bg-white/[0.06] hover:text-[#F5F2EB]'
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${active ? 'text-[#F5F2EB]' : 'text-[#9B9CA6]'}`}
                    aria-hidden="true"
                  />
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Active Category Canvas */}
          <section className="max-w-3xl">
            {category === 'profile' && (
              <div className="space-y-6">
                <h2 className="font-display text-4xl font-extrabold tracking-wide text-[#F5F2EB]">
                  {settings.language === 'es' ? 'Perfil' : 'Profile'}
                </h2>
                <div className="evo-panel space-y-5 rounded-3xl p-6 sm:p-7">
                  <label className="block space-y-2 text-xs">
                    <span className="pl-1 text-[#9B9CA6]">
                      {settings.language === 'es' ? 'Nombre visible del jugador' : 'Display name'}
                    </span>
                    <input
                      type="text"
                      value={settings.profileName}
                      maxLength={24}
                      onChange={(e) =>
                        onUpdateSettings({ profileName: e.target.value || 'Jugador EVO' })
                      }
                      className={`${EVO_INPUT_CLASS} w-full font-semibold`}
                    />
                  </label>
                  <dl className="grid grid-cols-2 gap-4 pt-1 text-xs">
                    <div className="rounded-2xl bg-black/35 p-5 ring-1 ring-inset ring-white/[0.07]">
                      <dt className="text-[#9B9CA6]">
                        {settings.language === 'es' ? 'Favoritos guardados' : 'Saved favorites'}
                      </dt>
                      <dd className="font-display mt-1 text-5xl leading-none font-extrabold text-[#FF4D2E] tabular-nums">
                        {fullState.favoriteIds.length}
                      </dd>
                    </div>
                    <div className="rounded-2xl bg-black/35 p-5 ring-1 ring-inset ring-white/[0.07]">
                      <dt className="text-[#9B9CA6]">
                        {settings.language === 'es' ? 'Juegos recientes' : 'Recent games'}
                      </dt>
                      <dd className="font-display mt-1 text-5xl leading-none font-extrabold text-[#2DD4BF] tabular-nums">
                        {fullState.recentGameIds.length}
                      </dd>
                    </div>
                  </dl>
                </div>
              </div>
            )}

            {category === 'language' && (
              <div className="space-y-6">
                <h2 className="font-display text-4xl font-extrabold tracking-wide text-[#F5F2EB]">
                  {dict.settings.categories.language}
                </h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  {(
                    [
                      ['es', 'Español', 'Idioma predeterminado del sistema'],
                      ['en', 'English', 'International console interface'],
                    ] as const
                  ).map(([code, label, desc]) => {
                    const active = settings.language === code;
                    return (
                      <button
                        key={code}
                        type="button"
                        onClick={() => onUpdateSettings({ language: code })}
                        className={`evo-tile rounded-3xl border p-6 text-left transition-all ${
                          active
                            ? 'border-[#FF4D2E] bg-[#1C1618] ring-2 ring-[#FF4D2E]/35'
                            : 'border-white/[0.08] bg-[#13141B] hover:border-white/[0.2]'
                        }`}
                      >
                        <p
                          className={`font-display text-4xl leading-none font-extrabold ${
                            active ? 'text-[#FF4D2E]' : 'text-[#F5F2EB]'
                          }`}
                        >
                          {label}
                        </p>
                        <p className="mt-2 text-xs text-[#9B9CA6]">{desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {category === 'display' && (
              <div className="space-y-6">
                <h2 className="font-display text-4xl font-extrabold tracking-wide text-[#F5F2EB]">
                  {dict.settings.categories.display}
                </h2>

                <div className="evo-panel divide-y divide-white/[0.07] rounded-3xl p-5 sm:p-6">
                  <div className="flex flex-col justify-between gap-3 pb-5 sm:flex-row sm:items-center">
                    <span className="text-sm font-medium text-[#F5F2EB]">
                      {settings.language === 'es'
                        ? 'Resolución objetivo de salida'
                        : 'Target output resolution'}
                    </span>
                    <select
                      value={settings.referenceResolution}
                      onChange={(e) =>
                        onUpdateSettings({
                          referenceResolution: e.target.value as EvoSettings['referenceResolution'],
                        })
                      }
                      className={`${EVO_SELECT_CLASS} font-mono-tabular`}
                    >
                      <option value="1920x1080">1920 × 1080 (Full HD)</option>
                      <option value="2560x1440">2560 × 1440 (QHD)</option>
                      <option value="3840x2160">3840 × 2160 (4K TV)</option>
                    </select>
                  </div>

                  <div className="flex flex-col justify-between gap-3 pt-5 sm:flex-row sm:items-center">
                    <span className="text-sm font-medium text-[#F5F2EB]">
                      {settings.language === 'es' ? 'Escala de interfaz' : 'Interface scale'}
                    </span>
                    <div className="flex gap-1 rounded-full bg-black/40 p-1">
                      {(
                        [
                          ['compact', 'Compact'],
                          ['standard', 'Standard'],
                          ['tv', 'TV (10-ft)'],
                        ] as const
                      ).map(([val, label]) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => onUpdateSettings({ displayScale: val })}
                          className={`rounded-full px-4 py-2 text-xs font-bold whitespace-nowrap transition-colors ${
                            settings.displayScale === val
                              ? 'bg-[#FF4D2E] text-[#F5F2EB]'
                              : 'text-[#9B9CA6] hover:text-[#F5F2EB]'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <ConsoleSwitch
                    label={
                      settings.language === 'es'
                        ? 'Reducir animaciones y transiciones'
                        : 'Reduce animations and transitions'
                    }
                    checked={settings.reduceMotion}
                    onChange={(next) => onUpdateSettings({ reduceMotion: next })}
                  />

                  <ConsoleSwitch
                    label={
                      settings.language === 'es'
                        ? 'Mostrar avisos de datos de demostración'
                        : 'Show demo data notices'
                    }
                    checked={settings.showDemoMarkers}
                    onChange={(next) => onUpdateSettings({ showDemoMarkers: next })}
                  />
                </div>
              </div>
            )}

            {category === 'sound' && (
              <div className="space-y-6">
                <h2 className="font-display text-4xl font-extrabold tracking-wide text-[#F5F2EB]">
                  {dict.settings.categories.sound}
                </h2>

                <ConsoleSwitch
                  label={
                    settings.language === 'es'
                      ? 'Activar sonidos sutiles de navegación'
                      : 'Enable subtle navigation sounds'
                  }
                  checked={settings.uiSoundsEnabled}
                  onChange={(next) => onUpdateSettings({ uiSoundsEnabled: next })}
                />

                <div className="evo-panel space-y-3 rounded-3xl p-6">
                  <div className="flex justify-between text-sm">
                    <span className="font-medium text-[#F5F2EB]">
                      {settings.language === 'es' ? 'Volumen de interfaz' : 'UI sound volume'}
                    </span>
                    <span className="font-mono-tabular font-bold text-[#FF4D2E]">
                      {settings.uiVolume}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={settings.uiVolume}
                    onChange={(e) => onUpdateSettings({ uiVolume: Number(e.target.value) })}
                    className="evo-slider w-full"
                  />
                </div>

                <ConsoleButton
                  variant="secondary"
                  size="md"
                  onClick={() => playUiSound('confirm', true, settings.uiVolume)}
                >
                  {settings.language === 'es' ? 'Probar sonido' : 'Test sound'}
                </ConsoleButton>
              </div>
            )}

            {category === 'controllers' && (
              <div className="space-y-6">
                <h2 className="font-display text-4xl font-extrabold tracking-wide text-[#F5F2EB]">
                  {dict.settings.categories.controllers}
                </h2>

                <div className="evo-panel rounded-3xl p-6">
                  <p className="font-mono-tabular text-[10px] font-bold tracking-[0.14em] text-[#9B9CA6] uppercase">
                    {settings.language === 'es'
                      ? 'Mandos detectados vía navegador (Gamepad API · previo a SDL)'
                      : 'Controllers detected via browser (Gamepad API · pre-SDL)'}
                  </p>
                  {gamepads.length === 0 ? (
                    <p className="mt-3 text-sm text-[#D6D3CB]">
                      {dict.controls.noGamepad} —{' '}
                      {settings.language === 'es'
                        ? 'Conecta un mando Xbox o PlayStation y pulsa cualquier botón.'
                        : 'Connect an Xbox or PlayStation controller and press any button.'}
                    </p>
                  ) : (
                    <ul className="mt-4 space-y-2 text-xs">
                      {gamepads.map((pad) => (
                        <li
                          key={pad.index}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-black/35 px-4 py-3"
                        >
                          <span className="font-bold text-[#2DD4BF]">{pad.id}</span>
                          <span className="font-mono-tabular text-[#9B9CA6]">
                            {pad.detectedType.toUpperCase()} · {pad.buttonsCount} btns ·{' '}
                            {pad.axesCount} axes
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="evo-panel divide-y divide-white/[0.07] rounded-3xl p-5 sm:p-6">
                  <div className="flex flex-col justify-between gap-3 pb-5 sm:flex-row sm:items-center">
                    <span className="text-sm font-medium text-[#F5F2EB]">
                      {settings.language === 'es'
                        ? 'Iconografía de botones'
                        : 'Button glyph layout'}
                    </span>
                    <div className="flex gap-1 rounded-full bg-black/40 p-1">
                      <button
                        type="button"
                        onClick={() => onUpdateSettings({ controllerLayout: 'xbox' })}
                        className={`rounded-full px-4 py-2 text-xs font-bold transition-colors ${
                          settings.controllerLayout === 'xbox'
                            ? 'bg-[#FF4D2E] text-[#F5F2EB]'
                            : 'text-[#9B9CA6] hover:text-[#F5F2EB]'
                        }`}
                      >
                        Xbox (A / B)
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateSettings({ controllerLayout: 'playstation' })}
                        className={`rounded-full px-4 py-2 text-xs font-bold transition-colors ${
                          settings.controllerLayout === 'playstation'
                            ? 'bg-[#FF4D2E] text-[#F5F2EB]'
                            : 'text-[#9B9CA6] hover:text-[#F5F2EB]'
                        }`}
                      >
                        PlayStation (✕ / ◯)
                      </button>
                    </div>
                  </div>

                  <div className="space-y-3 py-5">
                    <div className="flex justify-between text-sm">
                      <span className="font-medium text-[#F5F2EB]">
                        {settings.language === 'es' ? 'Zona muerta del stick' : 'Stick deadzone'}
                      </span>
                      <span className="font-mono-tabular font-bold text-[#FF4D2E]">
                        {settings.controllerDeadzone}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={5}
                      max={40}
                      value={settings.controllerDeadzone}
                      onChange={(e) =>
                        onUpdateSettings({ controllerDeadzone: Number(e.target.value) })
                      }
                      className="evo-slider w-full"
                    />
                  </div>

                  <div className="flex flex-col justify-between gap-3 pt-5 sm:flex-row sm:items-center">
                    <span className="text-sm font-medium text-[#F5F2EB]">
                      {settings.language === 'es'
                        ? 'Tecla de acceso al Menú Rápido EVO'
                        : 'EVO Quick Menu hotkey'}
                    </span>
                    <select
                      value={settings.quickMenuKey}
                      onChange={(e) =>
                        onUpdateSettings({
                          quickMenuKey: e.target.value as EvoSettings['quickMenuKey'],
                        })
                      }
                      className={`${EVO_SELECT_CLASS} font-mono-tabular`}
                    >
                      <option value="F1">F1</option>
                      <option value="F2">F2</option>
                      <option value="m">M</option>
                      <option value="Backquote">` (Backquote)</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {category === 'library' && (
              <div className="space-y-6">
                <h2 className="font-display text-4xl font-extrabold tracking-wide text-[#F5F2EB]">
                  {dict.settings.categories.library}
                </h2>

                <div className="evo-panel space-y-5 rounded-3xl p-6">
                  <label className="block space-y-2 text-xs">
                    <span className="pl-1 text-[#9B9CA6]">
                      {settings.language === 'es'
                        ? 'Carpeta raíz (Linux objetivo)'
                        : 'Root folder (target Linux)'}
                    </span>
                    <input
                      type="text"
                      value={settings.libraryRootPath}
                      onChange={(e) => onUpdateSettings({ libraryRootPath: e.target.value })}
                      className={`${EVO_INPUT_CLASS} font-mono-tabular w-full text-xs`}
                    />
                  </label>

                  <label className="block space-y-2 text-xs">
                    <span className="pl-1 text-[#9B9CA6]">ROMs / ISOs</span>
                    <input
                      type="text"
                      value={settings.romsPath}
                      onChange={(e) => onUpdateSettings({ romsPath: e.target.value })}
                      className={`${EVO_INPUT_CLASS} font-mono-tabular w-full text-xs`}
                    />
                  </label>

                  <label className="block space-y-2 text-xs">
                    <span className="pl-1 text-[#9B9CA6]">
                      {settings.language === 'es' ? 'Partidas guardadas' : 'Save data directory'}
                    </span>
                    <input
                      type="text"
                      value={settings.savesPath}
                      onChange={(e) => onUpdateSettings({ savesPath: e.target.value })}
                      className={`${EVO_INPUT_CLASS} font-mono-tabular w-full text-xs`}
                    />
                  </label>
                </div>

                <ConsoleSwitch
                  label={
                    settings.language === 'es'
                      ? 'Ocultar títulos demo marcados como no instalados'
                      : 'Hide demo titles marked as not installed'
                  }
                  checked={settings.hideUninstalledDemo}
                  onChange={(next) => onUpdateSettings({ hideUninstalledDemo: next })}
                />
              </div>
            )}

            {category === 'emulators' && (
              <div className="space-y-6">
                <h2 className="font-display text-4xl font-extrabold tracking-wide text-[#F5F2EB]">
                  {settings.language === 'es' ? 'Emuladores' : 'Emulators'}
                </h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="evo-panel rounded-3xl p-6">
                    <p className="text-xs text-[#9B9CA6]">
                      {settings.language === 'es'
                        ? 'Registrados en catálogo'
                        : 'Registered in catalog'}
                    </p>
                    <p className="font-display mt-1.5 text-5xl leading-none font-extrabold text-[#F5F2EB] tabular-nums">
                      {EMULATORS.length}
                    </p>
                  </div>
                  <div className="evo-panel rounded-3xl p-6">
                    <p className="text-xs text-[#9B9CA6]">
                      {settings.language === 'es' ? 'Detectados instalados' : 'Detected installed'}
                    </p>
                    <p className="font-display mt-1.5 text-5xl leading-none font-extrabold text-[#2DD4BF] tabular-nums">
                      {installedEmuCount}
                    </p>
                  </div>
                </div>
                <p className="text-xs leading-relaxed text-[#9B9CA6]">
                  {settings.language === 'es'
                    ? 'Cada emulador mantiene sus plantillas de vídeo, shaders, latencia de audio y rutas en el Centro de Emuladores.'
                    : 'Each emulator keeps its video, shader, audio latency, and path templates inside the Emulators Center.'}
                </p>
                <ConsoleButton variant="primary" size="lg" onClick={onOpenEmulators}>
                  <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {settings.language === 'es'
                      ? 'Abrir centro de emuladores'
                      : 'Open emulators center'}
                  </span>
                </ConsoleButton>
              </div>
            )}

            {category === 'system' && (
              <div className="space-y-6">
                <h2 className="font-display text-4xl font-extrabold tracking-wide text-[#F5F2EB]">
                  {dict.settings.categories.system}
                </h2>

                <dl className="evo-panel divide-y divide-white/[0.06] rounded-3xl px-6 text-sm">
                  <div className="flex justify-between py-4">
                    <dt className="text-[#9B9CA6]">
                      {settings.language === 'es' ? 'Producto' : 'Product'}
                    </dt>
                    <dd className="font-bold text-[#FF4D2E]">EVO CONSOLE OS</dd>
                  </div>
                  <div className="flex justify-between py-4">
                    <dt className="text-[#9B9CA6]">
                      {settings.language === 'es' ? 'Lanzador' : 'Launcher'}
                    </dt>
                    <dd className="font-mono-tabular text-[#F5F2EB]">EVO Launcher 0.1.0</dd>
                  </div>
                  <div className="flex justify-between py-4">
                    <dt className="text-[#9B9CA6]">
                      {settings.language === 'es' ? 'Base Linux objetivo' : 'Target OS Base'}
                    </dt>
                    <dd className="text-[#D6D3CB]">Fedora Atomic / Bazzite</dd>
                  </div>
                  <div className="flex justify-between py-4">
                    <dt className="text-[#9B9CA6]">
                      {settings.language === 'es' ? 'Modo de plataforma' : 'Platform Mode'}
                    </dt>
                    <dd className="font-mono-tabular font-bold text-[#FBBF24]">
                      {connection.mode.toUpperCase()}
                    </dd>
                  </div>
                  <div className="flex justify-between py-4">
                    <dt className="text-[#9B9CA6]">
                      {settings.language === 'es' ? 'Estado de conexión' : 'Connection State'}
                    </dt>
                    <dd
                      className={`font-mono-tabular font-bold ${
                        connection.status === 'CONNECTED'
                          ? 'text-[#2DD4BF]'
                          : connection.status === 'ERROR'
                          ? 'text-red-400'
                          : connection.status === 'CONNECTING'
                          ? 'text-[#FBBF24]'
                          : 'text-[#F5F2EB]'
                      }`}
                    >
                      {connection.status}
                    </dd>
                  </div>
                </dl>

                {/* Platform Mode & Local Daemon */}
                <div className="evo-panel space-y-5 rounded-3xl p-6">
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <span className="text-xs font-semibold text-[#9B9CA6]">
                      {settings.language === 'es' ? 'Modo de plataforma' : 'Platform mode'}
                    </span>
                    <div className="flex gap-1 rounded-full bg-black/40 p-1">
                      <button
                        type="button"
                        onClick={() => onUpdateSettings({ platformMode: 'demo' })}
                        className={`rounded-full px-4 py-2 text-xs font-bold transition-colors ${
                          settings.platformMode === 'demo'
                            ? 'bg-[#FBBF24] text-[#09090B]'
                            : 'text-[#9B9CA6] hover:text-[#F5F2EB]'
                        }`}
                      >
                        DEMO
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateSettings({ platformMode: 'linux' })}
                        className={`rounded-full px-4 py-2 text-xs font-bold transition-colors ${
                          settings.platformMode === 'linux'
                            ? 'bg-[#2DD4BF] text-[#09090B]'
                            : 'text-[#9B9CA6] hover:text-[#F5F2EB]'
                        }`}
                      >
                        LINUX (API local)
                      </button>
                    </div>
                  </div>

                  {settings.platformMode === 'linux' && (
                    <label className="block space-y-1.5 text-xs">
                      <span className="pl-1 text-[#9B9CA6]">
                        {settings.language === 'es'
                          ? 'Endpoint HTTP del daemon local'
                          : 'Local daemon HTTP endpoint'}
                      </span>
                      <input
                        type="text"
                        value={settings.linuxServiceUrl}
                        onChange={(e) => onUpdateSettings({ linuxServiceUrl: e.target.value })}
                        className={`${EVO_INPUT_CLASS} font-mono-tabular w-full text-xs`}
                      />
                    </label>
                  )}

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => void onConnectPlatform()}
                      disabled={connection.status === 'CONNECTING'}
                      className="inline-flex h-10 items-center justify-center rounded-full bg-[#2DD4BF] px-5 text-xs font-bold text-[#09090B] transition-[filter,opacity] hover:brightness-105 disabled:opacity-60"
                    >
                      {connection.status === 'CONNECTING'
                        ? settings.language === 'es'
                          ? 'Conectando…'
                          : 'Connecting…'
                        : settings.language === 'es'
                        ? 'Probar conexión'
                        : 'Test connection'}
                    </button>
                    {connection.status === 'CONNECTED' && (
                      <ConsoleButton variant="secondary" size="sm" onClick={onDisconnectPlatform}>
                        {settings.language === 'es' ? 'Desconectar' : 'Disconnect'}
                      </ConsoleButton>
                    )}
                  </div>

                  {connection.errorMessage && (
                    <p className="rounded-2xl bg-red-500/[0.12] px-4 py-3 text-xs text-red-200 ring-1 ring-inset ring-red-500/35">
                      {connection.errorMessage}
                    </p>
                  )}

                  <div className="border-t border-white/[0.08] pt-5">
                    <p className="font-mono-tabular mb-3 text-[10px] font-bold tracking-[0.14em] text-[#9B9CA6] uppercase">
                      {settings.language === 'es'
                        ? 'Capacidades activas en el entorno actual'
                        : 'Active capabilities in current runtime'}
                    </p>
                    <div className="grid grid-cols-2 gap-2.5 text-xs sm:grid-cols-3">
                      {Object.entries(capabilities).map(([key, enabled]) => (
                        <div
                          key={key}
                          className="flex items-center justify-between gap-2 rounded-2xl bg-black/35 px-3 py-2"
                        >
                          <span className="truncate text-[#9B9CA6]">{key}</span>
                          <span
                            className={`font-mono-tabular text-[10px] font-bold ${
                              enabled ? 'text-[#2DD4BF]' : 'text-[#7E808C]'
                            }`}
                          >
                            {enabled ? 'ON' : 'OFF'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {category === 'updates' && (
              <div className="space-y-6">
                <h2 className="font-display text-4xl font-extrabold tracking-wide text-[#F5F2EB]">
                  {dict.settings.categories.updates}
                </h2>

                <p className="max-w-xl text-sm leading-relaxed text-[#B8BAC4]">
                  {settings.language === 'es'
                    ? 'En la versión Linux definitiva, EVO gestionará actualizaciones atómicas mediante rpm-ostree / bootc. En este entorno web no existe un servidor de actualizaciones conectado.'
                    : 'In the full Linux build, EVO will manage atomic updates via rpm-ostree / bootc. No update server is connected in this web build.'}
                </p>

                <div className="evo-panel flex flex-col justify-between gap-3 rounded-3xl p-5 sm:flex-row sm:items-center">
                  <span className="text-sm font-medium text-[#F5F2EB]">
                    {settings.language === 'es' ? 'Canal previsto' : 'Planned channel'}
                  </span>
                  <select
                    value={settings.updateChannel}
                    onChange={(e) =>
                      onUpdateSettings({
                        updateChannel: e.target.value as EvoSettings['updateChannel'],
                      })
                    }
                    className={EVO_SELECT_CLASS}
                  >
                    <option value="stable">Stable</option>
                    <option value="beta">Beta</option>
                    <option value="nightly">Nightly</option>
                  </select>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  <ConsoleButton variant="primary" size="md" onClick={onCheckUpdatesDemo}>
                    {settings.language === 'es'
                      ? 'Registrar comprobación demo'
                      : 'Record demo check'}
                  </ConsoleButton>
                  <span className="font-mono-tabular text-xs text-[#9B9CA6]">
                    {lastUpdateCheckIso
                      ? `${settings.language === 'es' ? 'Última:' : 'Last:'} ${new Date(
                          lastUpdateCheckIso
                        ).toLocaleTimeString()}`
                      : settings.language === 'es'
                      ? 'Sin comprobaciones registradas'
                      : 'No checks recorded'}
                  </span>
                </div>
              </div>
            )}

            {category === 'backup' && (
              <div className="space-y-6">
                <h2 className="font-display text-4xl font-extrabold tracking-wide text-[#F5F2EB]">
                  {settings.language === 'es' ? 'Copias de seguridad' : 'Backups'}
                </h2>
                <p className="max-w-xl text-sm leading-relaxed text-[#B8BAC4]">
                  {settings.language === 'es'
                    ? 'Exporta o restaura tus preferencias locales (favoritos, plantillas de emuladores, perfil de rendimiento y configuración). Los archivos físicos de partidas requieren el daemon Linux.'
                    : 'Export or restore your local preferences (favorites, emulator templates, performance profile, and settings). Physical save files require the Linux daemon.'}
                </p>

                <div className="evo-panel flex flex-wrap gap-3 rounded-3xl p-6">
                  <ConsoleButton variant="primary" size="md" onClick={handleExportBackup}>
                    <Download className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {settings.language === 'es' ? 'Exportar copia JSON' : 'Export JSON backup'}
                    </span>
                  </ConsoleButton>

                  <ConsoleButton
                    variant="secondary"
                    size="md"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
                    <span>
                      {settings.language === 'es' ? 'Importar copia JSON' : 'Import JSON backup'}
                    </span>
                  </ConsoleButton>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/json"
                    className="hidden"
                    onChange={handleImportFile}
                  />
                </div>

                {backupFeedback && (
                  <p className="inline-flex rounded-full bg-[#2DD4BF]/14 px-4 py-1.5 text-xs font-bold text-[#2DD4BF]">
                    {backupFeedback}
                  </p>
                )}

                <div>
                  <ConsoleButton
                    variant={confirmReset ? 'danger' : 'secondary'}
                    size="md"
                    onClick={handleResetClick}
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{confirmReset ? dict.settings.resetConfirm : dict.settings.resetAll}</span>
                  </ConsoleButton>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
