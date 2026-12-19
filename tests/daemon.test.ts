import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createDefaultConfig, type EvoDaemonConfig } from '../daemon/config.ts';
import { SafeGameLauncher } from '../daemon/launcher.ts';
import { DaemonLogger } from '../daemon/logger.ts';
import { SystemEmulatorProvider } from '../daemon/providers/emulatorProvider.ts';
import { HeroicProvider } from '../daemon/providers/heroicProvider.ts';
import { LutrisProvider } from '../daemon/providers/lutrisProvider.ts';
import { NativeLinuxProvider } from '../daemon/providers/nativeProvider.ts';
import { RomScannerProvider } from '../daemon/providers/romProvider.ts';
import { SteamProvider } from '../daemon/providers/steamProvider.ts';
import type {
  CommandRunner,
  DaemonScanContext,
  ProcessLauncher,
} from '../daemon/providers/types.ts';
import { EvoDaemonServer } from '../daemon/server.ts';
import { LinuxPlatformAdapter } from '../src/services/platforms/linuxPlatform.ts';

interface TestResult {
  name: string;
  ok: boolean;
  error?: string;
}

const results: TestResult[] = [];

async function runTest(name: string, fn: () => Promise<void> | void): Promise<void> {
  try {
    await fn();
    results.push({ name, ok: true });
    console.log(`PASS  ${name}`);
  } catch (err) {
    const message = err instanceof Error ? err.stack || err.message : String(err);
    results.push({ name, ok: false, error: message });
    console.error(`FAIL  ${name}\n${message}`);
  }
}

function makeTempDir(prefix: string): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), `evo-daemon-${prefix}-`));
}

function makeExecutable(filePath: string, content = '#!/usr/bin/env bash\nexit 0\n'): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
  if (process.platform !== 'win32') {
    fs.chmodSync(filePath, 0o755);
  }
}

function makeSilentLogger(): DaemonLogger {
  return new DaemonLogger({ logFilePath: null, silent: true });
}

function makeBaseConfig(tmpRoot: string): EvoDaemonConfig {
  const cfg = createDefaultConfig();
  cfg.host = '127.0.0.1';
  cfg.port = 0;
  cfg.logFilePath = path.join(tmpRoot, 'daemon.log');
  cfg.steamDirs = [path.join(tmpRoot, 'steam-native'), path.join(tmpRoot, 'steam-flatpak')];
  cfg.heroicDirs = [path.join(tmpRoot, 'heroic-native'), path.join(tmpRoot, 'heroic-flatpak')];
  cfg.lutrisDirs = [path.join(tmpRoot, 'lutris-native')];
  cfg.nativeGameDirs = [path.join(tmpRoot, 'native-games')];
  cfg.romDirs = [{ path: path.join(tmpRoot, 'roms') }];
  return cfg;
}

const stubFlatpakRunner: CommandRunner = {
  async run(command, args) {
    if (command === 'flatpak' && args[0] === 'list') {
      return {
        ok: true,
        stdout: 'net.pcsx2.PCSX2\t2.2.0\norg.DolphinEmu.dolphin-emu\t2409\n',
        stderr: '',
        code: 0,
      };
    }
    return { ok: false, stdout: '', stderr: 'not mocked', code: 1 };
  },
};

const emptyRunner: CommandRunner = {
  async run() {
    return { ok: false, stdout: '', stderr: 'unavailable', code: 127 };
  },
};

