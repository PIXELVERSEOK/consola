import { Dictionary } from '../data/i18n';
import { ConnectedGamepadInfo } from '../types/evo';

interface ControlHintsProps {
  dict: Dictionary;
  controllerLayout: 'xbox' | 'playstation';
  lastInputMode: 'keyboard' | 'gamepad';
  quickMenuKey: string;
  gamepads: ConnectedGamepadInfo[];
}

export function ControlHints({
  dict,
  controllerLayout,
  lastInputMode,
  quickMenuKey,
  gamepads,
}: ControlHintsProps) {
  const isPad = lastInputMode === 'gamepad' && gamepads.length > 0;
  const confirmKey = isPad ? (controllerLayout === 'playstation' ? '✕' : 'A') : 'Enter';
  const backKey = isPad ? (controllerLayout === 'playstation' ? '◯' : 'B') : 'Esc';
  const favKey = isPad ? (controllerLayout === 'playstation' ? '□' : 'X') : 'X';
  const quickKey = isPad
    ? controllerLayout === 'playstation'
      ? '△'
      : 'Y'
    : quickMenuKey === 'Backquote'
    ? '`'
    : quickMenuKey.toUpperCase();
  const switchKey = isPad ? (controllerLayout === 'playstation' ? 'L1 / R1' : 'LB / RB') : 'Q / E';
  const navKey = isPad ? 'D-Pad' : '↑↓←→';

  return (
    <footer className="hidden h-12 w-full border-t border-white/[0.07] bg-[#060608]/95 backdrop-blur-md sm:block">
      <div className="flex h-full items-center justify-between px-6 text-xs text-[#9CA3AF] lg:px-10 2xl:px-14">
        <div className="flex min-w-0 items-center gap-3">
          <span className="font-mono-tabular font-medium tracking-[0.06em] text-[#D1D5DB] whitespace-nowrap">
            EVO CONSOLE OS 0.1.0
          </span>
          <span aria-hidden="true" className="text-white/25">·</span>
          <span className="truncate">
            {isPad
              ? `${dict.controls.gamepadConnected} · ${gamepads[0].detectedType.toUpperCase()}`
              : dict.controls.keyboard}
          </span>
        </div>

        <div className="flex items-center gap-5">
          <span className="flex items-center gap-1.5 whitespace-nowrap">
            <kbd className="font-mono-tabular bg-white/[0.1] px-1.5 py-0.5 text-[11px] font-medium text-[#F4F4F6]">
              {navKey}
            </kbd>
            <span>{dict.controls.navigate}</span>
          </span>
          <span className="flex items-center gap-1.5 whitespace-nowrap">
            <kbd className="font-mono-tabular bg-[#F5E100]/20 px-1.5 py-0.5 text-[11px] font-semibold text-[#F5E100]">
              {confirmKey}
            </kbd>
            <span>{dict.controls.select}</span>
          </span>
          <span className="flex items-center gap-1.5 whitespace-nowrap">
            <kbd className="font-mono-tabular bg-white/[0.1] px-1.5 py-0.5 text-[11px] font-medium text-[#F4F4F6]">
              {backKey}
            </kbd>
            <span>{dict.controls.back}</span>
          </span>
          <span className="hidden items-center gap-1.5 whitespace-nowrap xl:flex">
            <kbd className="font-mono-tabular bg-white/[0.1] px-1.5 py-0.5 text-[11px] font-medium text-[#F4F4F6]">
              {favKey}
            </kbd>
            <span>{dict.controls.favorite}</span>
          </span>
          <span className="flex items-center gap-1.5 whitespace-nowrap">
            <kbd className="font-mono-tabular bg-[#0EA5FF]/20 px-1.5 py-0.5 text-[11px] font-semibold text-[#0EA5FF]">
              {quickKey}
            </kbd>
            <span>{dict.controls.quickMenu}</span>
          </span>
          <span className="hidden items-center gap-1.5 whitespace-nowrap lg:flex">
            <kbd className="font-mono-tabular bg-white/[0.1] px-1.5 py-0.5 text-[11px] font-medium text-[#E5E7EB]">
              {switchKey}
            </kbd>
            <span>{dict.controls.switchTab}</span>
          </span>
        </div>
      </div>
    </footer>
  );
}
