import { useCallback, useEffect, useRef, useState } from 'react';
import { inflate, sfx } from '../audio';

export const STAKES = [
  { name: 'Blurt', times: '×1', risk: 'nothing to lose' },
  { name: 'Big blurt', times: '×1.5', risk: 'lose 250 if wrong' },
  { name: 'Mega blurt', times: '×2', risk: 'lose 500 if wrong' },
];
const STEPS = [0, 500, 1100];
const BURST_MS = 2200;

export const powerAt = (ms: number) => (ms >= STEPS[2] ? 2 : ms >= STEPS[1] ? 1 : 0);

export function blurtSound(power: number) {
  sfx((['blurt-small', 'blurt-big', 'blurt-mega'] as const)[power]);
}

/**
 * Hold to inflate, let go to blurt. Sliding off cancels. Held past the limit, or up to
 * `deadline` (performance.now() time), it goes off by itself so a held answer is never lost.
 */
export function useHold(onBlurt: (target: number, power: number) => void, deadline = Infinity) {
  const [held, setHeld] = useState<{ target: number; ms: number } | null>(null);
  const live = useRef<{ target: number; start: number; frame: number; hush: () => void } | null>(null);
  const callback = useRef(onBlurt);
  callback.current = onBlurt;
  const limit = useRef(deadline);
  limit.current = deadline;

  const end = useCallback((fire: boolean) => {
    const h = live.current;
    if (!h) return;
    live.current = null;
    cancelAnimationFrame(h.frame);
    h.hush();
    setHeld(null);
    if (fire) {
      const power = powerAt(performance.now() - h.start);
      blurtSound(power);
      navigator.vibrate?.([30, 60, 140][power]);
      callback.current(h.target, power);
    }
  }, []);

  const begin = useCallback((target: number) => {
    if (live.current) return;
    const h = { target, start: performance.now(), frame: 0, hush: inflate(BURST_MS / 1000) };
    live.current = h;
    const step = () => {
      const now = performance.now();
      if (now - h.start >= BURST_MS || now >= limit.current - 250) return end(true);
      setHeld({ target, ms: now - h.start });
      h.frame = requestAnimationFrame(step);
    };
    setHeld({ target, ms: 0 });
    h.frame = requestAnimationFrame(step);
  }, [end]);

  useEffect(() => () => end(false), [end]);

  const bind = (target: number) => ({
    onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
      if (e.button !== 0) return;
      // Touch captures the pointer implicitly, which would hide sliding off the button.
      if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
      begin(target);
    },
    onPointerUp: () => end(true),
    onPointerLeave: () => end(false),
    onPointerCancel: () => end(false),
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        if (!e.repeat) begin(target);
      }
    },
    onKeyUp: (e: React.KeyboardEvent) => (e.key === ' ' || e.key === 'Enter') && end(true),
    onBlur: () => end(false),
  });

  return { held, bind };
}
