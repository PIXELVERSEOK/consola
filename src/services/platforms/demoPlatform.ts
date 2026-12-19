import { CONSOLES_BY_ID } from '../../data/consoles';
import { EMULATORS } from '../../data/emulators';
import { DEMO_GAMES } from '../../data/games';
import { PerformanceProfileState } from '../../types/evo';
import {
  EmulatorRuntimeStatus,
  EvoPlatform,
  GameAvailabilityResult,
  GameLaunchRequest,
  GameLaunchResult,
  HardwareDetectionResult,
  PerformanceProfileResult,
  PlatformCapabilities,
  PlatformConnectionState,
  SystemStatusResult,
} from '../../types/platform';
import { emptyLinuxSensors, probeBrowserHardware } from '../linuxBridge';
import { loadUserPreferences, saveUserPreferences, StorageLike } from '../storage';

const DEMO_CAPABILITIES: PlatformCapabilities = {
  hardwareSensors: false,
  powerProfiles: false,
  emulatorDetection: false,
  gameAvailabilityCheck: false,
  nativeGameLaunch: false,
  saveManagement: false,
  atomicUpdates: false,
};

/**
 * Functional browser-only DEMO adapter.
 * Honestly reports DISCONNECTED from any Linux daemon, exposes only genuine browser
 * hardware fields, and NEVER claims a game launch succeeded without Linux.
 */
export class DemoPlatformAdapter implements EvoPlatform {
  public readonly mode = 'demo' as const;
  private storage?: StorageLike | null;
  private connection: PlatformConnectionState = {
    status: 'DISCONNECTED',
    mode: 'demo',
    endpointUrl: null,
    lastCheckedIso: null,
    errorMessage: null,
    daemonVersion: null,
    osBase: null,
  };

  constructor(storage?: StorageLike | null) {
    this.storage = storage;
  }

  public getConnectionState(): PlatformConnectionState {
    return { ...this.connection };
  }

  public async connect(): Promise<PlatformConnectionState> {
    this.connection = {
      status: 'DISCONNECTED',
      mode: 'demo',
      endpointUrl: null,
      lastCheckedIso: new Date().toISOString(),
      errorMessage: 'Modo DEMO activo: no existe conexión con el servicio Linux local.',
      daemonVersion: null,
      osBase: null,
    };
    return this.getConnectionState();
  }

  public disconnect(): void {
    this.connection = {
      status: 'DISCONNECTED',
      mode: 'demo',
      endpointUrl: null,
      lastCheckedIso: new Date().toISOString(),
      errorMessage: null,
      daemonVersion: null,
      osBase: null,
    };
  }

  public async getCapabilities(): Promise<PlatformCapabilities> {
    return { ...DEMO_CAPABILITIES };
  }

  public async getSystemStatus(): Promise<SystemStatusResult> {
    return {
      mode: 'demo',
      connection: this.getConnectionState(),
      capabilities: { ...DEMO_CAPABILITIES },
      installedEmulatorCount: 0,
      notes: 'Entorno web de demostración. Ningún emulador ni servicio Linux está conectado.',
    };
  }

  public async detectHardware(): Promise<HardwareDetectionResult> {
    return {
      source: 'browser-only',
      browserProbe: probeBrowserHardware(),
      sensors: emptyLinuxSensors(),
      sensorsAvailable: false,
      unavailableReason: 'Sensores térmicos, uso en tiempo real y TDP requieren modo LINUX conectado.',
    };
  }

  public async getInstalledEmulators(): Promise<EmulatorRuntimeStatus[]> {
    return EMULATORS.map((emu) => ({
      emulatorId: emu.id,
      installed: false,
      detectedVersion: null,
      executablePath: null,
      source: 'none',
      reason: 'Modo DEMO: sin acceso al gestor de paquetes Flatpak o sistema Linux.',
    }));
  }

  public async checkGameAvailability(gameId: string): Promise<GameAvailabilityResult> {
    const game = DEMO_GAMES.find((g) => g.id === gameId);
    if (!game) {
      return {
        gameId,
        existsInCatalog: false,
        available: false,
        resolvedPath: null,
        emulatorId: null,
        reason: 'El juego solicitado no existe en el catálogo local.',
      };
    }
    const platform = CONSOLES_BY_ID[game.platformId];
    return {
      gameId: game.id,
      existsInCatalog: true,
      available: false,
      resolvedPath: null,
      emulatorId: platform?.emulatorId ?? null,
      reason: 'Modo DEMO: no hay acceso a archivos ROM/ISO reales en el sistema.',
    };
  }

  public async launchGame(request: GameLaunchRequest): Promise<GameLaunchResult> {
    const game = DEMO_GAMES.find((g) => g.id === request.gameId);
    if (!game) {
      return {
        ok: false,
        launched: false,
        mode: 'demo',
        gameId: request.gameId,
        errorCode: 'GAME_NOT_FOUND',
        message: 'No se encontró el título solicitado en el catálogo.',
        missingRequirements: ['Entrada de juego válida en la biblioteca'],
      };
    }

    const platform = CONSOLES_BY_ID[game.platformId];
    if (!platform?.emulatorId) {
      return {
        ok: false,
        launched: false,
        mode: 'demo',
        gameId: game.id,
        errorCode: 'EMULATOR_NOT_ASSIGNED',
        message: `La plataforma ${platform?.shortName || game.platformId} no tiene un emulador asignado.`,
        missingRequirements: [
          'Emulador compatible asignado a la plataforma',
          'Modo LINUX conectado al servicio local',
        ],
      };
    }

    return {
      ok: false,
      launched: false,
      mode: 'demo',
      gameId: game.id,
      errorCode: 'LINUX_MODE_REQUIRED',
      message:
        'Lanzamiento bloqueado: estás en modo DEMO. EVO Launcher nunca simula un lanzamiento exitoso sin conexión al servicio Linux.',
      missingRequirements: [
        'Cambiar a modo LINUX en Configuración → Sistema',
        'Servicio local EVO Linux activo y conectado',
        `Emulador ${platform.emulatorId} instalado en el sistema`,
        `Archivo de juego disponible para ${game.title}`,
      ],
    };
  }

  public async getPerformanceProfile(): Promise<PerformanceProfileState> {
    return loadUserPreferences(this.storage).performance;
  }

  public async setPerformanceProfile(next: PerformanceProfileState): Promise<PerformanceProfileResult> {
    const prefs = loadUserPreferences(this.storage);
    saveUserPreferences({ ...prefs, performance: next }, this.storage);
    return {
      applied: false,
      persistedLocally: true,
      activeProfile: next.activeProfile,
      state: next,
      message:
        'Perfil guardado como preferencia local. No se aplicó al hardware porque el modo DEMO no controla el sistema Linux.',
      error: null,
    };
  }
}
