import { useEffect, useState } from 'react';
import { Activity, Cpu, Fan, Gauge, RefreshCw, Thermometer } from 'lucide-react';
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

interface TelemetrySample {
  id: number;
  atIso: string;
  source: 'browser-only' | 'linux-daemon';
  cpuUsagePct: number | null;
  gpuUsagePct: number | null;
  cpuTempC: number | null;
  gpuTempC: number | null;
  powerTdpWatts: number | null;
  fanRpm: number | null;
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

  const [history, setHistory] = useState<TelemetrySample[]>(() => [
    {
      id: 1,
      atIso: hardware.browserProbe.measuredAtIso,
      source: hardware.source,
      cpuUsagePct: hardware.sensors.cpuUsagePct,
      gpuUsagePct: hardware.sensors.gpuUsagePct,
      cpuTempC: hardware.sensors.cpuTempC,
      gpuTempC: hardware.sensors.gpuTempC,
      powerTdpWatts: hardware.sensors.powerTdpWatts,
      fanRpm: hardware.sensors.fanRpm,
    },
  ]);

  // Append genuine readings whenever hardware object updates
  useEffect(() => {
    setHistory((prev) => {
      const nextSample: TelemetrySample = {
        id: Date.now(),
        atIso: hardware.browserProbe.measuredAtIso,
        source: hardware.source,
        cpuUsagePct: hardware.sensors.cpuUsagePct,
        gpuUsagePct: hardware.sensors.gpuUsagePct,
        cpuTempC: hardware.sensors.cpuTempC,
        gpuTempC: hardware.sensors.gpuTempC,
        powerTdpWatts: hardware.sensors.powerTdpWatts,
        fanRpm: hardware.sensors.fanRpm,
      };
      if (prev.length > 0 && prev[prev.length - 1].atIso === nextSample.atIso) {
        return prev;
      }
      return [...prev, nextSample].slice(-12);
    });
  }, [hardware]);

  const handleRefresh = async () => {
    await onRefreshHardware();
  };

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

  const diagnosticCards = [
    {
      id: 'cpu',
      title: 'CPU',
      icon: Cpu,
      primaryLabel: dict.performance.cpuUsage,
      primaryVal: sensors.cpuUsagePct,
      primaryUnit: '%',
      primaryMax: 100,
      secondaryLabel: dict.performance.cpuTemp,
      secondaryVal: sensors.cpuTempC,
      secondaryUnit: '°C',
      secondarySource: 'k10temp / coretemp',
      historyKey: 'cpuUsagePct' as const,
      accent: '#F5E100',
    },
    {
      id: 'gpu',
      title: 'GPU',
      icon: Gauge,
      primaryLabel: dict.performance.gpuUsage,
      primaryVal: sensors.gpuUsagePct,
      primaryUnit: '%',
      primaryMax: 100,
      secondaryLabel: dict.performance.gpuTemp,
      secondaryVal: sensors.gpuTempC,
      secondaryUnit: '°C',
      secondarySource: 'DRM / amdgpu_top',
      historyKey: 'gpuUsagePct' as const,
      accent: '#0EA5FF',
    },
    {
      id: 'thermal',
      title: language === 'es' ? 'Energía y térmica' : 'Power & thermal',
      icon: Thermometer,
      primaryLabel: dict.performance.powerTdp,
      primaryVal: sensors.powerTdpWatts,
      primaryUnit: 'W',
      primaryMax: 65,
      secondaryLabel: dict.performance.fanSpeed,
      secondaryVal: sensors.fanRpm,
      secondaryUnit: 'RPM',
      secondarySource: 'RAPL / hwmon',
      historyKey: 'powerTdpWatts' as const,
      accent: '#F5E100',
    },
  ];

