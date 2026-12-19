import assert from 'node:assert/strict';
import {
  DemoPlatformAdapter,
  LinuxPlatformAdapter,
  createEvoPlatform,
} from '../src/services/platforms/index.ts';
import {
  DEFAULT_LINUX_SERVICE_URL,
  LINUX_DAEMON_ROUTES,
  normalizeLinuxServiceUrl,
} from '../src/services/linuxBridge.ts';
import {
  SYSTEM_DATA_STORAGE_KEY,
  USER_PREFS_STORAGE_KEY,
  clearSystemData,
  loadPersistedState,
  loadSystemData,
  loadUserPreferences,
  savePersistedState,
  type StorageLike,
} from '../src/services/storage.ts';

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

async function runTests() {
  let passed = 0;

  // 1. URL validation
  {
    const good = normalizeLinuxServiceUrl('http://127.0.0.1:47610/');
    assert.equal(good.ok, true);
    if (good.ok) assert.equal(good.url, 'http://127.0.0.1:47610');

    const badProto = normalizeLinuxServiceUrl('ftp://127.0.0.1:47610');
    assert.equal(badProto.ok, false);

    const badCreds = normalizeLinuxServiceUrl('http://user:pass@127.0.0.1:47610');
    assert.equal(badCreds.ok, false);

    const badEmpty = normalizeLinuxServiceUrl('   ');
    assert.equal(badEmpty.ok, false);
    passed += 1;
    console.log('PASS [1/8] URL normalization & safety validation');
  }

  // 2. DemoPlatformAdapter honest capabilities & hardware
  {
    const mem = createMemoryStorage();
    const demo = createEvoPlatform('demo', { storage: mem });
    assert.ok(demo instanceof DemoPlatformAdapter);
    assert.equal(demo.getConnectionState().status, 'DISCONNECTED');

    const caps = await demo.getCapabilities();
    assert.equal(caps.nativeGameLaunch, false);
    assert.equal(caps.hardwareSensors, false);
    assert.equal(caps.emulatorDetection, false);

    const hw = await demo.detectHardware();
    assert.equal(hw.source, 'browser-only');
    assert.equal(hw.sensorsAvailable, false);
    assert.equal(hw.sensors.cpuTempC, null);
    assert.equal(hw.sensors.gpuTempC, null);
    assert.equal(hw.sensors.cpuUsagePct, null);
    assert.equal(hw.sensors.powerTdpWatts, null);
    assert.equal(hw.sensors.fanRpm, null);

    const emus = await demo.getInstalledEmulators();
    assert.ok(emus.length > 0);
    assert.ok(emus.every((e) => e.installed === false));
    passed += 1;
    console.log('PASS [2/8] DEMO adapter reports DISCONNECTED, false capabilities, and null sensors');
  }

  // 3. DemoPlatformAdapter launch validation never simulates success
  {
    const mem = createMemoryStorage();
    const demo = new DemoPlatformAdapter(mem);

    const missingGame = await demo.launchGame({ gameId: 'does-not-exist' });
    assert.equal(missingGame.ok, false);
    assert.equal(missingGame.launched, false);
    if (!missingGame.ok) assert.equal(missingGame.errorCode, 'GAME_NOT_FOUND');

    const demoBlocked = await demo.launchGame({ gameId: 'apex-protocol' });
    assert.equal(demoBlocked.ok, false);
    assert.equal(demoBlocked.launched, false);
    if (!demoBlocked.ok) {
      assert.equal(demoBlocked.errorCode, 'LINUX_MODE_REQUIRED');
      assert.ok(demoBlocked.missingRequirements.length >= 3);
    }

    const perfRes = await demo.setPerformanceProfile({
      activeProfile: 'performance',
      customTdpWatts: 40,
      customFpsCap: 60,
      customGovernor: 'performance',
      customFanCurve: 'aggressive',
    });
    assert.equal(perfRes.applied, false);
    assert.equal(perfRes.persistedLocally, true);
    passed += 1;
    console.log('PASS [3/8] DEMO adapter blocks launch cleanly and saves profile locally only');
  }

  // 4. LinuxPlatformAdapter unreachable daemon transitions to ERROR honestly
  {
    const mem = createMemoryStorage();
    const failingFetch: typeof fetch = async () => {
      throw new TypeError('connect ECONNREFUSED');
    };
    const linux = new LinuxPlatformAdapter({
      endpointUrl: DEFAULT_LINUX_SERVICE_URL,
      fetchImpl: failingFetch,
      storage: mem,
    });

    assert.equal(linux.getConnectionState().status, 'DISCONNECTED');

    const offlineLaunch = await linux.launchGame({ gameId: 'apex-protocol' });
    assert.equal(offlineLaunch.ok, false);
    if (!offlineLaunch.ok) assert.equal(offlineLaunch.errorCode, 'DAEMON_DISCONNECTED');

    const conn = await linux.connect();
    assert.equal(conn.status, 'ERROR');
    assert.ok(conn.errorMessage && conn.errorMessage.includes('no disponible'));
    passed += 1;
    console.log('PASS [4/8] LINUX adapter transitions to ERROR when daemon is unreachable');
  }

  // 5. LinuxPlatformAdapter rejects launch when emulator not installed
  {
    const mem = createMemoryStorage();
    const mockFetch: typeof fetch = async (input) => {
      const url = String(input);
      if (url.endsWith(LINUX_DAEMON_ROUTES.status)) {
        return jsonResponse({ daemonVersion: '0.1.0', osBase: 'Bazzite 41' });
      }
      if (url.endsWith(LINUX_DAEMON_ROUTES.emulators)) {
        return jsonResponse([
          { emulatorId: 'pcsx2', installed: false, source: 'none', reason: 'Flatpak missing' },
        ]);
      }
      return jsonResponse({}, 404);
    };
    const linux = new LinuxPlatformAdapter({
      endpointUrl: DEFAULT_LINUX_SERVICE_URL,
      fetchImpl: mockFetch,
      storage: mem,
    });
    const conn = await linux.connect();
    assert.equal(conn.status, 'CONNECTED');

    const res = await linux.launchGame({ gameId: 'apex-protocol' });
    assert.equal(res.ok, false);
    assert.equal(res.launched, false);
    if (!res.ok) assert.equal(res.errorCode, 'EMULATOR_NOT_INSTALLED');
    passed += 1;
    console.log('PASS [5/8] LINUX adapter blocks launch with EMULATOR_NOT_INSTALLED');
  }

  // 6. LinuxPlatformAdapter rejects launch when game file unavailable
  {
    const mem = createMemoryStorage();
    const mockFetch: typeof fetch = async (input) => {
      const url = String(input);
      if (url.endsWith(LINUX_DAEMON_ROUTES.status)) {
        return jsonResponse({ daemonVersion: '0.1.0', osBase: 'Fedora Atomic' });
      }
      if (url.endsWith(LINUX_DAEMON_ROUTES.emulators)) {
        return jsonResponse([
          { emulatorId: 'pcsx2', installed: true, source: 'flatpak', detectedVersion: '2.0.2' },
        ]);
      }
      if (url.includes('/availability')) {
        return jsonResponse({ available: false, reason: 'ROM not found on disk' });
      }
      return jsonResponse({}, 404);
    };
    const linux = new LinuxPlatformAdapter({
      endpointUrl: DEFAULT_LINUX_SERVICE_URL,
      fetchImpl: mockFetch,
      storage: mem,
    });
    await linux.connect();
    const res = await linux.launchGame({ gameId: 'apex-protocol' });
    assert.equal(res.ok, false);
    assert.equal(res.launched, false);
    if (!res.ok) assert.equal(res.errorCode, 'GAME_UNAVAILABLE');
    passed += 1;
    console.log('PASS [6/8] LINUX adapter blocks launch with GAME_UNAVAILABLE');
  }

  // 7. LinuxPlatformAdapter succeeds ONLY when all validations pass and daemon confirms
  {
    const mem = createMemoryStorage();
    const mockFetch: typeof fetch = async (input) => {
      const url = String(input);
      if (url.endsWith(LINUX_DAEMON_ROUTES.status)) {
        return jsonResponse({ daemonVersion: '0.1.0', osBase: 'Bazzite 41' });
      }
      if (url.endsWith(LINUX_DAEMON_ROUTES.capabilities)) {
        return jsonResponse({
          hardwareSensors: true,
          powerProfiles: true,
          emulatorDetection: true,
          gameAvailabilityCheck: true,
          nativeGameLaunch: true,
          saveManagement: false,
          atomicUpdates: false,
        });
      }
      if (url.endsWith(LINUX_DAEMON_ROUTES.emulators)) {
        return jsonResponse([
          { emulatorId: 'pcsx2', installed: true, source: 'flatpak', detectedVersion: '2.0.2' },
        ]);
      }
      if (url.includes('/availability')) {
        return jsonResponse({ available: true, resolvedPath: '/var/home/evo/Games/roms/ps2/ApexProtocol.chd' });
      }
      if (url.endsWith(LINUX_DAEMON_ROUTES.launchGame)) {
        return jsonResponse({
          launched: true,
          emulatorId: 'pcsx2',
          command: 'flatpak run net.pcsx2.PCSX2 -fullscreen "/var/home/evo/Games/roms/ps2/ApexProtocol.chd"',
          pid: 4242,
          startedAtIso: '2026-12-18T23:00:00Z',
        });
      }
      return jsonResponse({}, 404);
    };
    const linux = new LinuxPlatformAdapter({
      endpointUrl: DEFAULT_LINUX_SERVICE_URL,
      fetchImpl: mockFetch,
      storage: mem,
    });
    await linux.connect();
    const caps = await linux.getCapabilities();
    assert.equal(caps.nativeGameLaunch, true);
    assert.equal(caps.atomicUpdates, false);

    const launched = await linux.launchGame({ gameId: 'apex-protocol' });
    assert.equal(launched.ok, true);
    if (launched.ok) {
      assert.equal(launched.launched, true);
      assert.equal(launched.pid, 4242);
    }

    linux.disconnect();
    assert.equal(linux.getConnectionState().status, 'DISCONNECTED');
    passed += 1;
    console.log('PASS [7/8] LINUX adapter completes validated launch & disconnect cleanly');
  }

  // 8. Storage separation & v1 -> v2 migration
  {
    const mem = createMemoryStorage();
    mem.setItem(
      'evo_console_os_v010_state',
      JSON.stringify({
        favoriteIds: ['chrono-drift'],
        recentGameIds: ['shadow-circuit'],
        playTimes: { 'chrono-drift': 999 },
        lastPlayedMap: { 'chrono-drift': '2026-12-10T10:00:00Z' },
        settings: { language: 'en' },
        performance: { activeProfile: 'silent' },
      })
    );

    const loaded = loadPersistedState(mem);
    assert.deepEqual(loaded.favoriteIds, ['chrono-drift']);
    assert.deepEqual(loaded.recentGameIds, ['shadow-circuit']);
    assert.equal(loaded.playTimes['chrono-drift'], 999);
    assert.equal(loaded.settings.language, 'en');
    assert.equal(loaded.settings.platformMode, 'demo');
    assert.equal(loaded.performance.activeProfile, 'silent');
    assert.ok(mem.getItem(USER_PREFS_STORAGE_KEY));
    assert.ok(mem.getItem(SYSTEM_DATA_STORAGE_KEY));

    // Clearing system data preserves user preferences
    savePersistedState({ ...loaded, favoriteIds: ['chrono-drift', 'apex-protocol'] }, mem);
    clearSystemData(mem);
    const prefsAfter = loadUserPreferences(mem);
    const sysAfter = loadSystemData(mem);
    assert.deepEqual(prefsAfter.favoriteIds, ['chrono-drift', 'apex-protocol']);
    assert.notDeepEqual(sysAfter.recentGameIds, ['shadow-circuit']);
    passed += 1;
    console.log('PASS [8/8] Storage separates user preferences from system data & migrates v1 cleanly');
  }

  console.log(`\nALL TESTS PASSED (${passed}/8)`);
}

runTests().catch((err) => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});
