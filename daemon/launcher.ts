import { spawn } from 'node:child_process';
import path from 'node:path';
import type { GameItem } from '../src/types/evo.ts';
import type { EmulatorRuntimeStatus } from '../src/types/platform.ts';
import { isExecutableFileSync, isPathInsideBase, safeExistsSync, safeStatSync } from './fsUtils.ts';
import type { EvoDaemonConfig } from './config.ts';
import type { DaemonLogger } from './logger.ts';
import type { DaemonLaunchState, ProcessLauncher, SpawnedProcessHandle } from './providers/types.ts';

export interface DaemonAvailabilityCheck {
  gameId: string;
  existsInCatalog: boolean;
  recordType: GameItem['recordType'] | null;
  sourceId: GameItem['sourceId'] | null;
  installState: GameItem['installState'];
  availabilityState: GameItem['availabilityState'];
  launchState: DaemonLaunchState;
  available: boolean;
  resolvedPath: string | null;
  emulatorId: string | null;
  reason: string;
}

export interface DaemonLaunchOutcome {
  ok: boolean;
  launched: boolean;
  state: DaemonLaunchState;
  gameId: string;
  sourceId: GameItem['sourceId'] | null;
  emulatorId: string | null;
  command: string;
  pid: number | null;
  startedAtIso: string;
  errorCode: string | null;
  message: string;
  missingRequirements: string[];
}

export function createNodeProcessLauncher(): ProcessLauncher {
  return {
    launch(command: string, args: string[], cwd?: string): Promise<SpawnedProcessHandle> {
      return new Promise((resolve, reject) => {
        try {
          const child = spawn(command, args, {
            shell: false,
            detached: true,
            stdio: 'ignore',
            cwd,
            windowsHide: false,
          });
          let settled = false;
          child.once('error', (err) => {
            if (!settled) {
              settled = true;
              reject(err);
            }
          });
          child.once('spawn', () => {
            if (!settled) {
              settled = true;
              child.unref();
              resolve({ pid: typeof child.pid === 'number' ? child.pid : null });
            }
          });
        } catch (err) {
          reject(err);
        }
      });
    },
  };
}

function getUriOpener(): string {
  if (process.platform === 'darwin') return 'open';
  if (process.platform === 'win32') return 'explorer.exe';
  return 'xdg-open';
}

function isAllowedConfiguredPath(targetPath: string, dirs: string[]): boolean {
  const resolved = path.resolve(targetPath);
  return dirs.some((base) => isPathInsideBase(resolved, base, true));
}

