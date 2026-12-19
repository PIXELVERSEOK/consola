import {
  BrowserHardwareProbe,
  PerformanceProfileId,
  PerformanceProfileState,
} from './evo';

export type PlatformMode = 'demo' | 'linux';

export type ConnectionStatus = 'DISCONNECTED' | 'CONNECTING' | 'CONNECTED' | 'ERROR';

export interface PlatformCapabilities {
  hardwareSensors: boolean;
  powerProfiles: boolean;
  emulatorDetection: boolean;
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

export interface SystemStatusResult {
  mode: PlatformMode;
  connection: PlatformConnectionState;
  capabilities: PlatformCapabilities;
  installedEmulatorCount: number | null;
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
  available: boolean;
  resolvedPath: string | null;
  emulatorId: string | null;
  reason: string;
}

export type LaunchErrorCode =
  | 'GAME_NOT_FOUND'
  | 'LINUX_MODE_REQUIRED'
  | 'DAEMON_DISCONNECTED'
  | 'GAME_UNAVAILABLE'
  | 'EMULATOR_NOT_ASSIGNED'
  | 'EMULATOR_NOT_INSTALLED'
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
      emulatorId: string;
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
 * Central platform contract decoupling EVO Launcher UI from runtime backends.
 * Implementations: DemoPlatformAdapter (browser demo) and LinuxPlatformAdapter (future local HTTP daemon).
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
  checkGameAvailability(gameId: string): Promise<GameAvailabilityResult>;
  launchGame(request: GameLaunchRequest): Promise<GameLaunchResult>;
  getPerformanceProfile(): Promise<PerformanceProfileState>;
  setPerformanceProfile(next: PerformanceProfileState): Promise<PerformanceProfileResult>;
}
