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
  LinuxTelemetrySensors,
  PerformanceProfileResult,
  PlatformCapabilities,
  PlatformConnectionState,
  SystemStatusResult,
} from '../../types/platform';
import {
  emptyLinuxSensors,
  LINUX_DAEMON_ROUTES,
  normalizeLinuxServiceUrl,
  probeBrowserHardware,
} from '../linuxBridge';
import { loadUserPreferences, saveUserPreferences, StorageLike } from '../storage';

const EMPTY_CAPABILITIES: PlatformCapabilities = {
  hardwareSensors: false,
  powerProfiles: false,
  emulatorDetection: false,
  gameAvailabilityCheck: false,
  nativeGameLaunch: false,
  saveManagement: false,
  atomicUpdates: false,
};

export interface LinuxPlatformOptions {
  endpointUrl: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
  storage?: StorageLike | null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function nullableNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function nullableString(value: unknown): string | null {
  return typeof value === 'string' && value.trim().length > 0 ? value : null;
}

/**
 * HTTP client adapter prepared to communicate with a future local EVO Linux daemon.
 * Does NOT pretend the daemon exists; transitions cleanly through
 * DISCONNECTED -> CONNECTING -> CONNECTED | ERROR with real timeout handling.
 */
export class LinuxPlatformAdapter implements EvoPlatform {
  public readonly mode = 'linux' as const;
  private readonly rawEndpointUrl: string;
  private readonly fetchImpl: typeof fetch;
  private readonly timeoutMs: number;
  private readonly storage?: StorageLike | null;
  private connection: PlatformConnectionState;

  constructor(options: LinuxPlatformOptions) {
    this.rawEndpointUrl = options.endpointUrl;
    this.fetchImpl = options.fetchImpl ?? globalThis.fetch.bind(globalThis);
    this.timeoutMs = options.timeoutMs ?? 2500;
    this.storage = options.storage;

    const normalized = normalizeLinuxServiceUrl(options.endpointUrl);
    this.connection = {
      status: 'DISCONNECTED',
      mode: 'linux',
      endpointUrl: normalized.ok ? normalized.url : options.endpointUrl,
      lastCheckedIso: null,
      errorMessage: normalized.ok ? null : normalized.error,
      daemonVersion: null,
      osBase: null,
    };
  }

  public getConnectionState(): PlatformConnectionState {
    return { ...this.connection };
  }

  private async requestJson<T>(
    path: string,
    init?: RequestInit,
    customTimeoutMs?: number
  ): Promise<{ ok: true; data: T } | { ok: false; error: string; network: boolean }> {
    const normalized = normalizeLinuxServiceUrl(this.rawEndpointUrl);
    if (!normalized.ok) {
      return { ok: false, error: normalized.error, network: false };
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), customTimeoutMs ?? this.timeoutMs);

    try {
      const response = await this.fetchImpl(`${normalized.url}${path}`, {
        ...init,
        signal: controller.signal,
        headers: {
          Accept: 'application/json',
          ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
          ...(init?.headers ?? {}),
        },
      });

      if (!response.ok) {
        return {
          ok: false,
          error: `Servicio Linux respondió HTTP ${response.status} en ${path}.`,
          network: false,
        };
      }

      const data = (await response.json()) as T;
      return { ok: true, data };
    } catch (err) {
      const isAbort = err instanceof Error && err.name === 'AbortError';
      return {
        ok: false,
        network: true,
        error: isAbort
          ? `Tiempo de espera agotado al contactar ${normalized.url}${path}.`
          : `Servicio Linux no disponible en ${normalized.url}. Verifica que el daemon local esté iniciado.`,
      };
    } finally {
      clearTimeout(timer);
    }
  }

