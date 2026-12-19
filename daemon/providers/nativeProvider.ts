import os from 'node:os';
import path from 'node:path';
import type { GameItem } from '../../src/types/evo.ts';
import type { GameSourceDescriptor } from '../../src/types/platform.ts';
import {
  bytesToGb,
  isExecutableFileSync,
  isPathInsideBase,
  parseDesktopEntry,
  safeExistsSync,
  safeReadDirSync,
  safeReadTextSync,
  safeStatSync,
  slugifyId,
  titleFromFilename,
} from '../fsUtils.ts';
import type { DaemonGameProvider, DaemonScanContext, ProviderScanResult } from './types.ts';

function getDefaultDesktopDirs(): string[] {
  const home = os.homedir();
  const xdgData = process.env.XDG_DATA_HOME || path.join(home, '.local', 'share');
  return [
    path.join(xdgData, 'applications'),
    path.join(xdgData, 'flatpak', 'exports', 'share', 'applications'),
    '/usr/share/applications',
    '/usr/local/share/applications',
    '/var/lib/flatpak/exports/share/applications',
  ];
}

function isLauncherManagedShortcut(entry: Record<string, string>, fileName: string): boolean {
  const execVal = (entry.Exec || '').toLowerCase();
  const fileLower = fileName.toLowerCase();
  const wmClass = (entry.StartupWMClass || '').toLowerCase();

  // Exclude Steam, Heroic, Lutris launcher entries and their generated game shortcuts to avoid duplicates
  if (execVal.includes('steam://') || execVal.includes('steam -applaunch') || execVal.includes('com.valvesoftware.steam')) {
    return true;
  }
  if (execVal.includes('heroic://') || execVal.includes('com.heroicgameslauncher.hgl')) {
    return true;
  }
  if (execVal.includes('lutris:') || execVal.includes('net.lutris.lutris')) {
    return true;
  }
  if (
    fileLower.startsWith('net.lutris.') ||
    fileLower.includes('com.valvesoftware.steam') ||
    fileLower.includes('com.heroicgameslauncher.hgl') ||
    wmClass.startsWith('steam_app_')
  ) {
    return true;
  }
  return false;
}

function extractFirstExecToken(execLine: string): string | null {
  const trimmed = execLine.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('"')) {
    const endQuote = trimmed.indexOf('"', 1);
    return endQuote > 1 ? trimmed.slice(1, endQuote) : null;
  }
  if (trimmed.startsWith("'")) {
    const endQuote = trimmed.indexOf("'", 1);
    return endQuote > 1 ? trimmed.slice(1, endQuote) : null;
  }
  const spaceIdx = trimmed.indexOf(' ');
  return spaceIdx > 0 ? trimmed.slice(0, spaceIdx) : trimmed;
}

function isGameCategory(categoriesRaw: string | undefined): boolean {
  if (!categoriesRaw) return false;
  return categoriesRaw
    .split(';')
    .map((c) => c.trim().toLowerCase())
    .includes('game');
}

export class NativeLinuxProvider implements DaemonGameProvider {
  public readonly id = 'linux-native' as const;

