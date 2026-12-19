import { BrowserHardwareProbe } from '../types/evo';
import { LinuxTelemetrySensors } from '../types/platform';

/**
 * Default loopback endpoint for the future local EVO Linux HTTP daemon (not implemented in this web app).
 */
export const DEFAULT_LINUX_SERVICE_URL = 'http://127.0.0.1:47610';

/**
 * Planned HTTP contract paths for the future local EVO Linux daemon.
 * None of these endpoints are implemented inside this frontend repository.
 */
export const LINUX_DAEMON_ROUTES = {
  status: '/v1/status',
  capabilities: '/v1/capabilities',
  hardware: '/v1/hardware',
  emulators: '/v1/emulators',
  gameAvailability: (gameId: string) => `/v1/games/${encodeURIComponent(gameId)}/availability`,
  launchGame: '/v1/games/launch',
  performanceProfile: '/v1/performance/profile',
} as const;

export interface EvoLinuxServiceSpec {
  id: string;
  endpoint: string;
  linuxComponent: string;
  purposeEs: string;
  purposeEn: string;
  implemented: false;
}

export const PLANNED_LINUX_SERVICES: EvoLinuxServiceSpec[] = [
  {
    id: 'hwmon',
    endpoint: `GET ${LINUX_DAEMON_ROUTES.hardware}`,
    linuxComponent: 'sysfs / lm-sensors / DRM / AMDGPU',
    purposeEs: 'Lectura real de temperaturas CPU/GPU, frecuencias, carga y velocidad de ventiladores.',
    purposeEn: 'Real CPU/GPU temperature, clock speed, load, and fan RPM telemetry.',
    implemented: false,
  },
  {
    id: 'power',
    endpoint: `GET/POST ${LINUX_DAEMON_ROUTES.performanceProfile}`,
    linuxComponent: 'power-profiles-daemon / ryzenadj / cpufreq',
    purposeEs: 'Aplicación real de límites TDP, gobernadores CPU y curvas térmicas.',
    purposeEn: 'Real TDP limits, CPU governors, and thermal fan curves.',
    implemented: false,
  },
  {
    id: 'launcher',
    endpoint: `POST ${LINUX_DAEMON_ROUTES.launchGame}`,
    linuxComponent: 'Flatpak / Gamescope / RetroArch / PCSX2 / RPCS3',
    purposeEs: 'Ejecución de emuladores instalados bajo sesión Wayland/Gamescope.',
    purposeEn: 'Launching installed emulators under Wayland / Gamescope session.',
    implemented: false,
  },
  {
    id: 'input',
    endpoint: 'WS /v1/input/events (futuro)',
    linuxComponent: 'SDL3 / udev / evdev',
    purposeEs: 'Detección universal de mandos Xbox, DualSense, DualShock y giroscopio.',
    purposeEn: 'Universal Xbox, DualSense, DualShock, and gyroscope input management.',
    implemented: false,
  },
  {
    id: 'saves',
    endpoint: 'GET /v1/saves (futuro)',
    linuxComponent: 'XDG directories / Syncthing (opcional)',
    purposeEs: 'Gestión centralizada y copias de seguridad de partidas guardadas.',
    purposeEn: 'Centralized save-state management and optional backups.',
    implemented: false,
  },
  {
    id: 'ostree',
    endpoint: `GET ${LINUX_DAEMON_ROUTES.status}`,
    linuxComponent: 'rpm-ostree / bootc (Fedora Atomic / Bazzite)',
    purposeEs: 'Estado del daemon y comprobación futura de actualizaciones atómicas.',
    purposeEn: 'Daemon status and future atomic OS update checks.',
    implemented: false,
  },
];

export function emptyLinuxSensors(): LinuxTelemetrySensors {
  return {
    cpuTempC: null,
    gpuTempC: null,
    cpuUsagePct: null,
    gpuUsagePct: null,
    powerTdpWatts: null,
    fanRpm: null,
  };
}

/**
 * Validates and normalizes the local Linux daemon HTTP base URL.
 * Rejects embedded credentials and unsupported protocols.
 */
export function normalizeLinuxServiceUrl(raw: string): { ok: true; url: string } | { ok: false; error: string } {
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (!trimmed) {
    return { ok: false, error: 'La URL del servicio local está vacía.' };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { ok: false, error: 'Solo se admiten protocolos http:// o https://.' };
    }
    if (parsed.username || parsed.password) {
      return { ok: false, error: 'La URL del servicio no debe contener credenciales.' };
    }
    return { ok: true, url: `${parsed.origin}${parsed.pathname.replace(/\/+$/, '')}` };
  } catch {
    return { ok: false, error: 'Formato de URL inválido para el servicio local.' };
  }
}

function summarizeUserAgent(ua: string): string {
  if (ua.includes('Edg/')) return 'Edge';
  if (ua.includes('Firefox/')) return 'Firefox';
  if (ua.includes('Chrome/')) return 'Chromium / Chrome';
  if (ua.includes('Safari/')) return 'Safari';
  return 'Web Engine';
}

function readWebGLGpu(): { renderer: string | null; vendor: string | null } {
  try {
    if (typeof document === 'undefined') return { renderer: null, vendor: null };
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
    if (!gl || !(gl instanceof WebGLRenderingContext)) {
      return { renderer: null, vendor: null };
    }
    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    if (!debugInfo) {
      return { renderer: null, vendor: null };
    }
    const renderer = gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL);
    const vendor = gl.getParameter(debugInfo.UNMASKED_VENDOR_WEBGL);
    return {
      renderer: typeof renderer === 'string' && renderer.trim() ? renderer : null,
      vendor: typeof vendor === 'string' && vendor.trim() ? vendor : null,
    };
  } catch {
    return { renderer: null, vendor: null };
  }
}

/**
 * Probes ONLY real properties exposed by the runtime environment.
 * Safe in non-DOM test contexts (Node/tsx). Never fabricates temperatures, loads, or TDP.
 */
export function probeBrowserHardware(): BrowserHardwareProbe {
  const hasNav = typeof navigator !== 'undefined';
  const nav = (hasNav ? navigator : {}) as Partial<Navigator> & {
    deviceMemory?: number;
    userAgentData?: { platform?: string };
  };
  const hasWin = typeof window !== 'undefined' && typeof window.screen !== 'undefined';
  const gpu = readWebGLGpu();

  return {
    mode: 'browser-demo',
    cpuLogicalCores: typeof nav.hardwareConcurrency === 'number' ? nav.hardwareConcurrency : null,
    approxRamGb: typeof nav.deviceMemory === 'number' ? nav.deviceMemory : null,
    gpuRenderer: gpu.renderer,
    gpuVendor: gpu.vendor,
    screenResolution: hasWin ? `${window.screen.width} × ${window.screen.height}` : 'Unknown',
    devicePixelRatio: hasWin ? Number((window.devicePixelRatio || 1).toFixed(2)) : 1,
    platformHint: nav.userAgentData?.platform || nav.platform || 'Unknown',
    userAgentSummary: typeof nav.userAgent === 'string' ? summarizeUserAgent(nav.userAgent) : 'Non-browser runtime',
    onlineStatus: typeof nav.onLine === 'boolean' ? nav.onLine : false,
    measuredAtIso: new Date().toISOString(),
  };
}
