import {
  BrowserHardwareProbe,
  GameAvailabilityState,
  GameInstallState,
  GameItem,
  GameRecordType,
  GameSourceId,
  PerformanceProfileId,
  PerformanceProfileState,
} from './evo';

export type PlatformMode = 'demo' | 'linux';

export type ConnectionStatus = 'DISCONNECTED' | 'CONNECTING' | 'CONNECTED' | 'ERROR';

export interface PlatformCapabilities {
  hardwareSensors: boolean;
  powerProfiles: boolean;
  emulatorDetection: boolean;
  dynamicLibrary: boolean;
  sourceDiscovery: boolean;
  gameAvailabilityCheck: boolean;
  nativeGameLaunch: boolean;
  saveManagement: boolean;
  atomicUpdates: boolean;
}

export interface PlatformConnectionState {
  status: ConnectionStatus;
  mode: PlatformMode;
  endpointUrl: string | null;
  lastCheckedIso: string | null;
  errorMessage: string | null;
  daemonVersion: string | null;
  osBase: string | null;
}

export type GameSourceStatus =
  | 'available'
  | 'unavailable'
  | 'not_detected'
  | 'demo'
  | 'error';

export type GameSourceKind =
  | 'demo'
  | 'pc_launcher'
  | 'native'
  | 'emulator_roms';

export interface GameSourceDescriptor {
  id: GameSourceId;
  label: string;
  kind: GameSourceKind;
  status: GameSourceStatus;
  gameCount: number;
  installedCount: number;
  supportsInstallCheck: boolean;
  supportsLaunch: boolean;
  reason: string;
}

export interface GameLibraryQuery {
  sourceId?: GameSourceId;
  recordType?: GameRecordType;
  platformId?: string;
  installedOnly?: boolean;
  search?: string;
}

export interface GameLibraryResult {
  mode: PlatformMode;
  origin: 'demo-catalog' | 'linux-daemon';
  syncedAtIso: string;
  games: GameItem[];
  sources: GameSourceDescriptor[];
  error: string | null;
}

/**
 * Extension point allowing new game sources (Steam, Heroic, Lutris, native Linux,
 * ROM scanners, or future launchers) to plug into an EvoPlatform without modifying core UI.
 */
export interface GameSourceProvider {
  readonly id: GameSourceId;
  getDescriptor(): Promise<GameSourceDescriptor>;
  listGames(query?: GameLibraryQuery): Promise<GameItem[]>;
}

export interface SystemStatusResult {
  mode: PlatformMode;
  connection: PlatformConnectionState;
  capabilities: PlatformCapabilities;
  installedEmulatorCount: number | null;
  libraryCount: number;
  sourceCount: number;
  notes: string;
}

export interface LinuxTelemetrySensors {
  cpuTempC: number | null;
  gpuTempC: number | null;
  cpuUsagePct: number | null;
  gpuUsagePct: number | null;
  powerTdpWatts: number | null;
  fanRpm: number | null;
}

export interface HardwareDetectionResult {
  source: 'browser-only' | 'linux-daemon';
  browserProbe: BrowserHardwareProbe;
  sensors: LinuxTelemetrySensors;
  sensorsAvailable: boolean;
  unavailableReason: string | null;
}

export interface EmulatorRuntimeStatus {
  emulatorId: string;
  installed: boolean;
  detectedVersion: string | null;
  executablePath: string | null;
  source: 'none' | 'flatpak' | 'system' | 'appimage';
  reason: string;
}

export interface GameAvailabilityResult {
  gameId: string;
  existsInCatalog: boolean;
  recordType: GameRecordType | null;
  sourceId: GameSourceId | null;
  installState: GameInstallState;
  availabilityState: GameAvailabilityState;
  available: boolean;
  resolvedPath: string | null;
  emulatorId: string | null;
  reason: string;
}

export type LaunchErrorCode =
  | 'GAME_NOT_FOUND'
  | 'DEMO_RECORD_NOT_LAUNCHABLE'
  | 'LINUX_MODE_REQUIRED'
  | 'DAEMON_DISCONNECTED'
  | 'GAME_UNAVAILABLE'
  | 'EMULATOR_NOT_ASSIGNED'
  | 'EMULATOR_NOT_INSTALLED'
  | 'OPENER_NOT_FOUND'
  | 'ALREADY_RUNNING'
  | 'INVALID_PATH'
  | 'NETWORK_ERROR'
  | 'INVALID_RESPONSE'
  | 'LAUNCH_REJECTED';

export interface GameLaunchRequest {
  gameId: string;
  fullscreen?: boolean;
  profileOverride?: PerformanceProfileId;
}

export type GameLaunchResult =
  | {
      ok: true;
      launched: true;
      mode: 'linux';
      gameId: string;
      sourceId: GameSourceId;
      emulatorId: string | null;
      command: string;
      pid: number | null;
      startedAtIso: string;
    }
  | {
      ok: false;
      launched: false;
      mode: PlatformMode;
      gameId: string;
      errorCode: LaunchErrorCode;
      message: string;
      missingRequirements: string[];
    };

export interface PerformanceProfileResult {
  applied: boolean;
  persistedLocally: boolean;
  activeProfile: PerformanceProfileId;
  state: PerformanceProfileState;
  message: string;
  error: string | null;
}

/**
 * Central platform contract decoupling EVO Launcher UI from runtime backends and game sources.
 * Implementations:
 * - DemoPlatformAdapter (browser demo catalog)
 * - LinuxPlatformAdapter (local HTTP daemon via linuxBridge)
 */
export interface EvoPlatform {
  readonly mode: PlatformMode;
  getConnectionState(): PlatformConnectionState;
  connect(): Promise<PlatformConnectionState>;
  disconnect(): void;
  getCapabilities(): Promise<PlatformCapabilities>;
  getSystemStatus(): Promise<SystemStatusResult>;
  detectHardware(): Promise<HardwareDetectionResult>;
  getInstalledEmulators(): Promise<EmulatorRuntimeStatus[]>;
  getGameLibrary(query?: GameLibraryQuery): Promise<GameLibraryResult>;
  getGameSources(): Promise<GameSourceDescriptor[]>;
  getGameById(gameId: string): Promise<GameItem | null>;
  registerGameSourceProvider(provider: GameSourceProvider): void;
  checkGameAvailability(gameId: string): Promise<GameAvailabilityResult>;
  launchGame(request: GameLaunchRequest): Promise<GameLaunchResult>;
  getPerformanceProfile(): Promise<PerformanceProfileState>;
  setPerformanceProfile(next: PerformanceProfileState): Promise<PerformanceProfileResult>;
}
