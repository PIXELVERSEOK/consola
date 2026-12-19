import os from 'node:os';
import path from 'node:path';
import type { LinuxTelemetrySensors } from '../src/types/platform.ts';
import { safeReadDirSync, safeReadTextSync } from './fsUtils.ts';

export interface DaemonHardwareSnapshot {
  osBase: string;
  platform: NodeJS.Platform;
  arch: string;
  kernelRelease: string;
  cpuModel: string | null;
  cpuLogicalCores: number;
  totalMemoryGb: number;
  freeMemoryGb: number;
  sensors: LinuxTelemetrySensors;
  sensorsAvailable: boolean;
  notes: string;
}

function parseOsRelease(): string {
  if (process.platform !== 'linux') {
    return `${os.type()} ${os.release()} (${process.platform})`;
  }
  const content = safeReadTextSync('/etc/os-release');
  if (!content) return `Linux ${os.release()}`;
  for (const line of content.split(/\r?\n/)) {
    if (line.startsWith('PRETTY_NAME=')) {
      const val = line.slice('PRETTY_NAME='.length).trim();
      return val.replace(/^["']|["']$/g, '') || `Linux ${os.release()}`;
    }
  }
  return `Linux ${os.release()}`;
}

function readCpuTempC(): number | null {
  if (process.platform !== 'linux') return null;

  // Prefer hwmon entries labeled for CPU (k10temp, coretemp, zenpower)
  const hwmonRoot = '/sys/class/hwmon';
  for (const entry of safeReadDirSync(hwmonRoot)) {
    const dir = path.join(hwmonRoot, entry.name);
    const name = safeReadTextSync(path.join(dir, 'name'))?.trim().toLowerCase() ?? '';
    if (name.includes('coretemp') || name.includes('k10temp') || name.includes('zenpower')) {
      const raw = safeReadTextSync(path.join(dir, 'temp1_input'))?.trim();
      if (raw) {
        const milli = Number.parseInt(raw, 10);
        if (Number.isFinite(milli) && milli > 0 && milli < 150000) {
          return Number((milli / 1000).toFixed(1));
        }
      }
    }
  }

  // Fallback to thermal_zone0
  const zoneRaw = safeReadTextSync('/sys/class/thermal/thermal_zone0/temp')?.trim();
  if (zoneRaw) {
    const milli = Number.parseInt(zoneRaw, 10);
    if (Number.isFinite(milli) && milli > 0 && milli < 150000) {
      return Number((milli / 1000).toFixed(1));
    }
  }
  return null;
}

function readGpuTempAndFan(): { gpuTempC: number | null; fanRpm: number | null; powerTdpWatts: number | null } {
  if (process.platform !== 'linux') {
    return { gpuTempC: null, fanRpm: null, powerTdpWatts: null };
  }
  let gpuTempC: number | null = null;
  let fanRpm: number | null = null;
  let powerTdpWatts: number | null = null;

  const hwmonRoot = '/sys/class/hwmon';
  for (const entry of safeReadDirSync(hwmonRoot)) {
    const dir = path.join(hwmonRoot, entry.name);
    const name = safeReadTextSync(path.join(dir, 'name'))?.trim().toLowerCase() ?? '';

    if (gpuTempC === null && (name.includes('amdgpu') || name.includes('nouveau') || name.includes('radeon'))) {
      const rawTemp = safeReadTextSync(path.join(dir, 'temp1_input'))?.trim();
      if (rawTemp) {
        const milli = Number.parseInt(rawTemp, 10);
        if (Number.isFinite(milli) && milli > 0 && milli < 150000) {
          gpuTempC = Number((milli / 1000).toFixed(1));
        }
      }
      const rawPower = safeReadTextSync(path.join(dir, 'power1_average'))?.trim();
      if (rawPower) {
        const microWatts = Number.parseInt(rawPower, 10);
        if (Number.isFinite(microWatts) && microWatts > 0) {
          powerTdpWatts = Number((microWatts / 1_000_000).toFixed(1));
        }
      }
    }

    if (fanRpm === null) {
      const rawFan = safeReadTextSync(path.join(dir, 'fan1_input'))?.trim();
      if (rawFan) {
        const rpm = Number.parseInt(rawFan, 10);
        if (Number.isFinite(rpm) && rpm >= 0 && rpm < 20000) {
          fanRpm = rpm;
        }
      }
    }
  }

  return { gpuTempC, fanRpm, powerTdpWatts };
}

export function probeSystemHardware(): DaemonHardwareSnapshot {
  const cpus = os.cpus();
  const cpuModel = cpus[0]?.model?.trim() || null;
  const totalMemoryGb = Number((os.totalmem() / (1024 * 1024 * 1024)).toFixed(2));
  const freeMemoryGb = Number((os.freemem() / (1024 * 1024 * 1024)).toFixed(2));

  const cpuTempC = readCpuTempC();
  const { gpuTempC, fanRpm, powerTdpWatts } = readGpuTempAndFan();

  const sensors: LinuxTelemetrySensors = {
    cpuTempC,
    gpuTempC,
    cpuUsagePct: null, // Instantaneous CPU% requires dual sampling window
    gpuUsagePct: null,
    powerTdpWatts,
    fanRpm,
  };
  const sensorsAvailable = Object.values(sensors).some((v) => v !== null);

  return {
    osBase: parseOsRelease(),
    platform: process.platform,
    arch: process.arch,
    kernelRelease: os.release(),
    cpuModel,
    cpuLogicalCores: cpus.length,
    totalMemoryGb,
    freeMemoryGb,
    sensors,
    sensorsAvailable,
    notes: sensorsAvailable
      ? 'Sensores leídos directamente de sysfs/hwmon.'
      : process.platform === 'linux'
      ? 'No se detectaron sensores térmicos/ventilador activos en sysfs/hwmon.'
      : 'Telemetría sysfs/hwmon disponible únicamente en Linux.',
  };
}
