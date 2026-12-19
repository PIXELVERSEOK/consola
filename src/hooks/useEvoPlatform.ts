import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PerformanceProfileState } from '../types/evo';
import {
  EmulatorRuntimeStatus,
  GameLaunchRequest,
  GameLaunchResult,
  HardwareDetectionResult,
  PerformanceProfileResult,
  PlatformCapabilities,
  PlatformConnectionState,
  PlatformMode,
} from '../types/platform';
import { createEvoPlatform } from '../services/platforms';
import { emptyLinuxSensors, probeBrowserHardware } from '../services/linuxBridge';

const DEFAULT_CAPABILITIES: PlatformCapabilities = {
  hardwareSensors: false,
  powerProfiles: false,
  emulatorDetection: false,
  gameAvailabilityCheck: false,
  nativeGameLaunch: false,
  saveManagement: false,
  atomicUpdates: false,
};

export function useEvoPlatform(mode: PlatformMode, linuxServiceUrl: string) {
  const platform = useMemo(
    () => createEvoPlatform(mode, { linuxServiceUrl }),
    [mode, linuxServiceUrl]
  );

  const platformRef = useRef(platform);
  platformRef.current = platform;

  const [connection, setConnection] = useState<PlatformConnectionState>(() =>
    platform.getConnectionState()
  );
  const [capabilities, setCapabilities] = useState<PlatformCapabilities>(DEFAULT_CAPABILITIES);
  const [hardware, setHardware] = useState<HardwareDetectionResult>(() => ({
    source: 'browser-only',
    browserProbe: probeBrowserHardware(),
    sensors: emptyLinuxSensors(),
    sensorsAvailable: false,
    unavailableReason: 'Sensores de sistema no disponibles sin conexión al daemon Linux.',
  }));
  const [emulatorStatuses, setEmulatorStatuses] = useState<EmulatorRuntimeStatus[]>([]);

  const refreshDetails = useCallback(async () => {
    const active = platformRef.current;
    const [caps, hw, emus] = await Promise.all([
      active.getCapabilities(),
      active.detectHardware(),
      active.getInstalledEmulators(),
    ]);
    if (platformRef.current !== active) return;
    setCapabilities(caps);
    setHardware(hw);
    setEmulatorStatuses(emus);
  }, []);

  // Reset local snapshots whenever mode or endpoint changes; never pretend Linux is connected.
  useEffect(() => {
    setConnection(platform.getConnectionState());
    void refreshDetails();
  }, [platform, refreshDetails]);

  const connect = useCallback(async () => {
    const active = platformRef.current;
    if (active.mode === 'linux') {
      setConnection({
        ...active.getConnectionState(),
        status: 'CONNECTING',
        errorMessage: null,
      });
    }
    const nextConn = await active.connect();
    if (platformRef.current !== active) return nextConn;
    setConnection(nextConn);
    await refreshDetails();
    return nextConn;
  }, [refreshDetails]);

  const disconnect = useCallback(() => {
    const active = platformRef.current;
    active.disconnect();
    setConnection(active.getConnectionState());
    void refreshDetails();
  }, [refreshDetails]);

  const refreshHardware = useCallback(async () => {
    const active = platformRef.current;
    const hw = await active.detectHardware();
    if (platformRef.current !== active) return hw;
    setHardware(hw);
    return hw;
  }, []);

  const launchGame = useCallback(async (request: GameLaunchRequest): Promise<GameLaunchResult> => {
    return platformRef.current.launchGame(request);
  }, []);

  const applyPerformanceProfile = useCallback(
    async (next: PerformanceProfileState): Promise<PerformanceProfileResult> => {
      return platformRef.current.setPerformanceProfile(next);
    },
    []
  );

  return {
    platform,
    mode,
    connection,
    capabilities,
    hardware,
    emulatorStatuses,
    connect,
    disconnect,
    refreshDetails,
    refreshHardware,
    launchGame,
    applyPerformanceProfile,
  };
}
