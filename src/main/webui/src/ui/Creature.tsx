import { useId, useState, type CSSProperties } from 'react';
import type { Look } from '../api';

function burr(points: number, outer: number, inner: number) {
  return Array.from({ length: points * 2 }, (_, i) => {
    const r = i % 2 ? inner : outer;
    const a = (i * Math.PI) / points - Math.PI / 2;
    return `${i ? 'L' : 'M'}${(50 + r * Math.cos(a)).toFixed(1)} ${(53 + r * Math.sin(a)).toFixed(1)}`;
  }).join('') + 'Z';
}

/** Player silhouettes on a 100×100 stage. `shine` is where the light hits: clear of the outline and every kind of eye. */
export const BODIES = [
  { name: 'Drip', shine: 'translate(43 28) rotate(32)', d: 'M44.5 12.5Q50 1 55.5 12.5C62 28 87 41 87 64c0 20-17 30-37 30S13 84 13 64C13 41 38 28 44.5 12.5Z' },
  { name: 'Spike', shine: 'translate(50 24) rotate(90)', d: burr(9, 45, 32) },
  { name: 'Puff', shine: 'translate(50 23) rotate(84)', d: 'M28 86C10 88 3 68 17 58 4 42 20 24 36 31 40 10 68 10 71 30c18-5 30 15 17 29 12 12 2 29-15 27-10 8-34 9-45 0Z' },
  { name: 'Bean', shine: 'translate(22 28) rotate(28)', d: 'M30 9c22-8 33 9 33 23 0 13 28 12 28 36 0 19-19 26-41 26C24 94 9 77 9 50 9 30 14 15 30 9Z' },
  { name: 'Wobble', shine: 'translate(31 26) rotate(58)', d: 'M50 14c30 0 41 18 40 40 6 20-4 40-15 40-7 0-8-7-13-7s-6 7-12 7-7-7-12-7-6 7-13 7C14 94 4 74 10 54 9 32 20 14 50 14Z' },
  { name: 'Horns', shine: 'translate(22 31) rotate(14)', d: 'M18 8c4 12 12 15 20 15h24c8 0 16-3 20-15 9 12 8 24 4 32 10 30-4 54-36 54S4 70 14 40C10 32 9 20 18 8Z' },
];

export const COLORS = ['#ff7dbd', '#ffa03d', '#ffe45c', '#8ce65a', '#3ad9cf', '#8f9bff', '#cf8bff', '#fff9fd'];
/** Blush for each colour: pink turns muddy on the cool ones, so those blush in a deeper shade of themselves. */
const CHEEKS = ['#ff4d94', '#ff6f3d', '#ffa24d', '#52c93a', '#1fb5c7', '#b07cff', '#f06fd8', '#ff9fc4'];
export const FACES = ['Wide awake', 'One big eye', 'Sleepy', 'Goofy', 'Fierce', 'Three eyes'];

const INK = '#2a1140';

function Eye({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <>
      <circle cx={x} cy={y} r={r} fill="#fff" />
      <g className="pupil">
        <circle cx={x} cy={y + 0.5} r={r * 0.56} fill={INK} />
        <circle cx={x + r * 0.2} cy={y + 0.5 - r * 0.22} r={r * 0.2} fill="#fff" />
        <circle cx={x - r * 0.22} cy={y + 0.5 + r * 0.24} r={r * 0.09} fill="#fff" />
      </g>
      <circle className="ring" cx={x} cy={y} r={r} fill="none" stroke={INK} />
    </>
  );
}

function Face({ kind, open }: { kind: number; open: boolean }) {
  const line = { className: 'ink', fill: 'none', stroke: INK, strokeLinecap: 'round' as const };
  return (
    <>
      <g className="eyes">
      {kind === 0 && <><Eye x={37} y={50} r={9} /><Eye x={63} y={50} r={9} /></>}
      {kind === 1 && <Eye x={50} y={47} r={15} />}
      {kind === 2 && <path d="M28 50q8 7 16 0M56 50q8 7 16 0" {...line} />}
      {kind === 3 && <><Eye x={36} y={52} r={7} /><Eye x={62} y={47} r={12} /></>}
      {kind === 4 && <><Eye x={37} y={53} r={8} /><Eye x={63} y={53} r={8} /><path d="M26 39l18 7M74 39l-18 7" {...line} className="brow" /></>}
      {kind === 5 && <><Eye x={30} y={53} r={7} /><Eye x={50} y={44} r={8} /><Eye x={70} y={53} r={7} /></>}
      </g>
      {open
        ? (
          <g className="mouth">
            <ellipse cx="50" cy="75" rx="11.5" ry="9.5" fill={INK} />
            <path d="M42 79.5c2-5 14-5 16 0-3 4.5-13 4.5-16 0Z" fill="#ff5c8a" />
          </g>
        )
        : <path d={kind === 4 ? 'M40 76q10-8 20 0' : 'M39 70q11 12 22 0'} {...line} />}
    </>
  );
}

interface Props { calm?: boolean; look: Look; open?: boolean; className?: string; style?: CSSProperties }

/**
 * `calm` drops the motion and the shading, for crowds of hundreds.
 * The layers move separately: `pose` is squashed by what happens to the creature, `sway` and `bod` keep it breathing.
 * Squash only these, never the element itself, or the outline is squashed along with it.
 */
export function Creature({ look, open = false, calm = false, className = '', style }: Props) {
  // Every creature runs on its own clock so a crowd never moves in step.
  const [beat] = useState(() => ({ '--late': `${-Math.random() * 6}s`, '--pace': `${2 + Math.random() * 1.4}s` }) as CSSProperties);
  const inside = useId();
  return (
    <div className={`creature ${calm ? '' : 'alive'} ${className}`} style={{ ...beat, ...style }} aria-hidden="true">
      <svg viewBox="0 0 100 100">
        <g className="pose">
          <g className="sway">
            <g className="bod">
              <path d={BODIES[look.body].d} fill={COLORS[look.color]} />
              {!calm && (
                <>
                  <clipPath id={inside}><path d={BODIES[look.body].d} /></clipPath>
                  <g clipPath={`url(#${inside})`}>
                    <path d="M-5 55C8 92 72 98 105 40V105H-5Z" fill={INK} opacity=".12" />
                    <ellipse cx="26" cy="64" rx="6" ry="3.6" fill={CHEEKS[look.color]} opacity=".6" />
                    <ellipse cx="74" cy="64" rx="6" ry="3.6" fill={CHEEKS[look.color]} opacity=".6" />
                    <ellipse rx="2.6" ry="6" fill="#fff" opacity=".75" transform={BODIES[look.body].shine} />
                  </g>
                </>
              )}
              <path className="line" d={BODIES[look.body].d} fill="none" stroke={INK} strokeLinejoin="round" />
              <g className="face"><Face kind={look.face} open={open} /></g>
            </g>
          </g>
        </g>
      </svg>
    </div>
  );
}