  public async connect(): Promise<PlatformConnectionState> {
    const normalized = normalizeLinuxServiceUrl(this.rawEndpointUrl);
    if (!normalized.ok) {
      this.connection = {
        status: 'ERROR',
        mode: 'linux',
        endpointUrl: this.rawEndpointUrl,
        lastCheckedIso: new Date().toISOString(),
        errorMessage: normalized.error,
        daemonVersion: null,
        osBase: null,
      };
      return this.getConnectionState();
    }

    this.connection = {
      status: 'CONNECTING',
      mode: 'linux',
      endpointUrl: normalized.url,
      lastCheckedIso: new Date().toISOString(),
      errorMessage: null,
      daemonVersion: null,
      osBase: null,
    };

    const res = await this.requestJson<unknown>(LINUX_DAEMON_ROUTES.status);
    if (!res.ok || !isRecord(res.data)) {
      this.connection = {
        status: 'ERROR',
        mode: 'linux',
        endpointUrl: normalized.url,
        lastCheckedIso: new Date().toISOString(),
        errorMessage: res.ok
          ? 'Respuesta inválida del endpoint de estado del servicio Linux.'
          : res.error,
        daemonVersion: null,
        osBase: null,
      };
      return this.getConnectionState();
    }

    this.connection = {
      status: 'CONNECTED',
      mode: 'linux',
      endpointUrl: normalized.url,
      lastCheckedIso: new Date().toISOString(),
      errorMessage: null,
      daemonVersion: nullableString(res.data.daemonVersion),
      osBase: nullableString(res.data.osBase),
    };
    return this.getConnectionState();
  }

  public disconnect(): void {
    const normalized = normalizeLinuxServiceUrl(this.rawEndpointUrl);
    this.connection = {
      status: 'DISCONNECTED',
      mode: 'linux',
      endpointUrl: normalized.ok ? normalized.url : this.rawEndpointUrl,
      lastCheckedIso: new Date().toISOString(),
      errorMessage: null,
      daemonVersion: null,
      osBase: null,
    };
  }

  public async getCapabilities(): Promise<PlatformCapabilities> {
    if (this.connection.status !== 'CONNECTED') {
      return { ...EMPTY_CAPABILITIES };
    }
    const res = await this.requestJson<unknown>(LINUX_DAEMON_ROUTES.capabilities);
    if (!res.ok || !isRecord(res.data)) {
      return { ...EMPTY_CAPABILITIES };
    }
    return {
      hardwareSensors: res.data.hardwareSensors === true,
      powerProfiles: res.data.powerProfiles === true,
      emulatorDetection: res.data.emulatorDetection === true,
      gameAvailabilityCheck: res.data.gameAvailabilityCheck === true,
      nativeGameLaunch: res.data.nativeGameLaunch === true,
      saveManagement: res.data.saveManagement === true,
      atomicUpdates: res.data.atomicUpdates === true,
    };
  }

  public async getSystemStatus(): Promise<SystemStatusResult> {
    const capabilities = await this.getCapabilities();
    const emulators =
      this.connection.status === 'CONNECTED' ? await this.getInstalledEmulators() : null;
    const installedCount = emulators ? emulators.filter((e) => e.installed).length : null;

    return {
      mode: 'linux',
      connection: this.getConnectionState(),
      capabilities,
      installedEmulatorCount: installedCount,
      notes:
        this.connection.status === 'CONNECTED'
          ? 'Conectado al servicio local EVO Linux.'
          : this.connection.errorMessage || 'Servicio local EVO Linux desconectado.',
    };
  }

