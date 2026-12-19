import { useState } from 'react';
import { ArrowRight, SlidersHorizontal } from 'lucide-react';
import { ConsoleFamily, GameItem, Language } from '../types/evo';
import { CONSOLES, CONSOLE_FAMILIES } from '../data/consoles';
import { EMULATORS_BY_ID } from '../data/emulators';
import { Dictionary } from '../data/i18n';

interface ConsolesViewProps {
  games: GameItem[];
  language: Language;
  dict: Dictionary;
  onViewPlatformGames: (platformId: string) => void;
  onOpenEmulator: (emulatorId: string) => void;
}

const FAMILY_ACCENTS: Record<ConsoleFamily, string> = {
  atari: '#F5E100',
  nintendo: '#0EA5FF',
  sega: '#F5E100',
  playstation: '#0EA5FF',
  xbox: '#F5E100',
};

export function ConsolesView({
  games,
  language,
  dict,
  onViewPlatformGames,
  onOpenEmulator,
}: ConsolesViewProps) {
  const [activeFamily, setActiveFamily] = useState<'all' | ConsoleFamily>('all');

  const visibleFamilies =
    activeFamily === 'all'
      ? CONSOLE_FAMILIES
      : CONSOLE_FAMILIES.filter((f) => f.id === activeFamily);

  return (
    <div className="evo-view-enter evo-ambient-top">
      <div className="mx-auto max-w-[1640px] space-y-10 px-5 py-10 sm:px-8 lg:px-14">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="font-display text-5xl font-extrabold tracking-tight text-[#F4F4F6] sm:text-6xl">
              {dict.consoles.title}
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-[#8C93A3]">
              {dict.consoles.subtitle} {dict.consoles.disclaimer}
            </p>
          </div>
          <span className="font-display text-3xl font-bold text-[#0EA5FF] tabular-nums">
            {CONSOLES.length}
            <span className="ml-2 text-lg font-medium text-[#6E7687]">
              {dict.nav.consoles.toLowerCase()}
            </span>
          </span>
        </div>

        {/* Sleek manufacturer chapter selector */}
        <div className="no-scrollbar flex items-center gap-6 overflow-x-auto border-y border-white/[0.07] py-3.5">
          <button
            type="button"
            onClick={() => setActiveFamily('all')}
            className={`relative pb-1 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
              activeFamily === 'all' ? 'text-[#F5E100]' : 'text-[#8C93A3] hover:text-[#F4F4F6]'
            }`}
          >
            {dict.consoles.filterAll}
            {activeFamily === 'all' && (
              <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[2px] bg-[#F5E100]" />
            )}
          </button>
          {CONSOLE_FAMILIES.map((family) => {
            const count = CONSOLES.filter((c) => c.family === family.id).length;
            const active = activeFamily === family.id;
            return (
              <button
                key={family.id}
                type="button"
                onClick={() => setActiveFamily(family.id)}
                className={`relative pb-1 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active ? 'text-[#F5E100]' : 'text-[#8C93A3] hover:text-[#F4F4F6]'
                }`}
              >
                <span>{family.label}</span>
                <span className="font-mono-tabular ml-1.5 text-[11px] text-[#6E7687]">
                  {count}
                </span>
                {active && (
                  <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[2px] bg-[#F5E100]" />
                )}
              </button>
            );
          })}
        </div>

        {/* Distinct editorial hardware chapters with hairline timeline rows */}
        <div className="space-y-14">
          {visibleFamilies.map((family) => {
            const items = CONSOLES.filter((c) => c.family === family.id);
            const accent = FAMILY_ACCENTS[family.id];
            return (
              <section key={family.id} className="grid gap-8 lg:grid-cols-[280px_1fr]">
                {/* Left manufacturer editorial anchor */}
                <div
                  className="self-start p-6 lg:sticky lg:top-24"
                  style={{
                    background: `radial-gradient(circle at 0% 0%, ${accent}18 0%, transparent 72%)`,
                  }}
                >
                  <h2
                    className="font-display text-5xl font-extrabold tracking-tight"
                    style={{ color: accent }}
                  >
                    {family.label}
                  </h2>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#C9CED8]">
                    {language === 'es' ? family.taglineEs : family.taglineEn}
                  </p>
                  <p className="font-mono-tabular mt-4 text-xs text-[#6E7687]">
                    {items.length} {language === 'es' ? 'plataformas registradas' : 'registered platforms'}
                  </p>
                </div>

                {/* Right clean hairline hardware index */}
                <div className="divide-y divide-white/[0.07] border-t border-white/[0.07]">
                  {items.map((consoleItem) => {
                    const demoCount = games.filter((g) => g.platformId === consoleItem.id).length;
                    const emulator = consoleItem.emulatorId
                      ? EMULATORS_BY_ID[consoleItem.emulatorId]
                      : null;

                    return (
                      <article
                        key={consoleItem.id}
                        className="group grid gap-4 px-2 py-5 transition-colors hover:bg-white/[0.025] sm:grid-cols-[88px_1fr_auto] sm:items-center sm:px-4"
                      >
                        <span
                          className="font-display text-3xl font-extrabold tracking-wider"
                          style={{ color: consoleItem.accentColor }}
                        >
                          {consoleItem.monogram}
                        </span>

                        <div className="min-w-0">
                          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                            <h3 className="font-display text-2xl font-bold text-[#F4F4F6]">
                              {consoleItem.name}
                            </h3>
                            <span className="font-mono-tabular text-xs text-[#6E7687]">
                              {consoleItem.years} · {consoleItem.generation}
                            </span>
                          </div>
                          <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[#9CA3AF]">
                            {language === 'es' ? consoleItem.statusNoteEs : consoleItem.statusNoteEn}
                          </p>
                          <p className="mt-1.5 text-[11px] font-medium text-[#0EA5FF]">
                            {dict.consoles.readinessLabels[consoleItem.readiness]}
                            {emulator ? ` · ${emulator.name}` : ''}
                            {demoCount > 0 ? ` · ${demoCount} ${dict.consoles.titlesInDemo}` : ''}
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-4 text-xs sm:justify-end">
                          {demoCount > 0 && (
                            <button
                              type="button"
                              onClick={() => onViewPlatformGames(consoleItem.id)}
                              className="flex items-center gap-1.5 font-semibold text-[#F5E100] transition-opacity hover:opacity-80 whitespace-nowrap"
                            >
                              <span>{dict.consoles.viewGames}</span>
                              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          )}
                          {emulator ? (
                            <button
                              type="button"
                              onClick={() => onOpenEmulator(emulator.id)}
                              className="flex items-center gap-1.5 font-medium text-[#C9CED8] transition-colors hover:text-[#0EA5FF] whitespace-nowrap"
                            >
                              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>{dict.consoles.openEmulator}</span>
                            </button>
                          ) : (
                            <span className="text-[#6E7687]">{dict.consoles.noEmulator}</span>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
