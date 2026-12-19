import { Dictionary } from '../data/i18n';
import { ConnectedGamepadInfo } from '../types/evo';

interface ControlHintsProps {
  dict: Dictionary;
  controllerLayout: 'xbox' | 'playstation';
  lastInputMode: 'keyboard' | 'gamepad';
  gamepads: ConnectedGamepadInfo[];
}

export function ControlHints({
  dict,
  controllerLayout,
  lastInputMode,
  gamepads,
}: ControlHintsProps) {
  const isPad = lastInputMode === 'gamepad' && gamepads.length > 0;
  const confirmKey = isPad ? (controllerLayout === 'playstation' ? '✕' : 'A') : 'Enter';
  const backKey = isPad ? (controllerLayout === 'playstation' ? '◯' : 'B') : 'Esc';
  const switchKey = isPad ? (controllerLayout === 'playstation' ? 'L1 / R1' : 'LB / RB') : 'Q / E';
  const navKey = isPad ? 'D-Pad' : 'Tab / ↑↓';

  return (
    <footer className="hidden h-11 w-full border-t border-white/[0.06] bg-[#070709]/95 backdrop-blur-md sm:block">
      <div className="mx-auto flex h-full max-w-[1640px] items-center justify-between px-8 text-[12px] text-[#8C93A3] lg:px-14">
        <div className="flex items-center gap-3">
          <span className="font-mono-tabular font-medium tracking-[0.06em] text-[#C9CED8]">
            EVO CONSOLE OS 0.1.0
          </span>
          <span aria-hidden="true" className="text-white/20">·</span>
          <span>
            {isPad
              ? `${dict.controls.gamepadConnected} · ${gamepads[0].detectedType.toUpperCase()}`
              : dict.controls.keyboard}
          </span>
        </div>

        <div className="flex items-center gap-6">
          <span className="flex items-center gap-2 whitespace-nowrap">
            <kbd className="font-mono-tabular rounded-[3px] bg-white/[0.09] px-1.5 py-0.5 text-[10px] font-medium text-[#F4F4F6]">
              {navKey}
            </kbd>
            <span>{dict.controls.navigate}</span>
          </span>
          <span className="flex items-center gap-2 whitespace-nowrap">
            <kbd className="font-mono-tabular rounded-[3px] bg-[#F5E100]/18 px-1.5 py-0.5 text-[10px] font-semibold text-[#F5E100]">
              {confirmKey}
            </kbd>
            <span>{dict.controls.select}</span>
          </span>
          <span className="flex items-center gap-2 whitespace-nowrap">
            <kbd className="font-mono-tabular rounded-[3px] bg-white/[0.09] px-1.5 py-0.5 text-[10px] font-medium text-[#F4F4F6]">
              {backKey}
            </kbd>
            <span>{dict.controls.back}</span>
          </span>
          <span className="flex items-center gap-2 whitespace-nowrap">
            <kbd className="font-mono-tabular rounded-[3px] bg-[#0EA5FF]/18 px-1.5 py-0.5 text-[10px] font-semibold text-[#0EA5FF]">
              {switchKey}
            </kbd>
            <span>{dict.controls.switchTab}</span>
          </span>
        </div>
      </div>
    </footer>
  );
}