  public async detectHardware(): Promise<HardwareDetectionResult> {
    const browserProbe = probeBrowserHardware();
    if (this.connection.status !== 'CONNECTED') {
      return {
        source: 'browser-only',
        browserProbe,
        sensors: emptyLinuxSensors(),
        sensorsAvailable: false,
        unavailableReason:
          this.connection.errorMessage ||
          'Servicio Linux desconectado. Solo se muestran propiedades expuestas por el navegador.',
      };
    }

    const res = await this.requestJson<unknown>(LINUX_DAEMON_ROUTES.hardware);
    if (!res.ok || !isRecord(res.data)) {
      return {
        source: 'browser-only',
        browserProbe,
        sensors: emptyLinuxSensors(),
        sensorsAvailable: false,
        unavailableReason: res.ok
          ? 'Formato de telemetría inválido desde el daemon Linux.'
          : res.error,
      };
    }

    const rawSensors = isRecord(res.data.sensors) ? res.data.sensors : {};
    const sensors: LinuxTelemetrySensors = {
      cpuTempC: nullableNumber(rawSensors.cpuTempC),
      gpuTempC: nullableNumber(rawSensors.gpuTempC),
      cpuUsagePct: nullableNumber(rawSensors.cpuUsagePct),
      gpuUsagePct: nullableNumber(rawSensors.gpuUsagePct),
      powerTdpWatts: nullableNumber(rawSensors.powerTdpWatts),
      fanRpm: nullableNumber(rawSensors.fanRpm),
    };
    const hasAnySensor = Object.values(sensors).some((v) => v !== null);

    return {
      source: 'linux-daemon',
      browserProbe,
      sensors,
      sensorsAvailable: hasAnySensor,
      unavailableReason: hasAnySensor
        ? null
        : 'El daemon Linux respondió pero no reportó sensores activos.',
    };
  }