function isProcessAlive(pid: number): boolean {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

export class SafeGameLauncher {
  private readonly processLauncher: ProcessLauncher;
  private readonly logger: DaemonLogger;
  private readonly runningPids = new Map<string, number>();

  constructor(logger: DaemonLogger, processLauncher?: ProcessLauncher) {
    this.logger = logger;
    this.processLauncher = processLauncher ?? createNodeProcessLauncher();
  }

  public isGameRunning(gameId: string): boolean {
    const pid = this.runningPids.get(gameId);
    if (!pid) return false;
    if (!isProcessAlive(pid)) {
      this.runningPids.delete(gameId);
      return false;
    }
    return true;
  }

  public checkAvailability(
    game: GameItem | undefined,
    emulators: EmulatorRuntimeStatus[],
    config: EvoDaemonConfig
  ): DaemonAvailabilityCheck {
    if (!game) {
      return {
        gameId: '',
        existsInCatalog: false,
        recordType: null,
        sourceId: null,
        installState: 'unknown',
        availabilityState: 'missing_files',
        launchState: 'invalid_path',
        available: false,
        resolvedPath: null,
        emulatorId: null,
        reason: 'El juego no existe en el catálogo escaneado por el daemon.',
      };
    }

    if (this.isGameRunning(game.id)) {
      return {
        gameId: game.id,
        existsInCatalog: true,
        recordType: game.recordType,
        sourceId: game.sourceId,
        installState: game.installState,
        availabilityState: game.availabilityState,
        launchState: 'running',
        available: true,
        resolvedPath: game.executablePath ?? null,
        emulatorId: game.emulatorId ?? null,
        reason: 'El juego ya se encuentra en ejecución.',
      };
    }

    if (game.installState !== 'installed') {
      return {
        gameId: game.id,
        existsInCatalog: true,
        recordType: game.recordType,
        sourceId: game.sourceId,
        installState: game.installState,
        availabilityState: 'missing_files',
        launchState: 'not_installed',
        available: false,
        resolvedPath: game.executablePath ?? null,
        emulatorId: game.emulatorId ?? null,
        reason: 'El juego está registrado, pero no está instalado localmente.',
      };
    }

    if (game.sourceId === 'roms-emulator') {
      const romPath = game.executablePath ? path.resolve(game.executablePath) : null;
      const romDirs = config.romDirs.map((d) => d.path);
      if (!romPath || !isAllowedConfiguredPath(romPath, romDirs) || !safeExistsSync(romPath)) {
        return {
          gameId: game.id,
          existsInCatalog: true,
          recordType: game.recordType,
          sourceId: game.sourceId,
          installState: 'not_installed',
          availabilityState: 'missing_files',
          launchState: 'invalid_path',
          available: false,
          resolvedPath: romPath,
          emulatorId: game.emulatorId ?? null,
          reason: 'La ruta de la ROM no es válida o ya no existe en los directorios configurados.',
        };
      }

      if (!game.emulatorId) {
        return {
          gameId: game.id,
          existsInCatalog: true,
          recordType: game.recordType,
          sourceId: game.sourceId,
          installState: 'installed',
          availabilityState: 'available',
          launchState: 'missing_emulator',
          available: false,
          resolvedPath: romPath,
          emulatorId: null,
          reason: 'La ROM no tiene un emulador asignado.',
        };
      }

      const emu = emulators.find((e) => e.emulatorId === game.emulatorId);
      if (!emu || !emu.installed || !emu.executablePath) {
        return {
          gameId: game.id,
          existsInCatalog: true,
          recordType: game.recordType,
          sourceId: game.sourceId,
          installState: 'installed',
          availabilityState: 'available',
          launchState: 'missing_emulator',
          available: false,
          resolvedPath: romPath,
          emulatorId: game.emulatorId,
          reason: `El emulador requerido (${game.emulatorId}) no está instalado en el sistema.`,
        };
      }

      return {
        gameId: game.id,
        existsInCatalog: true,
        recordType: game.recordType,
        sourceId: game.sourceId,
        installState: 'installed',
        availabilityState: 'available',
        launchState: 'available',
        available: true,
        resolvedPath: romPath,
        emulatorId: game.emulatorId,
        reason: `ROM verificada y emulador ${game.emulatorId} disponible.`,
      };
    }

    if (game.sourceId === 'linux-native') {
      const target = game.executablePath;
      if (!target) {
        return {
          gameId: game.id,
          existsInCatalog: true,
          recordType: game.recordType,
          sourceId: game.sourceId,
          installState: 'not_installed',
          availabilityState: 'missing_files',
          launchState: 'invalid_path',
          available: false,
          resolvedPath: null,
          emulatorId: null,
          reason: 'La entrada nativa no define una ruta ejecutable.',
        };
      }

      if (path.isAbsolute(target)) {
        const resolved = path.resolve(target);
        if (!safeExistsSync(resolved) || !isExecutableFileSync(resolved)) {
          return {
            gameId: game.id,
            existsInCatalog: true,
            recordType: game.recordType,
            sourceId: game.sourceId,
            installState: 'not_installed',
            availabilityState: 'missing_files',
            launchState: 'invalid_path',
            available: false,
            resolvedPath: resolved,
            emulatorId: null,
            reason: 'El ejecutable o AppImage no existe o no tiene permisos de ejecución.',
          };
        }
        return {
          gameId: game.id,
          existsInCatalog: true,
          recordType: game.recordType,
          sourceId: game.sourceId,
          installState: 'installed',
          availabilityState: 'available',
          launchState: 'available',
          available: true,
          resolvedPath: resolved,
          emulatorId: null,
          reason: 'Ejecutable nativo verificado en disco.',
        };
      }

      return {
        gameId: game.id,
        existsInCatalog: true,
        recordType: game.recordType,
        sourceId: game.sourceId,
        installState: 'installed',
        availabilityState: 'available',
        launchState: 'available',
        available: true,
        resolvedPath: target,
        emulatorId: null,
        reason: 'Entrada nativa .desktop verificada.',
      };
    }

    // PC launchers (Steam, Heroic, Lutris)
    if (game.executablePath && !safeExistsSync(path.resolve(game.executablePath))) {
      return {
        gameId: game.id,
        existsInCatalog: true,
        recordType: game.recordType,
        sourceId: game.sourceId,
        installState: 'not_installed',
        availabilityState: 'missing_files',
        launchState: 'invalid_path',
        available: false,
        resolvedPath: path.resolve(game.executablePath),
        emulatorId: null,
        reason: 'La ruta de instalación del juego ya no existe en disco.',
      };
    }

    return {
      gameId: game.id,
      existsInCatalog: true,
      recordType: game.recordType,
      sourceId: game.sourceId,
      installState: 'installed',
      availabilityState: 'available',
      launchState: 'available',
      available: true,
      resolvedPath: game.executablePath ? path.resolve(game.executablePath) : null,
      emulatorId: null,
      reason: `Instalación verificada para ${game.originLabel || game.sourceId}.`,
    };
  }

  /**
   * Launches a catalog-verified game without accepting arbitrary commands or paths from the client.
   */
  public async launch(
    game: GameItem | undefined,
    requestedGameId: string,
    emulators: EmulatorRuntimeStatus[],
    config: EvoDaemonConfig
  ): Promise<DaemonLaunchOutcome> {
    const startedAtIso = new Date().toISOString();

    if (!game) {
      return {
        ok: false,
        launched: false,
        state: 'invalid_path',
        gameId: requestedGameId,
        sourceId: null,
        emulatorId: null,
        command: '',
        pid: null,
        startedAtIso,
        errorCode: 'GAME_NOT_FOUND',
        message: 'El juego solicitado no está registrado en el catálogo real del daemon.',
        missingRequirements: ['Entrada válida obtenida mediante escaneo del daemon'],
      };
    }

    if (game.recordType === 'DEMO') {
      return {
        ok: false,
        launched: false,
        state: 'invalid_path',
        gameId: game.id,
        sourceId: game.sourceId,
        emulatorId: null,
        command: '',
        pid: null,
        startedAtIso,
        errorCode: 'DEMO_RECORD_NOT_LAUNCHABLE',
        message: 'Los registros DEMO nunca pueden ejecutarse en el sistema real.',
        missingRequirements: ['Registro real verificado'],
      };
    }

    const avail = this.checkAvailability(game, emulators, config);
    if (avail.launchState === 'running') {
      return {
        ok: false,
        launched: false,
        state: 'running',
        gameId: game.id,
        sourceId: game.sourceId,
        emulatorId: game.emulatorId ?? null,
        command: '',
        pid: this.runningPids.get(game.id) ?? null,
        startedAtIso,
        errorCode: 'ALREADY_RUNNING',
        message: 'El juego ya está en ejecución.',
        missingRequirements: [],
      };
    }

    if (!avail.available) {
      return {
        ok: false,
        launched: false,
        state: avail.launchState,
        gameId: game.id,
        sourceId: game.sourceId,
        emulatorId: avail.emulatorId,
        command: '',
        pid: null,
        startedAtIso,
        errorCode:
          avail.launchState === 'missing_emulator'
            ? 'EMULATOR_NOT_INSTALLED'
            : avail.launchState === 'not_installed'
            ? 'GAME_NOT_INSTALLED'
            : 'INVALID_PATH',
        message: avail.reason,
        missingRequirements: [avail.reason],
      };
    }

    let command = '';
    let args: string[] = [];
    let cwd: string | undefined;

    if (game.sourceId === 'steam') {
      if (!game.externalId || !/^\d+$/.test(game.externalId)) {
        return this.failOutcome(game, 'invalid_path', 'INVALID_PATH', 'AppID de Steam inválido.', startedAtIso);
      }
      command = getUriOpener();
      args = [`steam://rungameid/${game.externalId}`];
    } else if (game.sourceId === 'heroic') {
      const ext = game.externalId || '';
      const sep = ext.indexOf(':');
      if (sep <= 0) {
        return this.failOutcome(game, 'invalid_path', 'INVALID_PATH', 'Identificador de Heroic inválido.', startedAtIso);
      }
      const runner = ext.slice(0, sep);
      const appName = ext.slice(sep + 1);
      if ((runner !== 'legendary' && runner !== 'gog') || !/^[a-zA-Z0-9._-]+$/.test(appName)) {
        return this.failOutcome(game, 'invalid_path', 'INVALID_PATH', 'Runner o AppName de Heroic no permitido.', startedAtIso);
      }
      command = getUriOpener();
      args = [`heroic://launch/${runner}/${appName}`];
    } else if (game.sourceId === 'lutris') {
      const slug = game.externalId || '';
      if (!/^[a-zA-Z0-9._-]+$/.test(slug)) {
        return this.failOutcome(game, 'invalid_path', 'INVALID_PATH', 'Slug de Lutris inválido.', startedAtIso);
      }
      command = getUriOpener();
      args = [`lutris:rungame/${slug}`];
    } else if (game.sourceId === 'linux-native') {
      const target = avail.resolvedPath;
      if (!target) {
        return this.failOutcome(game, 'invalid_path', 'INVALID_PATH', 'Ejecutable nativo vacío.', startedAtIso);
      }
      command = target;
      args = [];
      if (path.isAbsolute(target)) {
        const parent = path.dirname(target);
        const st = safeStatSync(parent);
        if (st && st.isDirectory()) cwd = parent;
      }
    } else if (game.sourceId === 'roms-emulator') {
      const romPath = avail.resolvedPath;
      const emu = emulators.find((e) => e.emulatorId === game.emulatorId);
      if (!romPath || !emu || !emu.installed || !emu.executablePath) {
        return this.failOutcome(
          game,
          'missing_emulator',
          'EMULATOR_NOT_INSTALLED',
          `Emulador requerido (${game.emulatorId ?? 'desconocido'}) no disponible.`,
          startedAtIso
        );
      }
      if (emu.source === 'flatpak' && emu.executablePath.startsWith('flatpak:')) {
        const flatpakId = emu.executablePath.slice('flatpak:'.length);
        command = 'flatpak';
        args = ['run', flatpakId, romPath];
      } else {
        command = emu.executablePath;
        args = [romPath];
      }
    } else {
      return this.failOutcome(game, 'invalid_path', 'INVALID_SOURCE', 'Fuente de juego no soportada.', startedAtIso);
    }

    const displayCommand = [command, ...args].join(' ');
    this.logger.info('launcher', `Iniciando ${game.id} (${game.sourceId}): ${displayCommand}`);

    try {
      const handle = await this.processLauncher.launch(command, args, cwd);
      if (handle.pid) {
        this.runningPids.set(game.id, handle.pid);
      }
      return {
        ok: true,
        launched: true,
        state: 'running',
        gameId: game.id,
        sourceId: game.sourceId,
        emulatorId: game.emulatorId ?? null,
        command: displayCommand,
        pid: handle.pid,
        startedAtIso,
        errorCode: null,
        message: `Juego lanzado correctamente (${game.title}).`,
        missingRequirements: [],
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      this.logger.error('launcher', `Error al iniciar ${game.id}: ${message}`);
      return this.failOutcome(
        game,
        'launch_failed',
        'LAUNCH_REJECTED',
        `Fallo al iniciar el proceso: ${message}`,
        startedAtIso
      );
    }
  }

  private failOutcome(
    game: GameItem,
    state: DaemonLaunchState,
    errorCode: string,
    message: string,
    startedAtIso: string
  ): DaemonLaunchOutcome {
    return {
      ok: false,
      launched: false,
      state,
      gameId: game.id,
      sourceId: game.sourceId,
      emulatorId: game.emulatorId ?? null,
      command: '',
      pid: null,
      startedAtIso,
      errorCode,
      message,
      missingRequirements: [message],
    };
  }
}
