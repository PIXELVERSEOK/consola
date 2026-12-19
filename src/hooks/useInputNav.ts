import { useEffect, useRef, useState } from 'react';
import { ConnectedGamepadInfo } from '../types/evo';

function detectGamepadType(id: string): 'xbox' | 'playstation' | 'generic' {
  const lower = id.toLowerCase();
  if (lower.includes('dualsense') || lower.includes('dualshock') || lower.includes('playstation') || lower.includes('054c')) {
    return 'playstation';
  }
  if (lower.includes('xbox') || lower.includes('xinput') || lower.includes('045e')) {
    return 'xbox';
  }
  return 'generic';
}

interface UseInputNavOptions {
  onPrevSection: () => void;
  onNextSection: () => void;
  onBack: () => void;
  onInteractSound?: () => void;
  deadzonePercent: number;
  isModalOpen: boolean;
}

export function useInputNav({
  onPrevSection,
  onNextSection,
  onBack,
  onInteractSound,
  deadzonePercent,
  isModalOpen,
}: UseInputNavOptions) {
  const [gamepads, setGamepads] = useState<ConnectedGamepadInfo[]>([]);
  const [lastInputMode, setLastInputMode] = useState<'keyboard' | 'gamepad'>('keyboard');
  const prevButtonsRef = useRef<Record<string, boolean>>({});
  const lastMoveRef = useRef<number>(0);

  const callbacksRef = useRef({ onPrevSection, onNextSection, onBack, onInteractSound, deadzonePercent, isModalOpen });
  callbacksRef.current = { onPrevSection, onNextSection, onBack, onInteractSound, deadzonePercent, isModalOpen };

  // Global keyboard shortcuts (Q/E or PageUp/PageDown for L1/R1 section switch, Escape to back)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT');

      setLastInputMode('keyboard');

      if (e.key === 'Escape') {
        callbacksRef.current.onBack();
        return;
      }

      if (isTyping || callbacksRef.current.isModalOpen) return;

      if (e.key === 'q' || e.key === 'Q' || e.key === 'PageUp') {
        e.preventDefault();
        callbacksRef.current.onPrevSection();
      } else if (e.key === 'e' || e.key === 'E' || e.key === 'PageDown') {
        e.preventDefault();
        callbacksRef.current.onNextSection();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Gamepad API live listener + polling (prepares future SDL bridge UX)
  useEffect(() => {
    const refreshList = () => {
      if (typeof navigator.getGamepads !== 'function') return;
      const list = Array.from(navigator.getGamepads()).filter((g): g is Gamepad => Boolean(g));
      setGamepads(
        list.map((g) => ({
          index: g.index,
          id: g.id,
          buttonsCount: g.buttons.length,
          axesCount: g.axes.length,
          detectedType: detectGamepadType(g.id),
          mapping: g.mapping || 'non-standard',
        }))
      );
    };

    window.addEventListener('gamepadconnected', refreshList);
    window.addEventListener('gamepaddisconnected', refreshList);
    refreshList();

    const moveFocusByDirection = (dir: 'left' | 'right' | 'up' | 'down') => {
      const focusables = Array.from(
        document.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), [tabindex="0"]'
        )
      ).filter((el) => el.offsetParent !== null);

      if (focusables.length === 0) return;

      const current = document.activeElement as HTMLElement | null;
      const currentIdx = current ? focusables.indexOf(current) : -1;

      if (currentIdx === -1 || !current) {
        focusables[0].focus();
        return;
      }

      if (dir === 'left' || dir === 'up') {
        const nextIdx = (currentIdx - 1 + focusables.length) % focusables.length;
        focusables[nextIdx].focus();
      } else {
        const nextIdx = (currentIdx + 1) % focusables.length;
        focusables[nextIdx].focus();
      }
      callbacksRef.current.onInteractSound?.();
    };

    let rafId = 0;
    const poll = () => {
      if (typeof navigator.getGamepads === 'function') {
        const pads = navigator.getGamepads();
        const dz = Math.max(0.1, callbacksRef.current.deadzonePercent / 100);
        const now = performance.now();

        for (const pad of pads) {
          if (!pad) continue;
          const isPressed = (idx: number) => Boolean(pad.buttons[idx]?.pressed);
          const wasPressed = (idx: number) => Boolean(prevButtonsRef.current[`${pad.index}-${idx}`]);

          // L1 / LB (4) and R1 / RB (5) switch top-level OS sections
          if (!callbacksRef.current.isModalOpen && isPressed(4) && !wasPressed(4)) {
            setLastInputMode('gamepad');
            callbacksRef.current.onPrevSection();
          }
          if (!callbacksRef.current.isModalOpen && isPressed(5) && !wasPressed(5)) {
            setLastInputMode('gamepad');
            callbacksRef.current.onNextSection();
          }

          // A / Cross (0) confirms active element
          if (isPressed(0) && !wasPressed(0)) {
            setLastInputMode('gamepad');
            const active = document.activeElement as HTMLElement | null;
            if (active && typeof active.click === 'function') {
              active.click();
            }
          }

          // B / Circle (1) goes back / closes modal
          if (isPressed(1) && !wasPressed(1)) {
            setLastInputMode('gamepad');
            callbacksRef.current.onBack();
          }

          // D-pad or left stick navigation with repeat throttle
          const stickX = pad.axes[0] ?? 0;
          const stickY = pad.axes[1] ?? 0;
          if (now - lastMoveRef.current > 210) {
            if (isPressed(14) || stickX < -dz) {
              setLastInputMode('gamepad');
              moveFocusByDirection('left');
              lastMoveRef.current = now;
            } else if (isPressed(15) || stickX > dz) {
              setLastInputMode('gamepad');
              moveFocusByDirection('right');
              lastMoveRef.current = now;
            } else if (isPressed(12) || stickY < -dz) {
              setLastInputMode('gamepad');
              moveFocusByDirection('up');
              lastMoveRef.current = now;
            } else if (isPressed(13) || stickY > dz) {
              setLastInputMode('gamepad');
              moveFocusByDirection('down');
              lastMoveRef.current = now;
            }
          }

          pad.buttons.forEach((btn, idx) => {
            prevButtonsRef.current[`${pad.index}-${idx}`] = btn.pressed;
          });
        }
      }
      rafId = requestAnimationFrame(poll);
    };

    rafId = requestAnimationFrame(poll);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('gamepadconnected', refreshList);
      window.removeEventListener('gamepaddisconnected', refreshList);
    };
  }, []);

  return { gamepads, lastInputMode };
}