  const renderSparkline = (
    values: (number | null)[],
    max: number,
    stroke: string
  ) => {
    const hasRealData = values.some((v) => v !== null);
    if (!hasRealData) {
      return (
        <div className="flex h-16 items-center justify-center border-y border-dashed border-white/[0.1] bg-[#070709]/65 px-3">
          <span className="font-mono-tabular text-[11px] tracking-[0.06em] text-[#8C93A3]">
            {language === 'es' ? 'SIN TELEMETRÍA DEL DAEMON' : 'NO DAEMON TELEMETRY'}
          </span>
        </div>
      );
    }

    const w = 280;
    const h = 56;
    const denom = Math.max(1, values.length - 1);
    const points = values
      .map((val, idx) => {
        const x = (idx / denom) * w;
        const clamped = val !== null ? Math.min(max, Math.max(0, val)) : 0;
        const y = h - 4 - (clamped / max) * (h - 8);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');

    return (
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="h-16 w-full border-y border-white/[0.06] bg-[#070709]/60"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <polyline
          fill="none"
          stroke={stroke}
          strokeWidth="2"
          strokeLinejoin="miter"
          points={points}
        />
      </svg>
    );
  };

  return (
    <div className="evo-view-enter evo-ambient-top">
      <div className="mx-auto max-w-[2040px] space-y-10 px-4 py-8 sm:px-6 lg:px-10 2xl:px-14">
        {/* Header */}
        <header className="flex flex-col justify-between gap-4 border-b border-white/[0.07] pb-6 md:flex-row md:items-end">
          <div>
            <h1 className="font-display text-5xl font-extrabold tracking-tight text-[#F4F4F6] sm:text-6xl">
              {dict.performance.title}
            </h1>
            <p className="mt-2 max-w-3xl text-sm text-[#9CA3AF]">
              {dict.performance.subtitle} {dict.performance.honestyBanner}
            </p>
          </div>
          <div className="flex items-center gap-3 self-start md:self-auto">
            <span className="font-mono-tabular text-xs font-semibold text-[#0EA5FF]">
              {hardware.sensorsAvailable ? 'DAEMON · LIVE' : 'BROWSER · READ-ONLY'}
            </span>
            <button
              type="button"
              onClick={() => void handleRefresh()}
              className="flex h-11 items-center gap-2 bg-white/[0.08] px-4 text-xs font-semibold text-[#F4F4F6] transition-colors hover:bg-[#F5E100] hover:text-[#070709] whitespace-nowrap shrink-0"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{dict.performance.refreshProbe}</span>
            </button>
          </div>
        </header>

        {/* TOP HARDWARE SNAPSHOT (Real Browser Properties Only) */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="border-t-2 border-[#F5E100]/60 bg-[#0C0E13] p-5">
            <p className="text-xs font-medium text-[#9CA3AF]">{dict.performance.cpuCores}</p>
            <p className="font-display mt-1 text-5xl font-extrabold text-[#F4F4F6] tabular-nums">
              {probe.cpuLogicalCores !== null ? probe.cpuLogicalCores : '—'}
            </p>
            <p className="font-mono-tabular mt-1 text-[11px] text-[#8C93A3]">
              navigator.hardwareConcurrency
            </p>
          </div>
          <div className="border-t-2 border-[#0EA5FF]/60 bg-[#0C0E13] p-5">
            <p className="text-xs font-medium text-[#9CA3AF]">{dict.performance.ramApprox}</p>
            <p className="font-display mt-1 text-5xl font-extrabold text-[#F4F4F6] tabular-nums">
              {probe.approxRamGb !== null ? `~${probe.approxRamGb}` : '—'}
              {probe.approxRamGb !== null && (
                <span className="ml-1 text-xl font-semibold text-[#9CA3AF]">GB</span>
              )}
            </p>
            <p className="mt-1 text-[11px] text-[#8C93A3]">
              {probe.approxRamGb !== null
                ? 'navigator.deviceMemory'
                : dict.performance.notAvailableWeb}
            </p>
          </div>
          <div className="border-t-2 border-white/[0.16] bg-[#0C0E13] p-5">
            <p className="text-xs font-medium text-[#9CA3AF]">{dict.performance.displayInfo}</p>
            <p className="font-display mt-2 text-4xl font-extrabold text-[#F4F4F6] tabular-nums">
              {probe.screenResolution}
            </p>
            <p className="font-mono-tabular mt-1 text-[11px] text-[#8C93A3]">
              DPR {probe.devicePixelRatio}x
            </p>
          </div>
          <div className="border-t-2 border-[#0EA5FF]/60 bg-[#0C0E13] p-5">
            <p className="text-xs font-medium text-[#9CA3AF]">{dict.performance.gpuWebgl}</p>
            <p className="mt-2 line-clamp-2 text-sm leading-snug font-semibold text-[#F4F4F6]">
              {probe.gpuRenderer || dict.performance.notAvailableWeb}
            </p>
            <p className="mt-1 truncate text-[11px] text-[#8C93A3]">
              {probe.gpuVendor || 'WEBGL_debug_renderer_info'}
            </p>
          </div>
        </section>

        {/* DIAGNOSTIC TELEMETRY CONSOLE (CPU / GPU / POWER & THERMAL + SPARKLINES) */}
        <section className="grid gap-5 lg:grid-cols-3">
          {diagnosticCards.map((card) => {
            const Icon = card.icon;
            const pct =
              card.primaryVal !== null
                ? Math.min(100, Math.max(0, (card.primaryVal / card.primaryMax) * 100))
                : 0;
            const series = history.map((s) => s[card.historyKey]);
            return (
              <div
                key={card.id}
                className="flex flex-col justify-between gap-5 bg-[#0C0E13] p-6"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <Icon className="h-4.5 w-4.5" style={{ color: card.accent }} aria-hidden="true" />
                    <h2 className="font-display text-2xl font-bold tracking-wide text-[#F4F4F6]">
                      {card.title}
                    </h2>
                  </div>
                  <span className="font-mono-tabular text-[11px] text-[#8C93A3]">
                    {card.secondarySource}
                  </span>
                </div>

                {/* Primary Resource Gauge */}
                <div className="space-y-2">
                  <div className="flex items-baseline justify-between">
                    <span className="text-xs text-[#9CA3AF]">{card.primaryLabel}</span>
                    <span
                      className={`font-display text-4xl font-extrabold tabular-nums ${
                        card.primaryVal !== null ? 'text-[#F4F4F6]' : 'text-[#8C93A3]'
                      }`}
                    >
                      {card.primaryVal !== null
                        ? `${card.primaryVal.toFixed(card.primaryUnit === 'W' ? 1 : 0)}${card.primaryUnit}`
                        : '—'}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden bg-white/[0.07]">
                    {card.primaryVal !== null && (
                      <div
                        className="h-full transition-all duration-300"
                        style={{ width: `${pct}%`, backgroundColor: card.accent }}
                      />
                    )}
                  </div>
                </div>

                {/* Real Session Sparkline */}
                {renderSparkline(series, card.primaryMax, card.accent)}

                {/* Secondary Readout */}
                <div className="flex items-center justify-between border-t border-white/[0.06] pt-3 text-xs">
                  <span className="flex items-center gap-1.5 text-[#8C93A3]">
                    {card.id === 'thermal' && <Fan className="h-3.5 w-3.5" aria-hidden="true" />}
                    {card.secondaryLabel}
                  </span>
                  <span className="font-mono-tabular font-semibold text-[#D1D5DB]">
                    {card.secondaryVal !== null
                      ? `${card.secondaryVal.toFixed(card.secondaryUnit === 'RPM' ? 0 : 1)} ${card.secondaryUnit}`
                      : dict.performance.notAvailableWeb}
                  </span>
                </div>
              </div>
            );
          })}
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
                      ? 'bg-[#141824] ring-2 ring-inset ring-[#F5E100]'
                      : 'bg-[#0C0E13] ring-1 ring-inset ring-white/[0.06] hover:bg-[#121620]'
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
                    className={`mt-5 text-xs font-semibold ${
                      isActive ? 'text-[#F5E100]' : 'text-[#8C93A3]'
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

        {/* REAL SESSION MEASUREMENT HISTORY + IPC ARCHITECTURE */}
        <section className="grid gap-8 xl:grid-cols-2">
          <div className="space-y-3">
            <div className="flex items-center gap-2 border-b border-white/[0.07] pb-2.5">
              <Activity className="h-4.5 w-4.5 text-[#0EA5FF]" aria-hidden="true" />
              <h2 className="font-display text-3xl font-bold tracking-wide text-[#F4F4F6]">
                {language === 'es' ? 'Historial de mediciones' : 'Measurement history'}
              </h2>
            </div>
            <div className="overflow-x-auto bg-[#0C0E13]">
              <table className="w-full min-w-[440px] text-left text-xs">
                <thead className="border-b border-white/[0.07] text-[#9CA3AF]">
                  <tr>
                    <th className="px-4 py-3 font-medium">
                      {language === 'es' ? 'Hora' : 'Time'}
                    </th>
                    <th className="px-3 py-3 font-medium">
                      {language === 'es' ? 'Origen' : 'Source'}
                    </th>
                    <th className="px-3 py-3 text-right font-medium">CPU</th>
                    <th className="px-3 py-3 text-right font-medium">GPU</th>
                    <th className="px-4 py-3 text-right font-medium">TDP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05] font-mono-tabular">
                  {[...history].reverse().map((sample) => (
                    <tr key={sample.id}>
                      <td className="px-4 py-3 text-[#E5E7EB]">
                        {new Date(sample.atIso).toLocaleTimeString()}
                      </td>
                      <td className="px-3 py-3 text-[#9CA3AF]">
                        {sample.source === 'linux-daemon' ? 'linux' : 'browser'}
                      </td>
                      <td className="px-3 py-3 text-right text-[#F5E100]">
                        {sample.cpuUsagePct !== null ? `${sample.cpuUsagePct.toFixed(0)}%` : '—'}
                      </td>
                      <td className="px-3 py-3 text-right text-[#0EA5FF]">
                        {sample.gpuUsagePct !== null ? `${sample.gpuUsagePct.toFixed(0)}%` : '—'}
                      </td>
                      <td className="px-4 py-3 text-right text-[#D1D5DB]">
                        {sample.powerTdpWatts !== null ? `${sample.powerTdpWatts.toFixed(1)}W` : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="font-display border-b border-white/[0.07] pb-2.5 text-3xl font-bold tracking-wide text-[#F4F4F6]">
              {dict.performance.architectureTitle}
            </h2>
            <div className="overflow-x-auto bg-[#0C0E13]">
              <table className="w-full min-w-[460px] text-left text-xs">
                <thead className="border-b border-white/[0.07] text-[#9CA3AF]">
                  <tr>
                    <th className="px-4 py-3 font-medium">Endpoint</th>
                    <th className="px-3 py-3 font-medium">Linux</th>
                    <th className="px-4 py-3 text-right font-medium">
                      {language === 'es' ? 'Estado' : 'Status'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {PLANNED_LINUX_SERVICES.map((svc) => (
                    <tr key={svc.id}>
                      <td className="font-mono-tabular px-4 py-3 text-[#E5E7EB]">
                        {svc.endpoint}
                      </td>
                      <td className="px-3 py-3 text-[#0EA5FF]">{svc.linuxComponent}</td>
                      <td className="font-mono-tabular px-4 py-3 text-right text-[#8C93A3]">
                        {language === 'es' ? 'Pendiente' : 'Pending'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