  public async getInstalledEmulators(): Promise<EmulatorRuntimeStatus[]> {
    if (this.connection.status !== 'CONNECTED') {
      return EMULATORS.map((emu) => ({
        emulatorId: emu.id,
        installed: false,
        detectedVersion: null,
        executablePath: null,
        source: 'none',
        reason: 'Servicio Linux desconectado: no se puede consultar el estado real de instalación.',
      }));
    }

    const res = await this.requestJson<unknown>(LINUX_DAEMON_ROUTES.emulators);
    if (!res.ok || !Array.isArray(res.data)) {
      return EMULATORS.map((emu) => ({
        emulatorId: emu.id,
        installed: false,
        detectedVersion: null,
        executablePath: null,
        source: 'none',
        reason: res.ok
          ? 'Respuesta inválida del daemon al consultar emuladores.'
          : res.error,
      }));
    }

    const reported = new Map<string, Record<string, unknown>>();
    for (const item of res.data) {
      if (isRecord(item) && typeof item.emulatorId === 'string') {
        reported.set(item.emulatorId, item);
      }
    }

    return EMULATORS.map((emu) => {
      const entry = reported.get(emu.id);
      if (!entry) {
        return {
          emulatorId: emu.id,
          installed: false,
          detectedVersion: null,
          executablePath: null,
          source: 'none',
          reason: 'No reportado por el servicio Linux.',
        };
      }
      const source =
        entry.source === 'flatpak' || entry.source === 'system' || entry.source === 'appimage'
          ? entry.source
          : 'none';
      return {
        emulatorId: emu.id,
        installed: entry.installed === true,
        detectedVersion: nullableString(entry.detectedVersion),
        executablePath: nullableString(entry.executablePath),
        source,
        reason: nullableString(entry.reason) || (entry.installed === true ? 'Instalado' : 'No instalado'),
      };
    });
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
        reason: 'El juego no existe en el catálogo.',
      };
    }

    const platform = CONSOLES_BY_ID[game.platformId];
    if (this.connection.status !== 'CONNECTED') {
      return {
        gameId: game.id,
        existsInCatalog: true,
        available: false,
        resolvedPath: null,
        emulatorId: platform?.emulatorId ?? null,
        reason: 'Servicio Linux desconectado: no se puede comprobar si el archivo existe en disco.',
      };
    }

    const res = await this.requestJson<unknown>(LINUX_DAEMON_ROUTES.gameAvailability(game.id));
    if (!res.ok || !isRecord(res.data)) {
      return {
        gameId: game.id,
        existsInCatalog: true,
        available: false,
        resolvedPath: null,
        emulatorId: platform?.emulatorId ?? null,
        reason: res.ok
          ? 'Respuesta inválida del daemon al comprobar disponibilidad del juego.'
          : res.error,
      };
    }

    return {
      gameId: game.id,
      existsInCatalog: true,
      available: res.data.available === true,
      resolvedPath: nullableString(res.data.resolvedPath),
      emulatorId: nullableString(res.data.emulatorId) ?? platform?.emulatorId ?? null,
      reason:
        nullableString(res.data.reason) ||
        (res.data.available === true
          ? 'Archivo verificado por el servicio Linux.'
          : 'Archivo de juego no encontrado en la ruta configurada.'),
    };
  }

  public async launchGame(request: GameLaunchRequest): Promise<GameLaunchResult> {
    // 1. Validate game exists in catalog
    const game = DEMO_GAMES.find((g) => g.id === request.gameId);
    if (!game) {
      return {
        ok: false,
        launched: false,
        mode: 'linux',
        gameId: request.gameId,
        errorCode: 'GAME_NOT_FOUND',
        message: 'No se encontró el título solicitado en el catálogo.',
        missingRequirements: ['Entrada de juego válida en la biblioteca'],
      };
    }

    // 2. Validate platform has an assigned emulator
    const platform = CONSOLES_BY_ID[game.platformId];
    if (!platform?.emulatorId) {
      return {
        ok: false,
        launched: false,
        mode: 'linux',
        gameId: game.id,
        errorCode: 'EMULATOR_NOT_ASSIGNED',
        message: `La plataforma ${platform?.shortName || game.platformId} no tiene un emulador asignado.`,
        missingRequirements: ['Emulador compatible asignado a la plataforma'],
      };
    }

    // 3. Validate Linux daemon connection is active
    if (this.connection.status !== 'CONNECTED') {
      return {
        ok: false,
        launched: false,
        mode: 'linux',
        gameId: game.id,
        errorCode: 'DAEMON_DISCONNECTED',
        message:
          this.connection.errorMessage ||
          'El modo LINUX no está conectado al servicio local. No se puede ejecutar el juego.',
        missingRequirements: [
          `Servicio local EVO activo en ${this.connection.endpointUrl || this.rawEndpointUrl}`,
          'Conexión establecida en estado CONNECTED',
        ],
      };
    }

    // 4. Validate emulator is installed on the Linux host
    const emulators = await this.getInstalledEmulators();
    const emuStatus = emulators.find((e) => e.emulatorId === platform.emulatorId);
    if (!emuStatus || !emuStatus.installed) {
      return {
        ok: false,
        launched: false,
        mode: 'linux',
        gameId: game.id,
        errorCode: 'EMULATOR_NOT_INSTALLED',
        message: `El emulador requerido (${platform.emulatorId}) no está instalado en el sistema Linux.`,
        missingRequirements: [
          `Instalar ${platform.emulatorId} (Flatpak o paquete nativo)`,
          emuStatus?.reason || 'Verificación de binario pendiente',
        ],
      };
    }

    // 5. Validate game file availability on the Linux host
    const availability = await this.checkGameAvailability(game.id);
    if (!availability.available) {
      return {
        ok: false,
        launched: false,
        mode: 'linux',
        gameId: game.id,
        errorCode: 'GAME_UNAVAILABLE',
        message: availability.reason,
        missingRequirements: [
          `Archivo de juego válido para ${game.title}`,
          'Ruta de biblioteca configurada y accesible en Linux',
        ],
      };
    }

    // 6. Send launch request to local Linux daemon
    const res = await this.requestJson<unknown>(
      LINUX_DAEMON_ROUTES.launchGame,
      {
        method: 'POST',
        body: JSON.stringify({
          gameId: game.id,
          emulatorId: platform.emulatorId,
          resolvedPath: availability.resolvedPath,
          fullscreen: request.fullscreen ?? true,
          profileOverride: request.profileOverride ?? null,
        }),
      },
      5000
    );

    if (!res.ok) {
      return {
        ok: false,
        launched: false,
        mode: 'linux',
        gameId: game.id,
        errorCode: res.network ? 'NETWORK_ERROR' : 'LAUNCH_REJECTED',
        message: res.error,
        missingRequirements: ['Confirmación de ejecución del servicio Linux'],
      };
    }

    if (!isRecord(res.data) || res.data.launched !== true) {
      return {
        ok: false,
        launched: false,
        mode: 'linux',
        gameId: game.id,
        errorCode: 'INVALID_RESPONSE',
        message: 'El servicio Linux no confirmó la ejecución real del juego.',
        missingRequirements: ['Respuesta válida { launched: true } desde el daemon'],
      };
    }

    return {
      ok: true,
      launched: true,
      mode: 'linux',
      gameId: game.id,
      emulatorId: nullableString(res.data.emulatorId) ?? platform.emulatorId,
      command: nullableString(res.data.command) ?? game.plannedCommand,
      pid: nullableNumber(res.data.pid),
      startedAtIso: nullableString(res.data.startedAtIso) ?? new Date().toISOString(),
    };
  }

  public async getPerformanceProfile(): Promise<PerformanceProfileState> {
    const local = loadUserPreferences(this.storage).performance;
    if (this.connection.status !== 'CONNECTED') {
      return local;
    }
    const res = await this.requestJson<unknown>(LINUX_DAEMON_ROUTES.performanceProfile);
    if (!res.ok || !isRecord(res.data)) {
      return local;
    }
    const active =
      res.data.activeProfile === 'silent' ||
      res.data.activeProfile === 'balanced' ||
      res.data.activeProfile === 'performance' ||
      res.data.activeProfile === 'custom'
        ? res.data.activeProfile
        : local.activeProfile;
    return {
      activeProfile: active,
      customTdpWatts: nullableNumber(res.data.customTdpWatts) ?? local.customTdpWatts,
      customFpsCap: nullableNumber(res.data.customFpsCap) ?? local.customFpsCap,
      customGovernor:
        res.data.customGovernor === 'powersave' ||
        res.data.customGovernor === 'schedutil' ||
        res.data.customGovernor === 'performance'
          ? res.data.customGovernor
          : local.customGovernor,
      customFanCurve:
        res.data.customFanCurve === 'quiet' ||
        res.data.customFanCurve === 'standard' ||
        res.data.customFanCurve === 'aggressive'
          ? res.data.customFanCurve
          : local.customFanCurve,
    };
  }

  public async setPerformanceProfile(next: PerformanceProfileState): Promise<PerformanceProfileResult> {
    const prefs = loadUserPreferences(this.storage);
    saveUserPreferences({ ...prefs, performance: next }, this.storage);

    if (this.connection.status !== 'CONNECTED') {
      return {
        applied: false,
        persistedLocally: true,
        activeProfile: next.activeProfile,
        state: next,
        message: 'Perfil guardado localmente. No se aplicó al hardware porque el servicio Linux está desconectado.',
        error: this.connection.errorMessage,
      };
    }

    const res = await this.requestJson<unknown>(LINUX_DAEMON_ROUTES.performanceProfile, {
      method: 'POST',
      body: JSON.stringify(next),
    });

    if (!res.ok) {
      return {
        applied: false,
        persistedLocally: true,
        activeProfile: next.activeProfile,
        state: next,
        message: 'Perfil guardado localmente, pero falló su aplicación en el servicio Linux.',
        error: res.error,
      };
    }

    return {
      applied: true,
      persistedLocally: true,
      activeProfile: next.activeProfile,
      state: next,
      message: 'Perfil aplicado por el servicio Linux y guardado localmente.',
      error: null,
    };
  }
}
