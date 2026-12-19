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
    { id: 'emulators', label: settings.language === 'es' ? 'Emuladores' : 'Emulators', icon: SlidersHorizontal },
    { id: 'system', label: dict.settings.categories.system, icon: Cpu },
    { id: 'updates', label: dict.settings.categories.updates, icon: DownloadCloud },
    { id: 'backup', label: settings.language === 'es' ? 'Copias de seguridad' : 'Backups', icon: ArchiveRestore },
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
    <div className="evo-view-enter evo-ambient-top">
      <div className="mx-auto max-w-[2040px] space-y-8 px-4 py-8 sm:px-6 lg:px-10 2xl:px-14">
        <div className="border-b border-white/[0.07] pb-6">
          <h1 className="font-display text-5xl font-extrabold tracking-tight text-[#F4F4F6] sm:text-6xl">
            {dict.settings.title}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#8C93A3]">{dict.settings.subtitle}</p>
        </div>

        <div className="grid gap-10 lg:grid-cols-[270px_1fr]">
          {/* Console Settings Rail */}
          <nav
            aria-label={dict.settings.title}
            className="no-scrollbar flex flex-row gap-1 overflow-x-auto lg:flex-col lg:self-start"
          >
            {categories.map((cat) => {
              const Icon = cat.icon;
              const active = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`flex items-center gap-3.5 px-4 py-3.5 text-left text-sm transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#141824] font-semibold text-[#F5E100]'
                      : 'text-[#9CA3AF] hover:bg-white/[0.03] hover:text-[#F4F4F6]'
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${active ? 'text-[#F5E100]' : 'text-[#8C93A3]'}`}
                    aria-hidden="true"
                  />
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Active Console Settings Panel */}
          <section className="max-w-3xl">
            {category === 'profile' && (
              <div className="space-y-6">
                <h2 className="font-display text-4xl font-bold text-[#F4F4F6]">
                  {settings.language === 'es' ? 'Perfil' : 'Profile'}
                </h2>
                <div className="space-y-5 border-y border-white/[0.07] py-6">
                  <label className="block space-y-2 text-xs">
                    <span className="text-[#8C93A3]">
                      {settings.language === 'es' ? 'Nombre visible del jugador' : 'Display name'}
                    </span>
                    <input
                      type="text"
                      value={settings.profileName}
                      maxLength={24}
                      onChange={(e) =>
                        onUpdateSettings({ profileName: e.target.value || 'Jugador EVO' })
                      }
                      className="h-11 w-full bg-[#0C0E13] px-4 text-sm font-semibold text-[#F4F4F6] ring-1 ring-inset ring-white/[0.09] focus:ring-[#F5E100] focus:outline-none"
                    />
                  </label>
                  <dl className="grid grid-cols-2 gap-4 pt-2 text-xs">
                    <div className="bg-[#0C0E13] p-5">
                      <dt className="text-[#9CA3AF]">
                        {settings.language === 'es' ? 'Favoritos guardados' : 'Saved favorites'}
                      </dt>
                      <dd className="font-display mt-1 text-3xl font-bold text-[#F5E100] tabular-nums">
                        {fullState.favoriteIds.length}
                      </dd>
                    </div>
                    <div className="bg-[#0C0E13] p-5">
                      <dt className="text-[#9CA3AF]">
                        {settings.language === 'es' ? 'Juegos recientes' : 'Recent games'}
                      </dt>
                      <dd className="font-display mt-1 text-3xl font-bold text-[#0EA5FF] tabular-nums">
                        {fullState.recentGameIds.length}
                      </dd>
                    </div>
                  </dl>
                </div>
              </div>
            )}

            {category === 'language' && (
              <div className="space-y-6">
                <h2 className="font-display text-4xl font-bold text-[#F4F4F6]">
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
                        className={`evo-tile p-6 text-left ${
                          active
                            ? 'bg-[#141824] ring-2 ring-inset ring-[#F5E100]'
                            : 'bg-[#0C0E13] ring-1 ring-inset ring-white/[0.06] hover:bg-[#121620]'
                        }`}
                      >
                        <p
                          className={`font-display text-3xl font-bold ${
                            active ? 'text-[#F5E100]' : 'text-[#F4F4F6]'
                          }`}
                        >
                          {label}
                        </p>
                        <p className="mt-1.5 text-xs text-[#8C93A3]">{desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {category === 'display' && (
              <div className="space-y-6">
                <h2 className="font-display text-4xl font-bold text-[#F4F4F6]">
                  {dict.settings.categories.display}
                </h2>

                <div className="divide-y divide-white/[0.07] border-y border-white/[0.07]">
                  <div className="flex flex-col justify-between gap-3 py-5 sm:flex-row sm:items-center">
                    <span className="text-sm text-[#D1D5DB]">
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
                      className="font-mono-tabular h-10 bg-[#0C0E13] px-4 text-sm text-[#F4F4F6] ring-1 ring-inset ring-white/[0.09] focus:ring-[#F5E100] focus:outline-none"
                    >
                      <option value="1920x1080">1920 × 1080 (Full HD)</option>
                      <option value="2560x1440">2560 × 1440 (QHD)</option>
                      <option value="3840x2160">3840 × 2160 (4K TV)</option>
                    </select>
                  </div>

                  <div className="flex flex-col justify-between gap-3 py-5 sm:flex-row sm:items-center">
                    <span className="text-sm text-[#D1D5DB]">
                      {settings.language === 'es' ? 'Escala de interfaz' : 'Interface scale'}
                    </span>
                    <div className="flex gap-1.5 bg-[#0C0E13] p-1 ring-1 ring-inset ring-white/[0.08]">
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
                          className={`px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                            settings.displayScale === val
                              ? 'bg-[#F5E100] text-[#070709]'
                              : 'text-[#9CA3AF] hover:text-[#F4F4F6]'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <SettingSwitchRow
                    label={
                      settings.language === 'es'
                        ? 'Reducir animaciones y transiciones'
                        : 'Reduce animations and transitions'
                    }
                    checked={settings.reduceMotion}
                    onToggle={() => onUpdateSettings({ reduceMotion: !settings.reduceMotion })}
                  />

                  <SettingSwitchRow
                    label={
                      settings.language === 'es'
                        ? 'Mostrar avisos de datos de demostración'
                        : 'Show demo data notices'
                    }
                    checked={settings.showDemoMarkers}
                    onToggle={() =>
                      onUpdateSettings({ showDemoMarkers: !settings.showDemoMarkers })
                    }
                  />
                </div>
              </div>
            )}

            {category === 'sound' && (
              <div className="space-y-6">
                <h2 className="font-display text-4xl font-bold text-[#F4F4F6]">
                  {dict.settings.categories.sound}
                </h2>

                <div className="divide-y divide-white/[0.07] border-y border-white/[0.07]">
                  <SettingSwitchRow
                    label={
                      settings.language === 'es'
                        ? 'Activar sonidos sutiles de navegación'
                        : 'Enable subtle navigation sounds'
                    }
                    checked={settings.uiSoundsEnabled}
                    onToggle={() =>
                      onUpdateSettings({ uiSoundsEnabled: !settings.uiSoundsEnabled })
                    }
                  />

                  <div className="space-y-3 py-5">
                    <div className="flex justify-between text-sm">
                      <span className="text-[#D1D5DB]">
                        {settings.language === 'es' ? 'Volumen de interfaz' : 'UI sound volume'}
                      </span>
                      <span className="font-mono-tabular font-semibold text-[#F5E100]">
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
                </div>

                <button
                  type="button"
                  onClick={() => playUiSound('confirm', true, settings.uiVolume)}
                  className="bg-white/[0.07] px-5 py-2.5 text-xs font-semibold text-[#F4F4F6] transition-colors hover:bg-[#F5E100] hover:text-[#070709]"
                >
                  {settings.language === 'es' ? 'Probar sonido' : 'Test sound'}
                </button>
              </div>
            )}

            {category === 'controllers' && (
              <div className="space-y-6">
                <h2 className="font-display text-4xl font-bold text-[#F4F4F6]">
                  {dict.settings.categories.controllers}
                </h2>

                <div className="bg-[#0C0E13] p-6 ring-1 ring-inset ring-white/[0.07]">
                  <p className="text-xs font-medium text-[#8C93A3]">
                    {settings.language === 'es'
                      ? 'Mandos detectados vía navegador (Gamepad API · previo a SDL)'
                      : 'Controllers detected via browser (Gamepad API · pre-SDL)'}
                  </p>
                  {gamepads.length === 0 ? (
                    <p className="mt-2.5 text-sm text-[#D1D5DB]">
                      {dict.controls.noGamepad} —{' '}
                      {settings.language === 'es'
                        ? 'Conecta un mando Xbox o PlayStation y pulsa cualquier botón.'
                        : 'Connect an Xbox or PlayStation controller and press any button.'}
                    </p>
                  ) : (
                    <ul className="mt-3 divide-y divide-white/[0.06] text-xs">
                      {gamepads.map((pad) => (
                        <li
                          key={pad.index}
                          className="flex flex-wrap items-center justify-between gap-2 py-3"
                        >
                          <span className="font-semibold text-[#0EA5FF]">{pad.id}</span>
                          <span className="font-mono-tabular text-[#9CA3AF]">
                            {pad.detectedType.toUpperCase()} · {pad.buttonsCount} btns ·{' '}
                            {pad.axesCount} axes
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="divide-y divide-white/[0.07] border-y border-white/[0.07]">
                  <div className="flex flex-col justify-between gap-3 py-5 sm:flex-row sm:items-center">
                    <span className="text-sm text-[#D1D5DB]">
                      {settings.language === 'es'
                        ? 'Iconografía de botones'
                        : 'Button glyph layout'}
                    </span>
                    <div className="flex gap-1.5 bg-[#0C0E13] p-1 ring-1 ring-inset ring-white/[0.08]">
                      <button
                        type="button"
                        onClick={() => onUpdateSettings({ controllerLayout: 'xbox' })}
                        className={`px-3.5 py-2 text-xs font-semibold transition-colors ${
                          settings.controllerLayout === 'xbox'
                            ? 'bg-[#F5E100] text-[#070709]'
                            : 'text-[#9CA3AF] hover:text-[#F4F4F6]'
                        }`}
                      >
                        Xbox (A / B)
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateSettings({ controllerLayout: 'playstation' })}
                        className={`px-3.5 py-2 text-xs font-semibold transition-colors ${
                          settings.controllerLayout === 'playstation'
                            ? 'bg-[#F5E100] text-[#070709]'
                            : 'text-[#9CA3AF] hover:text-[#F4F4F6]'
                        }`}
                      >
                        PlayStation (✕ / ◯)
                      </button>
                    </div>
                  </div>

                  <div className="space-y-3 py-5">
                    <div className="flex justify-between text-sm">
                      <span className="text-[#D1D5DB]">
                        {settings.language === 'es' ? 'Zona muerta del stick' : 'Stick deadzone'}
                      </span>
                      <span className="font-mono-tabular font-semibold text-[#F5E100]">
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

                  <div className="flex flex-col justify-between gap-3 py-5 sm:flex-row sm:items-center">
                    <span className="text-sm text-[#D1D5DB]">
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
                      className="font-mono-tabular h-10 bg-[#0C0E13] px-4 text-sm text-[#F4F4F6] ring-1 ring-inset ring-white/[0.09] focus:ring-[#F5E100] focus:outline-none"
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
                <h2 className="font-display text-4xl font-bold text-[#F4F4F6]">
                  {dict.settings.categories.library}
                </h2>

                <div className="space-y-5 border-y border-white/[0.07] py-6">
                  <label className="block space-y-2 text-xs">
                    <span className="text-[#8C93A3]">
                      {settings.language === 'es'
                        ? 'Carpeta raíz (Linux objetivo)'
                        : 'Root folder (target Linux)'}
                    </span>
                    <input
                      type="text"
                      value={settings.libraryRootPath}
                      onChange={(e) => onUpdateSettings({ libraryRootPath: e.target.value })}
                      className="font-mono-tabular h-10 w-full bg-[#0C0E13] px-3.5 text-xs text-[#F4F4F6] ring-1 ring-inset ring-white/[0.09] focus:ring-[#F5E100] focus:outline-none"
                    />
                  </label>

                  <label className="block space-y-2 text-xs">
                    <span className="text-[#8C93A3]">ROMs / ISOs</span>
                    <input
                      type="text"
                      value={settings.romsPath}
                      onChange={(e) => onUpdateSettings({ romsPath: e.target.value })}
                      className="font-mono-tabular h-10 w-full bg-[#0C0E13] px-3.5 text-xs text-[#F4F4F6] ring-1 ring-inset ring-white/[0.09] focus:ring-[#F5E100] focus:outline-none"
                    />
                  </label>

                  <label className="block space-y-2 text-xs">
                    <span className="text-[#8C93A3]">
                      {settings.language === 'es' ? 'Partidas guardadas' : 'Save data directory'}
                    </span>
                    <input
                      type="text"
                      value={settings.savesPath}
                      onChange={(e) => onUpdateSettings({ savesPath: e.target.value })}
                      className="font-mono-tabular h-10 w-full bg-[#0C0E13] px-3.5 text-xs text-[#F4F4F6] ring-1 ring-inset ring-white/[0.09] focus:ring-[#F5E100] focus:outline-none"
                    />
                  </label>
                </div>

                <SettingSwitchRow
                  label={
                    settings.language === 'es'
                      ? 'Ocultar títulos demo marcados como no instalados'
                      : 'Hide demo titles marked as not installed'
                  }
                  checked={settings.hideUninstalledDemo}
                  onToggle={() =>
                    onUpdateSettings({ hideUninstalledDemo: !settings.hideUninstalledDemo })
                  }
                />
              </div>
            )}

            {category === 'emulators' && (
              <div className="space-y-6">
                <h2 className="font-display text-4xl font-bold text-[#F4F4F6]">
                  {settings.language === 'es' ? 'Emuladores' : 'Emulators'}
                </h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="bg-[#0C0E13] p-5">
                    <p className="text-xs text-[#9CA3AF]">
                      {settings.language === 'es' ? 'Registrados en catálogo' : 'Registered in catalog'}
                    </p>
                    <p className="font-display mt-1 text-4xl font-bold text-[#F4F4F6] tabular-nums">
                      {EMULATORS.length}
                    </p>
                  </div>
                  <div className="bg-[#0C0E13] p-5">
                    <p className="text-xs text-[#9CA3AF]">
                      {settings.language === 'es' ? 'Detectados instalados' : 'Detected installed'}
                    </p>
                    <p className="font-display mt-1 text-4xl font-bold text-[#0EA5FF] tabular-nums">
                      {installedEmuCount}
                    </p>
                  </div>
                </div>
                <p className="text-xs leading-relaxed text-[#9CA3AF]">
                  {settings.language === 'es'
                    ? 'Cada emulador mantiene sus plantillas de vídeo, shaders, latencia de audio y rutas en el Centro de Emuladores.'
                    : 'Each emulator keeps its video, shader, audio latency, and path templates inside the Emulators Center.'}
                </p>
                <button
                  type="button"
                  onClick={onOpenEmulators}
                  className="flex h-12 items-center gap-2 bg-[#F5E100] px-6 text-xs font-bold text-[#070709] transition-all hover:brightness-105"
                >
                  <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {settings.language === 'es'
                      ? 'Abrir centro de emuladores'
                      : 'Open emulators center'}
                  </span>
                </button>
              </div>
            )}

            {category === 'system' && (
              <div className="space-y-7">
                <h2 className="font-display text-4xl font-bold text-[#F4F4F6]">
                  {dict.settings.categories.system}
                </h2>

                <dl className="divide-y divide-white/[0.06] border-y border-white/[0.07] text-sm">
                  <div className="flex justify-between py-3.5">
                    <dt className="text-[#9CA3AF]">
                      {settings.language === 'es' ? 'Producto' : 'Product'}
                    </dt>
                    <dd className="font-semibold text-[#F5E100]">EVO CONSOLE OS</dd>
                  </div>
                  <div className="flex justify-between py-3.5">
                    <dt className="text-[#9CA3AF]">
                      {settings.language === 'es' ? 'Lanzador' : 'Launcher'}
                    </dt>
                    <dd className="font-mono-tabular text-[#F4F4F6]">EVO Launcher 0.1.0</dd>
                  </div>
                  <div className="flex justify-between py-3.5">
                    <dt className="text-[#9CA3AF]">
                      {settings.language === 'es' ? 'Base Linux objetivo' : 'Target OS Base'}
                    </dt>
                    <dd className="text-[#E5E7EB]">Fedora Atomic / Bazzite</dd>
                  </div>
                  <div className="flex justify-between py-3.5">
                    <dt className="text-[#9CA3AF]">
                      {settings.language === 'es' ? 'Modo de plataforma' : 'Platform Mode'}
                    </dt>
                    <dd className="font-mono-tabular font-semibold text-[#F5E100]">
                      {connection.mode.toUpperCase()}
                    </dd>
                  </div>
                  <div className="flex justify-between py-3.5">
                    <dt className="text-[#9CA3AF]">
                      {settings.language === 'es' ? 'Estado de conexión' : 'Connection State'}
                    </dt>
                    <dd
                      className={`font-mono-tabular font-semibold ${
                        connection.status === 'CONNECTED'
                          ? 'text-[#0EA5FF]'
                          : connection.status === 'ERROR'
                          ? 'text-red-400'
                          : connection.status === 'CONNECTING'
                          ? 'text-[#F5E100]'
                          : 'text-[#E5E7EB]'
                      }`}
                    >
                      {connection.status}
                    </dd>
                  </div>
                </dl>

                {/* Platform Mode & Local Daemon */}
                <div className="space-y-5 bg-[#0C0E13] p-6 ring-1 ring-inset ring-white/[0.07]">
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <span className="text-xs font-medium text-[#9CA3AF]">
                      {settings.language === 'es' ? 'Modo de plataforma' : 'Platform mode'}
                    </span>
                    <div className="flex gap-1.5 bg-[#070709] p-1">
                      <button
                        type="button"
                        onClick={() => onUpdateSettings({ platformMode: 'demo' })}
                        className={`px-4 py-2 text-xs font-semibold transition-colors ${
                          settings.platformMode === 'demo'
                            ? 'bg-[#F5E100] text-[#070709]'
                            : 'text-[#9CA3AF] hover:text-[#F4F4F6]'
                        }`}
                      >
                        DEMO
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateSettings({ platformMode: 'linux' })}
                        className={`px-4 py-2 text-xs font-semibold transition-colors ${
                          settings.platformMode === 'linux'
                            ? 'bg-[#0EA5FF] text-[#070709]'
                            : 'text-[#9CA3AF] hover:text-[#F4F4F6]'
                        }`}
                      >
                        LINUX (API local)
                      </button>
                    </div>
                  </div>

                  {settings.platformMode === 'linux' && (
                    <label className="block space-y-1.5 text-xs">
                      <span className="text-[#8C93A3]">
                        {settings.language === 'es'
                          ? 'Endpoint HTTP del daemon local'
                          : 'Local daemon HTTP endpoint'}
                      </span>
                      <input
                        type="text"
                        value={settings.linuxServiceUrl}
                        onChange={(e) => onUpdateSettings({ linuxServiceUrl: e.target.value })}
                        className="font-mono-tabular h-10 w-full bg-[#070709] px-3.5 text-xs text-[#F4F4F6] ring-1 ring-inset ring-white/[0.09] focus:ring-[#0EA5FF] focus:outline-none"
                      />
                    </label>
                  )}

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => void onConnectPlatform()}
                      disabled={connection.status === 'CONNECTING'}
                      className="bg-[#0EA5FF] px-5 py-2.5 text-xs font-bold text-[#070709] transition-all hover:brightness-105 disabled:opacity-60"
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
                      <button
                        type="button"
                        onClick={onDisconnectPlatform}
                        className="bg-white/[0.06] px-5 py-2.5 text-xs font-semibold text-[#D1D5DB] hover:bg-white/[0.11]"
                      >
                        {settings.language === 'es' ? 'Desconectar' : 'Disconnect'}
                      </button>
                    )}
                  </div>

                  {connection.errorMessage && (
                    <p className="bg-red-500/[0.1] px-4 py-3 text-xs text-red-200 ring-1 ring-inset ring-red-500/35">
                      {connection.errorMessage}
                    </p>
                  )}

                  <div className="border-t border-white/[0.07] pt-4">
                    <p className="mb-3 text-xs font-medium text-[#9CA3AF]">
                      {settings.language === 'es'
                        ? 'Capacidades activas en el entorno actual'
                        : 'Active capabilities in current runtime'}
                    </p>
                    <div className="grid grid-cols-2 gap-x-6 gap-y-2.5 text-xs sm:grid-cols-3">
                      {Object.entries(capabilities).map(([key, enabled]) => (
                        <div key={key} className="flex justify-between gap-2">
                          <span className="truncate text-[#9CA3AF]">{key}</span>
                          <span
                            className={`font-mono-tabular font-semibold ${
                              enabled ? 'text-[#0EA5FF]' : 'text-[#8C93A3]'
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
                <h2 className="font-display text-4xl font-bold text-[#F4F4F6]">
                  {dict.settings.categories.updates}
                </h2>

                <p className="max-w-xl text-sm leading-relaxed text-[#C9CED8]">
                  {settings.language === 'es'
                    ? 'En la versión Linux definitiva, EVO gestionará actualizaciones atómicas mediante rpm-ostree / bootc. En este entorno web no existe un servidor de actualizaciones conectado.'
                    : 'In the full Linux build, EVO will manage atomic updates via rpm-ostree / bootc. No update server is connected in this web build.'}
                </p>

                <div className="border-y border-white/[0.07] py-5">
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <span className="text-sm text-[#D1D5DB]">
                      {settings.language === 'es' ? 'Canal previsto' : 'Planned channel'}
                    </span>
                    <select
                      value={settings.updateChannel}
                      onChange={(e) =>
                        onUpdateSettings({
                          updateChannel: e.target.value as EvoSettings['updateChannel'],
                        })
                      }
                      className="h-10 bg-[#0C0E13] px-4 text-sm text-[#F4F4F6] ring-1 ring-inset ring-white/[0.09] focus:ring-[#F5E100] focus:outline-none"
                    >
                      <option value="stable">Stable</option>
                      <option value="beta">Beta</option>
                      <option value="nightly">Nightly</option>
                    </select>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={onCheckUpdatesDemo}
                    className="bg-[#F5E100] px-6 py-2.5 text-xs font-bold text-[#070709] transition-all hover:brightness-105"
                  >
                    {settings.language === 'es'
                      ? 'Registrar comprobación demo'
                      : 'Record demo check'}
                  </button>
                  <span className="font-mono-tabular text-xs text-[#8C93A3]">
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
                <h2 className="font-display text-4xl font-bold text-[#F4F4F6]">
                  {settings.language === 'es' ? 'Copias de seguridad' : 'Backups'}
                </h2>
                <p className="max-w-xl text-sm leading-relaxed text-[#C9CED8]">
                  {settings.language === 'es'
                    ? 'Exporta o restaura tus preferencias locales (favoritos, plantillas de emuladores, perfil de rendimiento y configuración). Los archivos físicos de partidas requieren el daemon Linux.'
                    : 'Export or restore your local preferences (favorites, emulator templates, performance profile, and settings). Physical save files require the Linux daemon.'}
                </p>

                <div className="flex flex-wrap gap-3 border-y border-white/[0.07] py-6">
                  <button
                    type="button"
                    onClick={handleExportBackup}
                    className="flex h-11 items-center gap-2 bg-[#F5E100] px-6 text-xs font-bold text-[#070709] transition-all hover:brightness-105"
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {settings.language === 'es' ? 'Exportar copia JSON' : 'Export JSON backup'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex h-11 items-center gap-2 bg-white/[0.07] px-6 text-xs font-semibold text-[#F4F4F6] transition-colors hover:bg-white/[0.13]"
                  >
                    <Upload className="h-4 w-4 text-[#0EA5FF]" aria-hidden="true" />
                    <span>
                      {settings.language === 'es' ? 'Importar copia JSON' : 'Import JSON backup'}
                    </span>
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/json"
                    className="hidden"
                    onChange={handleImportFile}
                  />
                </div>

                {backupFeedback && (
                  <p className="text-xs font-semibold text-[#0EA5FF]">{backupFeedback}</p>
                )}

                <button
                  type="button"
                  onClick={handleResetClick}
                  className={`flex h-11 items-center gap-2 px-5 text-xs font-semibold transition-colors ${
                    confirmReset
                      ? 'bg-red-500/20 text-red-300 ring-1 ring-inset ring-red-500/60'
                      : 'bg-white/[0.05] text-[#D1D5DB] hover:bg-red-500/15 hover:text-red-300'
                  }`}
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{confirmReset ? dict.settings.resetConfirm : dict.settings.resetAll}</span>
                </button>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

function SettingSwitchRow({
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
      className="flex w-full items-center justify-between gap-4 py-5 text-left text-sm text-[#D1D5DB] transition-colors hover:text-[#F4F4F6]"
    >
      <span>{label}</span>
      <span
        aria-hidden="true"
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
          checked ? 'bg-[#F5E100]' : 'bg-white/15'
        }`}
      >
        <span
          className={`absolute top-1 h-4 w-4 rounded-full transition-transform ${
            checked ? 'translate-x-6 bg-[#070709]' : 'translate-x-1 bg-[#D1D5DB]'
          }`}
        />
      </span>
    </button>
  );
}