async function main(): Promise<void> {
  // 1. Steam provider: native + Flatpak + libraryfolders.vdf + runtimes skip + dedupe
  await runTest('Steam provider parses native/Flatpak, extra libraries, skips runtimes, and deduplicates', async () => {
    const tmp = makeTempDir('steam');
    try {
      const cfg = makeBaseConfig(tmp);
      const nativeSteamApps = path.join(cfg.steamDirs[0], 'steamapps');
      const extraRoot = path.join(tmp, 'steam-extra-ssd');
      const extraSteamApps = path.join(extraRoot, 'steamapps');
      const flatpakSteamApps = path.join(cfg.steamDirs[1], 'steamapps');

      fs.mkdirSync(path.join(nativeSteamApps, 'common', 'Portal'), { recursive: true });
      fs.mkdirSync(path.join(extraSteamApps, 'common', 'Hades'), { recursive: true });
      fs.mkdirSync(path.join(flatpakSteamApps, 'common', 'Portal'), { recursive: true });

      fs.writeFileSync(
        path.join(nativeSteamApps, 'libraryfolders.vdf'),
        `"libraryfolders"\n{\n  "0"\n  {\n    "path" "${cfg.steamDirs[0].replace(/\\/g, '\\\\')}"\n  }\n  "1"\n  {\n    "path" "${extraRoot.replace(/\\/g, '\\\\')}"\n  }\n}\n`,
        'utf8'
      );

      // Installed game
      fs.writeFileSync(
        path.join(nativeSteamApps, 'appmanifest_400.acf'),
        `"AppState"\n{\n  "appid" "400"\n  "name" "Portal"\n  "StateFlags" "4"\n  "installdir" "Portal"\n  "SizeOnDisk" "4294967296"\n}\n`,
        'utf8'
      );
      // Duplicate inside Flatpak root
      fs.writeFileSync(
        path.join(flatpakSteamApps, 'appmanifest_400.acf'),
        `"AppState"\n{\n  "appid" "400"\n  "name" "Portal"\n  "StateFlags" "4"\n  "installdir" "Portal"\n}\n`,
        'utf8'
      );
      // Extra library game
      fs.writeFileSync(
        path.join(extraSteamApps, 'appmanifest_1145360.acf'),
        `"AppState"\n{\n  "appid" "1145360"\n  "name" "Hades"\n  "StateFlags" "4"\n  "installdir" "Hades"\n}\n`,
        'utf8'
      );
      // Manifest without installed files
      fs.writeFileSync(
        path.join(nativeSteamApps, 'appmanifest_999.acf'),
        `"AppState"\n{\n  "appid" "999"\n  "name" "Uninstalled Title"\n  "StateFlags" "2"\n  "installdir" "MissingGame"\n}\n`,
        'utf8'
      );
      // Runtime / redistributable that must be skipped
      fs.writeFileSync(
        path.join(nativeSteamApps, 'appmanifest_228980.acf'),
        `"AppState"\n{\n  "appid" "228980"\n  "name" "Steamworks Common Redistributables"\n  "StateFlags" "4"\n  "installdir" "Steamworks Shared"\n}\n`,
        'utf8'
      );
      fs.writeFileSync(
        path.join(nativeSteamApps, 'appmanifest_1493710.acf'),
        `"AppState"\n{\n  "appid" "1493710"\n  "name" "Proton Experimental"\n  "StateFlags" "4"\n  "installdir" "Proton - Experimental"\n}\n`,
        'utf8'
      );

      const ctx: DaemonScanContext = {
        config: cfg,
        logger: makeSilentLogger(),
        commandRunner: emptyRunner,
        emulators: [],
      };
      const res = await new SteamProvider().scan(ctx);
      assert.equal(res.source.status, 'available');
      assert.equal(res.games.length, 3); // Portal (deduped), Hades, Uninstalled Title
      assert.equal(res.games.filter((g) => g.installState === 'installed').length, 2);
      assert.ok(res.games.some((g) => g.id === 'steam-400' && g.installState === 'installed'));
      assert.ok(res.games.some((g) => g.id === 'steam-1145360' && g.installState === 'installed'));
      assert.ok(res.games.some((g) => g.id === 'steam-999' && g.installState === 'not_installed'));
      assert.ok(!res.games.some((g) => g.id === 'steam-228980'));
      assert.ok(!res.games.some((g) => g.id === 'steam-1493710'));
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  // 2. Heroic provider: Epic/Legendary + GOG
  await runTest('Heroic provider parses Epic/Legendary and GOG installed.json accurately', async () => {
    const tmp = makeTempDir('heroic');
    try {
      const cfg = makeBaseConfig(tmp);
      const epicInstallDir = path.join(tmp, 'epic-games', 'Celeste');
      makeExecutable(path.join(epicInstallDir, 'Celeste'));
      const gogInstallDir = path.join(tmp, 'gog-games', 'HollowKnight');
      fs.mkdirSync(gogInstallDir, { recursive: true });

      const legJsonPath = path.join(cfg.heroicDirs[0], 'legendaryConfig', 'legendary', 'installed.json');
      fs.mkdirSync(path.dirname(legJsonPath), { recursive: true });
      fs.writeFileSync(
        legJsonPath,
        JSON.stringify({
          Celeste: {
            app_name: 'Celeste',
            title: 'Celeste',
            install_path: epicInstallDir,
            executable: 'Celeste',
            install_size: 1073741824,
          },
          MissingEpic: {
            app_name: 'MissingEpic',
            title: 'Missing Epic Game',
            install_path: path.join(tmp, 'does-not-exist'),
          },
        }),
        'utf8'
      );

      const gogJsonPath = path.join(cfg.heroicDirs[1], 'gog_store', 'installed.json');
      fs.mkdirSync(path.dirname(gogJsonPath), { recursive: true });
      fs.writeFileSync(
        gogJsonPath,
        JSON.stringify({
          installed: [
            {
              appName: '12345',
              title: 'Hollow Knight',
              install_path: gogInstallDir,
            },
          ],
        }),
        'utf8'
      );

      const ctx: DaemonScanContext = {
        config: cfg,
        logger: makeSilentLogger(),
        commandRunner: emptyRunner,
        emulators: [],
      };
      const res = await new HeroicProvider().scan(ctx);
      assert.equal(res.source.status, 'available');
      assert.equal(res.games.length, 3);
      assert.equal(res.games.filter((g) => g.installState === 'installed').length, 2);
      assert.ok(res.games.find((g) => g.id === 'heroic-legendary-celeste')?.executablePath?.endsWith('Celeste'));
      assert.equal(res.games.find((g) => g.id === 'heroic-legendary-missingepic')?.installState, 'not_installed');
      assert.equal(res.games.find((g) => g.id === 'heroic-gog-12345')?.installState, 'installed');
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  // 3. Lutris provider: YAML configs
  await runTest('Lutris provider reads YAML game configs and checks executable existence', async () => {
    const tmp = makeTempDir('lutris');
    try {
      const cfg = makeBaseConfig(tmp);
      const gamesDir = path.join(cfg.lutrisDirs[0], 'games');
      const exePath = path.join(tmp, 'lutris-game', 'run.sh');
      makeExecutable(exePath);

      fs.mkdirSync(gamesDir, { recursive: true });
      fs.writeFileSync(
        path.join(gamesDir, 'retro-racer-1700000000.yml'),
        `name: Retro Racer\nslug: retro-racer\nrunner: wine\ngame:\n  exe: "${exePath}"\n`,
        'utf8'
      );
      fs.writeFileSync(
        path.join(gamesDir, 'broken-entry.yaml'),
        `name: Broken Entry\nslug: broken-entry\nrunner: linux\ngame:\n  exe: "${path.join(tmp, 'missing.bin')}"\n`,
        'utf8'
      );

      const ctx: DaemonScanContext = {
        config: cfg,
        logger: makeSilentLogger(),
        commandRunner: emptyRunner,
        emulators: [],
      };
      const res = await new LutrisProvider().scan(ctx);
      assert.equal(res.source.status, 'available');
      assert.equal(res.games.length, 2);
      assert.equal(res.games.find((g) => g.id === 'lutris-retro-racer')?.installState, 'installed');
      assert.equal(res.games.find((g) => g.id === 'lutris-broken-entry')?.installState, 'not_installed');
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  // 4. Native Linux provider: Categories=Game .desktop + AppImage only
  await runTest('Native provider accepts only Game .desktop entries and AppImages while skipping launcher shortcuts', async () => {
    const tmp = makeTempDir('native');
    try {
      const cfg = makeBaseConfig(tmp);
      const desktopDir = path.join(tmp, 'desktop');
      fs.mkdirSync(desktopDir, { recursive: true });

      const nativeBin = path.join(tmp, 'bin', 'supertux');
      makeExecutable(nativeBin);

      // Valid native game
      fs.writeFileSync(
        path.join(desktopDir, 'supertux.desktop'),
        `[Desktop Entry]\nType=Application\nName=SuperTux\nExec=${nativeBin}\nCategories=Game;ArcadeGame;\n`,
        'utf8'
      );
      // Non-game utility (must skip)
      fs.writeFileSync(
        path.join(desktopDir, 'calculator.desktop'),
        `[Desktop Entry]\nType=Application\nName=Calculator\nExec=/usr/bin/gnome-calculator\nCategories=Utility;\n`,
        'utf8'
      );
      // Steam shortcut (must skip to avoid duplicate)
      fs.writeFileSync(
        path.join(desktopDir, 'portal.desktop'),
        `[Desktop Entry]\nType=Application\nName=Portal\nExec=steam steam://rungameid/400\nCategories=Game;\n`,
        'utf8'
      );
      // AppImage inside nativeGameDirs
      const appImage = path.join(cfg.nativeGameDirs[0], 'OpenArena_1.0.AppImage');
      makeExecutable(appImage);
      // Random executable inside nativeGameDirs (must NOT be treated as a game)
      makeExecutable(path.join(cfg.nativeGameDirs[0], 'random-tool'));

      const ctx: DaemonScanContext = {
        config: cfg,
        logger: makeSilentLogger(),
        commandRunner: emptyRunner,
        emulators: [],
        desktopDirs: [desktopDir],
      };
      const res = await new NativeLinuxProvider().scan(ctx);
      assert.equal(res.source.status, 'available');
      assert.equal(res.games.length, 2);
      assert.ok(res.games.some((g) => g.title === 'SuperTux'));
      assert.ok(res.games.some((g) => g.title === 'OpenArena 1.0'));
      assert.ok(!res.games.some((g) => g.title === 'Calculator'));
      assert.ok(!res.games.some((g) => g.title === 'Portal'));
      assert.ok(!res.games.some((g) => g.title.toLowerCase().includes('random')));
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  // 5. Emulator detector: Flatpak + PATH, never fabricating missing installs
  await runTest('Emulator detector reports Flatpak and PATH binaries accurately without fabricating installs', async () => {
    const tmp = makeTempDir('emus');
    try {
      const cfg = makeBaseConfig(tmp);
      const binDir = path.join(tmp, 'path-bins');
      makeExecutable(path.join(binDir, 'retroarch'));

      const runner: CommandRunner = {
        async run(cmd, args) {
          if (cmd === 'flatpak' && args[0] === 'list') {
            return stubFlatpakRunner.run(cmd, args);
          }
          if (cmd.endsWith('retroarch') && args[0] === '--version') {
            return { ok: true, stdout: 'RetroArch 1.19.1\n', stderr: '', code: 0 };
          }
          return { ok: false, stdout: '', stderr: '', code: 1 };
        },
      };

      const detected = await new SystemEmulatorProvider().detect({
        config: cfg,
        logger: makeSilentLogger(),
        commandRunner: runner,
        emulators: [],
        pathDirs: [binDir],
      });

      assert.equal(detected.length, 15); // Includes cemu
      const pcsx2 = detected.find((e) => e.emulatorId === 'pcsx2');
      const dolphin = detected.find((e) => e.emulatorId === 'dolphin');
      const retroarch = detected.find((e) => e.emulatorId === 'retroarch');
      const cemu = detected.find((e) => e.emulatorId === 'cemu');
      const rpcs3 = detected.find((e) => e.emulatorId === 'rpcs3');

      assert.equal(pcsx2?.installed, true);
      assert.equal(pcsx2?.source, 'flatpak');
      assert.equal(pcsx2?.detectedVersion, '2.2.0');
      assert.equal(dolphin?.installed, true);
      assert.equal(retroarch?.installed, true);
      assert.equal(retroarch?.source, 'system');
      assert.equal(retroarch?.detectedVersion, 'RetroArch 1.19.1');
      assert.equal(cemu?.installed, false);
      assert.equal(rpcs3?.installed, false);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  // 6. ROM scanner: extensions + folder mapping + duplicates + missing emulator + exact path
  await runTest('ROM scanner maps folders/extensions, deduplicates, preserves paths, and flags missing emulators', async () => {
    const tmp = makeTempDir('roms');
    try {
      const cfg = makeBaseConfig(tmp);
      const ps2Dir = path.join(cfg.romDirs[0].path, 'ps2');
      const wiiuDir = path.join(cfg.romDirs[0].path, 'wiiu');
      const ps2Rom = path.join(ps2Dir, 'Sample ISO (USA).iso');
      const ps2Dup = path.join(ps2Dir, 'Sample ISO (Europe).chd');
      const wiiuRom = path.join(wiiuDir, 'Test Title.wua');
      fs.mkdirSync(ps2Dir, { recursive: true });
      fs.mkdirSync(wiiuDir, { recursive: true });
      fs.writeFileSync(ps2Rom, 'rom-ps2', 'utf8');
      fs.writeFileSync(ps2Dup, 'rom-ps2-dup', 'utf8');
      fs.writeFileSync(wiiuRom, 'rom-wiiu', 'utf8');

      const emus = await new SystemEmulatorProvider().detect({
        config: cfg,
        logger: makeSilentLogger(),
        commandRunner: stubFlatpakRunner,
        emulators: [],
        pathDirs: [],
      });

      const res = await new RomScannerProvider().scan({
        config: cfg,
        logger: makeSilentLogger(),
        commandRunner: emptyRunner,
        emulators: emus,
      });

      assert.equal(res.source.status, 'available');
      assert.equal(res.games.length, 2); // Duplicate Sample ISO deduped
      const foundPs2 = res.games.find((g) => g.platformId === 'ps2');
      const foundWiiU = res.games.find((g) => g.platformId === 'wiiu');
      assert.equal(foundPs2?.executablePath, path.resolve(ps2Dup));
      assert.ok(fs.existsSync(foundPs2?.executablePath ?? ''));
      assert.equal(foundPs2?.emulatorId, 'pcsx2');
      assert.equal(foundWiiU?.emulatorId, 'cemu');
      assert.ok(foundWiiU?.summaryEs.includes('missing_emulator'));
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  // 7. Empty library / missing provider dirs
  await runTest('Empty library and nonexistent dirs return clean not_detected statuses without errors', async () => {
    const tmp = makeTempDir('empty');
    try {
      const cfg = makeBaseConfig(tmp);
      const ctx: DaemonScanContext = {
        config: cfg,
        logger: makeSilentLogger(),
        commandRunner: emptyRunner,
        emulators: [],
        desktopDirs: [path.join(tmp, 'no-desktop')],
      };
      const resultsArr = await Promise.all([
        new SteamProvider().scan(ctx),
        new HeroicProvider().scan(ctx),
        new LutrisProvider().scan(ctx),
        new NativeLinuxProvider().scan(ctx),
        new RomScannerProvider().scan(ctx),
      ]);
      for (const r of resultsArr) {
        assert.equal(r.source.status, 'not_detected');
        assert.equal(r.games.length, 0);
      }
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  // 8. Safe launcher states: available, missing_emulator, not_installed, invalid_path, launch_failed, running
  await runTest('SafeGameLauncher enforces all launch states safely with arg arrays and no shell', async () => {
    const tmp = makeTempDir('launcher');
    try {
      const cfg = makeBaseConfig(tmp);
      const romDir = path.join(cfg.romDirs[0].path, 'ps2');
      const validRom = path.join(romDir, 'Launchable.iso');
      fs.mkdirSync(romDir, { recursive: true });
      fs.writeFileSync(validRom, 'iso', 'utf8');

      const calls: Array<{ command: string; args: string[] }> = [];
      let failNext = false;
      const mockLauncher: ProcessLauncher = {
        async launch(command, args) {
          calls.push({ command, args });
          if (failNext) {
            throw new Error('spawn ENOENT');
          }
          // Return current test PID so running state reports alive
          return { pid: process.pid };
        },
      };

      const launcher = new SafeGameLauncher(makeSilentLogger(), mockLauncher);
      const emus = [
        {
          emulatorId: 'pcsx2',
          installed: true,
          detectedVersion: '2.2.0',
          executablePath: 'flatpak:net.pcsx2.PCSX2',
          source: 'flatpak' as const,
          reason: 'ok',
        },
        {
          emulatorId: 'cemu',
          installed: false,
          detectedVersion: null,
          executablePath: null,
          source: 'none' as const,
          reason: 'missing',
        },
      ];

      // Missing game
      const missingRes = await launcher.launch(undefined, 'unknown-id', emus, cfg);
      assert.equal(missingRes.ok, false);
      assert.equal(missingRes.state, 'invalid_path');

      // Missing emulator
      const noEmuRes = await launcher.launch(
        {
          id: 'rom-wiiu-test',
          title: 'Test WiiU',
          platformId: 'wiiu',
          recordType: 'REAL',
          installState: 'installed',
          availabilityState: 'available',
          sourceId: 'roms-emulator',
          year: 0,
          genre: 'ROM',
          developer: 'CEMU',
          summaryEs: '',
          summaryEn: '',
          coverVariant: 'monolith',
          coverAccent: '#F5E100',
          verificationStatus: 'REAL',
          isDemoData: false,
          installedDemo: false,
          estimatedSizeGb: 0,
          playTimeMinutes: 0,
          lastPlayedIso: null,
          plannedCommand: '',
          region: 'GLOBAL',
          ratingLabel: 'WIIU',
          executablePath: validRom,
          emulatorId: 'cemu',
        },
        'rom-wiiu-test',
        emus,
        cfg
      );
      assert.equal(noEmuRes.ok, false);
      assert.equal(noEmuRes.state, 'missing_emulator');

      // Not installed
      const notInstalledRes = await launcher.launch(
        {
          id: 'steam-999',
          title: 'Not Installed',
          platformId: 'pc',
          recordType: 'REAL',
          installState: 'not_installed',
          availabilityState: 'missing_files',
          sourceId: 'steam',
          year: 0,
          genre: 'PC',
          developer: 'Steam',
          summaryEs: '',
          summaryEn: '',
          coverVariant: 'monolith',
          coverAccent: '#0EA5FF',
          verificationStatus: 'REAL',
          isDemoData: false,
          installedDemo: false,
          estimatedSizeGb: 0,
          playTimeMinutes: 0,
          lastPlayedIso: null,
          plannedCommand: '',
          region: 'GLOBAL',
          ratingLabel: 'STEAM',
          externalId: '999',
        },
        'steam-999',
        emus,
        cfg
      );
      assert.equal(notInstalledRes.ok, false);
      assert.equal(notInstalledRes.state, 'not_installed');

      // Launch failed
      failNext = true;
      const romGame = {
        id: 'rom-ps2-launchable',
        title: 'Launchable',
        platformId: 'ps2',
        recordType: 'REAL' as const,
        installState: 'installed' as const,
        availabilityState: 'available' as const,
        sourceId: 'roms-emulator' as const,
        year: 0,
        genre: 'ROM',
        developer: 'PCSX2',
        summaryEs: '',
        summaryEn: '',
        coverVariant: 'monolith' as const,
        coverAccent: '#0EA5FF',
        verificationStatus: 'REAL' as const,
        isDemoData: false,
        installedDemo: false,
        estimatedSizeGb: 0,
        playTimeMinutes: 0,
        lastPlayedIso: null,
        plannedCommand: '',
        region: 'GLOBAL',
        ratingLabel: 'PS2',
        executablePath: validRom,
        emulatorId: 'pcsx2',
      };
      const failRes = await launcher.launch(romGame, romGame.id, emus, cfg);
      assert.equal(failRes.ok, false);
      assert.equal(failRes.state, 'launch_failed');

      // Successful launch with separate arg array
      failNext = false;
      const okRes = await launcher.launch(romGame, romGame.id, emus, cfg);
      assert.equal(okRes.ok, true);
      assert.equal(okRes.launched, true);
      assert.equal(okRes.state, 'running');
      assert.deepEqual(calls[calls.length - 1], {
        command: 'flatpak',
        args: ['run', 'net.pcsx2.PCSX2', path.resolve(validRom)],
      });

      // Duplicate launch while running
      const dupRes = await launcher.launch(romGame, romGame.id, emus, cfg);
      assert.equal(dupRes.ok, false);
      assert.equal(dupRes.state, 'running');
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  // 9. End-to-end HTTP round-trip between LinuxPlatformAdapter and live EvoDaemonServer + lost connection
  await runTest('End-to-end HTTP integration: LinuxPlatformAdapter ↔ EvoDaemonServer + rescan + lost connection', async () => {
    const tmp = makeTempDir('e2e');
    const cfg = makeBaseConfig(tmp);
    const configPath = path.join(tmp, 'daemon.json');

    // Create one Steam game + one PS2 ROM
    const steamApps = path.join(cfg.steamDirs[0], 'steamapps');
    fs.mkdirSync(path.join(steamApps, 'common', 'HalfLife'), { recursive: true });
    fs.writeFileSync(
      path.join(steamApps, 'appmanifest_70.acf'),
      `"AppState"\n{\n  "appid" "70"\n  "name" "Half-Life"\n  "StateFlags" "4"\n  "installdir" "HalfLife"\n}\n`,
      'utf8'
    );

    const ps2Dir = path.join(cfg.romDirs[0].path, 'ps2');
    fs.mkdirSync(ps2Dir, { recursive: true });
    fs.writeFileSync(path.join(ps2Dir, 'TestPS2.iso'), 'ps2-data', 'utf8');

    const launchedCommands: Array<{ command: string; args: string[] }> = [];
    const daemon = new EvoDaemonServer({
      config: cfg,
      configPath,
      logger: makeSilentLogger(),
      commandRunner: stubFlatpakRunner,
      processLauncher: {
        async launch(command, args) {
          launchedCommands.push({ command, args });
          return { pid: 999999 };
        },
      },
      desktopDirs: [path.join(tmp, 'no-desktop')],
      pathDirs: [],
      persistConfig: true,
    });

    const baseUrl = await daemon.start(true);
    try {
      const adapter = new LinuxPlatformAdapter({ endpointUrl: baseUrl, timeoutMs: 3000 });
      const conn = await adapter.connect();
      assert.equal(conn.status, 'CONNECTED');
      assert.equal(conn.daemonVersion, '0.1.0');

      const caps = await adapter.getCapabilities();
      assert.equal(caps.dynamicLibrary, true);
      assert.equal(caps.emulatorDetection, true);
      assert.equal(caps.nativeGameLaunch, true);

      const library = await adapter.getGameLibrary();
      assert.equal(library.error, null);
      assert.equal(library.games.length, 2);
      assert.ok(library.games.every((g) => g.recordType === 'REAL'));

      const avail = await adapter.checkGameAvailability('rom-ps2-testps2');
      assert.equal(avail.available, true);
      assert.equal(avail.emulatorId, 'pcsx2');

      const launchRes = await adapter.launchGame({ gameId: 'rom-ps2-testps2' });
      assert.equal(launchRes.ok, true);
      assert.equal(launchedCommands.length, 1);
      assert.equal(launchedCommands[0].command, 'flatpak');
      assert.equal(launchedCommands[0].args[1], 'net.pcsx2.PCSX2');

      // Rescan picks up a newly added Steam title without restarting daemon
      fs.mkdirSync(path.join(steamApps, 'common', 'Portal2'), { recursive: true });
      fs.writeFileSync(
        path.join(steamApps, 'appmanifest_620.acf'),
        `"AppState"\n{\n  "appid" "620"\n  "name" "Portal 2"\n  "StateFlags" "4"\n  "installdir" "Portal2"\n}\n`,
        'utf8'
      );
      const rescanRes = await adapter.rescanLibrary();
      assert.equal(rescanRes.ok, true);
      const updatedLib = await adapter.getGameLibrary();
      assert.equal(updatedLib.games.length, 3);

      // Diagnostics endpoint works
      const diagResp = await fetch(`${baseUrl}/v1/diagnostics`);
      assert.equal(diagResp.status, 200);
      const diag = (await diagResp.json()) as { counts: { games: number; emulatorsInstalled: number } };
      assert.equal(diag.counts.games, 3);
      assert.equal(diag.counts.emulatorsInstalled, 2);

      // Performance profile persists cleanly
      const perfRes = await adapter.setPerformanceProfile({
        activeProfile: 'performance',
        customTdpWatts: 30,
        customFpsCap: 60,
        customGovernor: 'performance',
        customFanCurve: 'aggressive',
      });
      assert.equal(perfRes.applied, true);

      // Lost connection handling after stopping daemon
      await daemon.stop();
      const postStopLib = await adapter.getGameLibrary();
      assert.equal(postStopLib.games.length, 0);
      assert.ok(postStopLib.error !== null);
    } finally {
      await daemon.stop();
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  const passed = results.filter((r) => r.ok).length;
  const failed = results.filter((r) => !r.ok).length;
  console.log(`\nDaemon test summary: ${passed}/${results.length} passed, ${failed} failed.`);
  if (failed > 0) {
    process.exitCode = 1;
  }
}

void main();
