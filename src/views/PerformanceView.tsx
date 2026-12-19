import { RefreshCw } from 'lucide-react';
import { Language, PerformanceProfileId, PerformanceProfileState } from '../types/evo';
import { HardwareDetectionResult, PerformanceProfileResult } from '../types/platform';
import { PLANNED_LINUX_SERVICES } from '../services/linuxBridge';
import { Dictionary } from '../data/i18n';

interface PerformanceViewProps {
  performance: PerformanceProfileState;
  hardware: HardwareDetectionResult;
  profileFeedback: PerformanceProfileResult | null;
  language: Language;
  dict: Dictionary;
  onRefreshHardware: () => Promise<HardwareDetectionResult>;
  onUpdatePerformance: (next: PerformanceProfileState) => void;
}

export function PerformanceView({
  performance,
  hardware,
  profileFeedback,
  language,
  dict,
  onRefreshHardware,
  onUpdatePerformance,
}: PerformanceViewProps) {
  const probe = hardware.browserProbe;
  const sensors = hardware.sensors;

  const profiles: {
    id: PerformanceProfileId;
    name: string;
    desc: string;
    tdpHint: string;
    tier: number;
  }[] = [
    {
      id: 'silent',
      name: dict.performance.profileSilent,
      desc: dict.performance.profileSilentDesc,
      tdpHint: '10–15 W',
      tier: 1,
    },
    {
      id: 'balanced',
      name: dict.performance.profileBalanced,
      desc: dict.performance.profileBalancedDesc,
      tdpHint: '18–28 W',
      tier: 2,
    },
    {
      id: 'performance',
      name: dict.performance.profilePerf,
      desc: dict.performance.profilePerfDesc,
      tdpHint: '35–54 W',
      tier: 3,
    },
    {
      id: 'custom',
      name: dict.performance.profileCustom,
      desc: dict.performance.profileCustomDesc,
      tdpHint: `${performance.customTdpWatts} W`,
      tier: 4,
    },
  ];

  const sensorMetrics = [
    {
      label: dict.performance.cpuUsage,
      source: 'procfs / /proc/stat',
      raw: sensors.cpuUsagePct,
      formatted: sensors.cpuUsagePct !== null ? `${sensors.cpuUsagePct.toFixed(0)}%` : null,
      max: 100,
    },
    {
      label: dict.performance.gpuUsage,
      source: 'DRM / amdgpu_top / nvidia-smi',
      raw: sensors.gpuUsagePct,
      formatted: sensors.gpuUsagePct !== null ? `${sensors.gpuUsagePct.toFixed(0)}%` : null,
      max: 100,
    },
    {
      label: dict.performance.cpuTemp,
      source: 'lm-sensors / k10temp / coretemp',
      raw: sensors.cpuTempC,
      formatted: sensors.cpuTempC !== null ? `${sensors.cpuTempC.toFixed(1)} °C` : null,
      max: 105,
    },
    {
      label: dict.performance.gpuTemp,
      source: 'sysfs hwmon (edge/junction)',
      raw: sensors.gpuTempC,
      formatted: sensors.gpuTempC !== null ? `${sensors.gpuTempC.toFixed(1)} °C` : null,
      max: 105,
    },
    {
      label: dict.performance.powerTdp,
      source: 'RAPL / powercap / ryzenadj',
      raw: sensors.powerTdpWatts,
      formatted: sensors.powerTdpWatts !== null ? `${sensors.powerTdpWatts.toFixed(1)} W` : null,
      max: 65,
    },
    {
      label: dict.performance.fanSpeed,
      source: 'hwmon fan*_input',
      raw: sensors.fanRpm,
      formatted: sensors.fanRpm !== null ? `${Math.round(sensors.fanRpm)} RPM` : null,
      max: 5000,
    },
  ];

  return (
    <div className="evo-view-enter evo-ambient-top">
      <div className="mx-auto max-w-[1640px] space-y-12 px-5 py-10 sm:px-8 lg:px-14">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="font-display text-5xl font-extrabold tracking-tight text-[#F4F4F6] sm:text-6xl">
              {dict.performance.title}
            </h1>
            <p className="mt-2 max-w-3xl text-sm text-[#8C93A3]">
              {dict.performance.subtitle} {dict.performance.honestyBanner}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void onRefreshHardware()}
            className="flex h-10 items-center gap-2 self-start bg-white/[0.06] px-4 text-xs font-semibold text-[#F4F4F6] transition-colors hover:bg-white/[0.12] hover:text-[#F5E100] sm:self-auto whitespace-nowrap shrink-0"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{dict.performance.refreshProbe}</span>
          </button>
        </div>

        {/* REAL BROWSER HARDWARE STRIP — bold editorial figures */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-white/[0.07] pb-2.5">
            <h2 className="font-display text-3xl font-bold tracking-wide text-[#F4F4F6]">
              {dict.performance.detectedSection}
            </h2>
            <span className="font-mono-tabular text-[11px] text-[#0EA5FF]">
              {probe.platformHint} · {probe.userAgentSummary}
            </span>
          </div>

          <div className="grid gap-8 pt-2 sm:grid-cols-2 lg:grid-cols-4">
            <div className="border-t border-white/[0.12] pt-4">
              <p className="text-xs text-[#8C93A3]">{dict.performance.cpuCores}</p>
              <p className="font-display mt-2 text-6xl font-extrabold tracking-tight text-[#F4F4F6] tabular-nums">
                {probe.cpuLogicalCores !== null ? probe.cpuLogicalCores : '—'}
              </p>
              <p className="font-mono-tabular mt-1 text-[11px] text-[#6E7687]">
                navigator.hardwareConcurrency
              </p>
            </div>
            <div className="border-t border-white/[0.12] pt-4">
              <p className="text-xs text-[#8C93A3]">{dict.performance.ramApprox}</p>
              <p className="font-display mt-2 text-6xl font-extrabold tracking-tight text-[#F4F4F6] tabular-nums">
                {probe.approxRamGb !== null ? `~${probe.approxRamGb}` : '—'}
                {probe.approxRamGb !== null && (
                  <span className="ml-1 text-2xl font-semibold text-[#8C93A3]">GB</span>
                )}
              </p>
              <p className="mt-1 text-[11px] text-[#6E7687]">
                {probe.approxRamGb !== null
                  ? 'navigator.deviceMemory'
                  : dict.performance.notAvailableWeb}
              </p>
            </div>
            <div className="border-t border-white/[0.12] pt-4">
              <p className="text-xs text-[#8C93A3]">{dict.performance.displayInfo}</p>
              <p className="font-display mt-2 text-4xl font-extrabold tracking-tight text-[#F4F4F6] tabular-nums sm:text-5xl">
                {probe.screenResolution}
              </p>
              <p className="font-mono-tabular mt-2 text-[11px] text-[#6E7687]">
                DPR {probe.devicePixelRatio}x
              </p>
            </div>
            <div className="border-t border-white/[0.12] pt-4">
              <p className="text-xs text-[#8C93A3]">{dict.performance.gpuWebgl}</p>
              <p className="mt-3 line-clamp-2 text-base leading-snug font-semibold text-[#F4F4F6]">
                {probe.gpuRenderer || dict.performance.notAvailableWeb}
              </p>
              <p className="mt-1.5 truncate text-[11px] text-[#6E7687]">
                {probe.gpuVendor || 'WEBGL_debug_renderer_info'}
              </p>
            </div>
          </div>
        </section>

        {/* PRECISION TELEMETRY BAY — unlit tracks when null, honest real values when connected */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-white/[0.07] pb-2.5">
            <h2 className="font-display text-3xl font-bold tracking-wide text-[#F4F4F6]">
              {dict.performance.unavailableSection}
            </h2>
            <span className="font-mono-tabular text-[11px] text-[#8C93A3]">
              {hardware.sensorsAvailable
                ? 'Source: evo-daemon (Linux)'
                : dict.performance.requiresDaemon}
            </span>
          </div>

          <div className="grid gap-x-8 gap-y-6 bg-[#0C0E13] p-6 ring-1 ring-inset ring-white/[0.06] sm:grid-cols-2 lg:grid-cols-3 sm:p-8">
            {sensorMetrics.map((metric) => {
              const pct =
                metric.raw !== null ? Math.min(100, Math.max(0, (metric.raw / metric.max) * 100)) : 0;
              return (
                <div key={metric.label} className="space-y-2.5">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="text-xs font-medium text-[#9CA3AF]">{metric.label}</span>
                    <span
                      className={`font-mono-tabular text-lg font-semibold ${
                        metric.formatted !== null ? 'text-[#0EA5FF]' : 'text-[#6E7687]'
                      }`}
                    >
                      {metric.formatted ?? '—'}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
                    {metric.raw !== null && (
                      <div
                        className="h-full rounded-full bg-[#0EA5FF] transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    )}
                  </div>
                  <p className="text-[11px] text-[#6E7687]">
                    {metric.formatted !== null
                      ? metric.source
                      : `${dict.performance.notAvailableWeb} · ${metric.source}`}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* POWER PROFILES */}
        <section className="space-y-5">
          <h2 className="font-display border-b border-white/[0.07] pb-2.5 text-3xl font-bold tracking-wide text-[#F4F4F6]">
            {dict.performance.profilesSection}
          </h2>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {profiles.map((prof) => {
              const isActive = performance.activeProfile === prof.id;
              return (
                <button
                  key={prof.id}
                  type="button"
                  onClick={() => onUpdatePerformance({ ...performance, activeProfile: prof.id })}
                  className={`evo-tile flex flex-col justify-between p-6 text-left ${
                    isActive
                      ? 'bg-[#141720] ring-2 ring-inset ring-[#F5E100]'
                      : 'bg-[#0C0E13] ring-1 ring-inset ring-white/[0.06] hover:bg-[#141720]'
                  }`}
                >
                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <span
                        className={`font-display text-3xl font-bold ${
                          isActive ? 'text-[#F5E100]' : 'text-[#F4F4F6]'
                        }`}
                      >
                        {prof.name}
                      </span>
                      <span className="font-mono-tabular text-xs font-medium text-[#0EA5FF]">
                        {prof.tdpHint}
                      </span>
                    </div>
                    {/* Subtle energy tier bar */}
                    <div className="mt-3 flex gap-1.5" aria-hidden="true">
                      {[1, 2, 3, 4].map((step) => (
                        <span
                          key={step}
                          className={`h-1 flex-1 ${
                            step <= prof.tier
                              ? isActive
                                ? 'bg-[#F5E100]'
                                : 'bg-[#0EA5FF]/70'
                              : 'bg-white/[0.08]'
                          }`}
                        />
                      ))}
                    </div>
                    <p className="mt-4 text-xs leading-relaxed text-[#9CA3AF]">{prof.desc}</p>
                  </div>
                  <p
                    className={`mt-5 text-[11px] font-semibold ${
                      isActive ? 'text-[#F5E100]' : 'text-[#6E7687]'
                    }`}
                  >
                    {isActive
                      ? language === 'es'
                        ? 'Perfil activo'
                        : 'Active profile'
                      : language === 'es'
                      ? 'Seleccionar perfil'
                      : 'Select profile'}
                  </p>
                </button>
              );
            })}
          </div>

          {profileFeedback && (
            <p className="bg-[#0C0E13] px-5 py-3.5 text-xs text-[#C9CED8] ring-1 ring-inset ring-white/[0.07]">
              {profileFeedback.message}
              {profileFeedback.error ? ` (${profileFeedback.error})` : ''}
            </p>
          )}

          {performance.activeProfile === 'custom' && (
            <div className="grid gap-6 bg-[#0C0E13] p-6 ring-1 ring-inset ring-white/[0.07] sm:grid-cols-2 lg:grid-cols-4 sm:p-8">
              <label className="space-y-3 text-xs">
                <span className="flex justify-between text-[#9CA3AF]">
                  <span>{dict.performance.targetTdp}</span>
                  <span className="font-mono-tabular font-semibold text-[#F5E100]">
                    {performance.customTdpWatts} W
                  </span>
                </span>
                <input
                  type="range"
                  min={8}
                  max={65}
                  value={performance.customTdpWatts}
                  onChange={(e) =>
                    onUpdatePerformance({
                      ...performance,
                      customTdpWatts: Number(e.target.value),
                    })
                  }
                  className="evo-slider w-full"
                />
              </label>

              <label className="space-y-2 text-xs">
                <span className="block text-[#9CA3AF]">{dict.performance.fpsCap}</span>
                <select
                  value={performance.customFpsCap}
                  onChange={(e) =>
                    onUpdatePerformance({
                      ...performance,
                      customFpsCap: Number(e.target.value),
                    })
                  }
                  className="font-mono-tabular h-10 w-full bg-[#070709] px-3 text-sm text-[#F4F4F6] ring-1 ring-inset ring-white/[0.09] focus:ring-[#F5E100] focus:outline-none"
                >
                  <option value={30}>30 FPS</option>
                  <option value={40}>40 FPS</option>
                  <option value={60}>60 FPS</option>
                  <option value={90}>90 FPS</option>
                  <option value={120}>120 FPS</option>
                </select>
              </label>

              <label className="space-y-2 text-xs">
                <span className="block text-[#9CA3AF]">{dict.performance.cpuGovernor}</span>
                <select
                  value={performance.customGovernor}
                  onChange={(e) =>
                    onUpdatePerformance({
                      ...performance,
                      customGovernor: e.target.value as 'powersave' | 'schedutil' | 'performance',
                    })
                  }
                  className="h-10 w-full bg-[#070709] px-3 text-sm text-[#F4F4F6] ring-1 ring-inset ring-white/[0.09] focus:ring-[#F5E100] focus:outline-none"
                >
                  <option value="powersave">powersave</option>
                  <option value="schedutil">schedutil</option>
                  <option value="performance">performance</option>
                </select>
              </label>

              <label className="space-y-2 text-xs">
                <span className="block text-[#9CA3AF]">{dict.performance.fanCurve}</span>
                <select
                  value={performance.customFanCurve}
                  onChange={(e) =>
                    onUpdatePerformance({
                      ...performance,
                      customFanCurve: e.target.value as 'quiet' | 'standard' | 'aggressive',
                    })
                  }
                  className="h-10 w-full bg-[#070709] px-3 text-sm text-[#F4F4F6] ring-1 ring-inset ring-white/[0.09] focus:ring-[#F5E100] focus:outline-none"
                >
                  <option value="quiet">Quiet</option>
                  <option value="standard">Standard</option>
                  <option value="aggressive">Aggressive</option>
                </select>
              </label>
            </div>
          )}
        </section>

        {/* Future Linux IPC Table — clean borderless hairlines */}
        <section className="space-y-4">
          <h2 className="font-display border-b border-white/[0.07] pb-2.5 text-3xl font-bold tracking-wide text-[#F4F4F6]">
            {dict.performance.architectureTitle}
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead className="border-b border-white/[0.08] text-[#6E7687]">
                <tr>
                  <th className="py-3 pr-4 font-medium">Endpoint IPC / API</th>
                  <th className="px-4 py-3 font-medium">Linux Component</th>
                  <th className="px-4 py-3 font-medium">Function</th>
                  <th className="py-3 pl-4 text-right font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {PLANNED_LINUX_SERVICES.map((svc) => (
                  <tr key={svc.id} className="transition-colors hover:bg-white/[0.02]">
                    <td className="font-mono-tabular py-3.5 pr-4 text-[#D1D5DB]">{svc.endpoint}</td>
                    <td className="px-4 py-3.5 text-[#0EA5FF]">{svc.linuxComponent}</td>
                    <td className="px-4 py-3.5 text-[#8C93A3]">
                      {language === 'es' ? svc.purposeEs : svc.purposeEn}
                    </td>
                    <td className="py-3.5 pl-4 text-right font-mono-tabular text-[#6E7687]">
                      Pending
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