  public async scan(ctx: DaemonScanContext): Promise<ProviderScanResult> {
    const desktopDirs = ctx.desktopDirs ?? getDefaultDesktopDirs();
    const byId = new Map<string, GameItem>();
    const seenPaths = new Set<string>();
    let scannedAnyDir = false;

    // 1. FreeDesktop `.desktop` entries strictly marked with Categories=Game
    for (const rawDir of desktopDirs) {
      const dir = path.resolve(rawDir);
      const stat = safeStatSync(dir);
      if (!stat || !stat.isDirectory()) continue;
      scannedAnyDir = true;

      for (const entry of safeReadDirSync(dir)) {
        if (!entry.isFile() || !entry.name.endsWith('.desktop')) continue;
        const desktopPath = path.join(dir, entry.name);
        const content = safeReadTextSync(desktopPath);
        if (!content) continue;

        const parsed = parseDesktopEntry(content);
        if (parsed.Type && parsed.Type !== 'Application') continue;
        if (parsed.NoDisplay === 'true' || parsed.Hidden === 'true') continue;
        if (!isGameCategory(parsed.Categories)) continue;
        if (isLauncherManagedShortcut(parsed, entry.name)) continue;

        const name = parsed.Name?.trim();
        const execLine = parsed.Exec?.trim();
        if (!name || !execLine) continue;

        const execToken = extractFirstExecToken(execLine);
        if (!execToken) continue;

        // Validate executable presence only if it is an absolute path
        const isAbs = path.isAbsolute(execToken);
        const exists = isAbs ? safeExistsSync(execToken) : true;
        const normalizedKey = isAbs ? path.resolve(execToken) : execToken;
        if (seenPaths.has(normalizedKey)) continue;
        seenPaths.add(normalizedKey);

        const id = `native-desktop-${slugifyId(name)}`;
        if (byId.has(id)) continue;

        byId.set(id, {
          id,
          title: name,
          platformId: 'pc',
          recordType: 'REAL',
          installState: exists ? 'installed' : 'not_installed',
          availabilityState: exists ? 'available' : 'missing_files',
          sourceId: 'linux-native',
          year: 0,
          genre: 'PC',
          developer: 'Linux Native',
          summaryEs: `Entrada .desktop con categoría Game (${entry.name}).`,
          summaryEn: `FreeDesktop .desktop entry categorized as Game (${entry.name}).`,
          coverVariant: 'monolith',
          coverAccent: '#F5E100',
          verificationStatus: 'REAL',
          isDemoData: false,
          installedDemo: false,
          estimatedSizeGb: 0,
          playTimeMinutes: 0,
          lastPlayedIso: null,
          plannedCommand: execToken,
          region: 'GLOBAL',
          ratingLabel: 'NATIVE',
          externalId: entry.name,
          executablePath: isAbs ? path.resolve(execToken) : execToken,
          emulatorId: null,
          originLabel: 'Linux (.desktop)',
        });
      }
    }

    // 2. `.AppImage` bundles strictly inside configured nativeGameDirs (never arbitrary executables)
    for (const rawDir of ctx.config.nativeGameDirs) {
      const baseDir = path.resolve(rawDir);
      const stat = safeStatSync(baseDir);
      if (!stat || !stat.isDirectory()) continue;
      scannedAnyDir = true;

      for (const entry of safeReadDirSync(baseDir)) {
        if (!entry.isFile()) continue;
        if (!entry.name.toLowerCase().endsWith('.appimage')) continue;

        const fullPath = path.resolve(baseDir, entry.name);
        if (!isPathInsideBase(fullPath, baseDir)) continue;
        if (seenPaths.has(fullPath)) continue;
        seenPaths.add(fullPath);

        const fileStat = safeStatSync(fullPath);
        const executable = isExecutableFileSync(fullPath);
        const title = titleFromFilename(fullPath);
        const id = `native-appimage-${slugifyId(title)}`;
        if (byId.has(id)) continue;

        byId.set(id, {
          id,
          title,
          platformId: 'pc',
          recordType: 'REAL',
          installState: executable ? 'installed' : 'not_installed',
          availabilityState: executable ? 'available' : 'missing_files',
          sourceId: 'linux-native',
          year: 0,
          genre: 'PC',
          developer: 'AppImage',
          summaryEs: executable
            ? `AppImage ejecutable detectado en ${baseDir}.`
            : `AppImage encontrado sin permisos de ejecución (chmod +x requerido).`,
          summaryEn: executable
            ? `Executable AppImage found in ${baseDir}.`
            : `AppImage found without execute permission (chmod +x required).`,
          coverVariant: 'monolith',
          coverAccent: '#F5E100',
          verificationStatus: 'REAL',
          isDemoData: false,
          installedDemo: false,
          estimatedSizeGb: bytesToGb(fileStat?.size ?? 0),
          playTimeMinutes: 0,
          lastPlayedIso: null,
          plannedCommand: fullPath,
          region: 'GLOBAL',
          ratingLabel: 'APPIMAGE',
          externalId: entry.name,
          executablePath: fullPath,
          emulatorId: null,
          originLabel: 'Linux (AppImage)',
        });
      }
    }

    const games = Array.from(byId.values()).sort((a, b) => a.title.localeCompare(b.title));
    const installedCount = games.filter((g) => g.installState === 'installed').length;
    ctx.logger.info('linux-native', `Juegos nativos detectados: ${games.length} (${installedCount} listos).`);

    const source: GameSourceDescriptor = {
      id: 'linux-native',
      label: 'Juegos nativos Linux',
      kind: 'native',
      status: scannedAnyDir ? 'available' : 'not_detected',
      gameCount: games.length,
      installedCount,
      supportsInstallCheck: true,
      supportsLaunch: true,
      reason: scannedAnyDir
        ? `Escaneadas entradas .desktop (Categories=Game) y archivos .AppImage configurados (${installedCount} listo(s)).`
        : 'No existen directorios nativos ni .desktop configurados.',
    };
    return { source, games };
  }
}
