import { useState, type CSSProperties } from 'react';
import type { Look } from '../api';

function burr(points: number, outer: number, inner: number) {
  return Array.from({ length: points * 2 }, (_, i) => {
    const r = i % 2 ? inner : outer;
    const a = (i * Math.PI) / points - Math.PI / 2;
    return `${i ? 'L' : 'M'}${(50 + r * Math.cos(a)).toFixed(1)} ${(53 + r * Math.sin(a)).toFixed(1)}`;
  }).join('') + 'Z';
}

/** Player silhouettes on a 100×100 stage. */
export const BODIES = [
  { name: 'Drip', d: 'M50 7C57 27 87 39 87 64c0 20-17 30-37 30S13 84 13 64C13 39 43 27 50 7Z' },
  { name: 'Spike', d: burr(9, 45, 32) },
  { name: 'Puff', d: 'M28 86C10 88 3 68 17 58 4 42 20 24 36 31 40 10 68 10 71 30c18-5 30 15 17 29 12 12 2 29-15 27-10 8-34 9-45 0Z' },
  { name: 'Bean', d: 'M30 9c22-8 33 9 33 23 0 13 28 12 28 36 0 19-19 26-41 26C24 94 9 77 9 50 9 30 14 15 30 9Z' },
  { name: 'Wobble', d: 'M50 14c30 0 41 18 40 40 6 20-4 40-15 40-7 0-8-7-13-7s-6 7-12 7-7-7-12-7-6 7-13 7C14 94 4 74 10 54 9 32 20 14 50 14Z' },
  { name: 'Horns', d: 'M18 8c4 12 12 15 20 15h24c8 0 16-3 20-15 9 12 8 24 4 32 10 30-4 54-36 54S4 70 14 40C10 32 9 20 18 8Z' },
];

export const COLORS = ['#ff7dbd', '#ffa03d', '#ffe45c', '#8ce65a', '#3ad9cf', '#8f9bff', '#cf8bff', '#fff9fd'];
export const FACES = ['Wide awake', 'One big eye', 'Sleepy', 'Goofy', 'Fierce', 'Three eyes'];

const INK = '#2a1140';

function Eye({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <>
      <circle cx={x} cy={y} r={r} fill="#fff" stroke={INK} strokeWidth="3" />
      <g className="pupil">
        <circle cx={x} cy={y + 1} r={r * 0.55} fill={INK} />
        <circle cx={x + r * 0.2} cy={y + 1 - r * 0.2} r={r * 0.17} fill="#fff" />
      </g>
    </>
  );
}

function Face({ kind, open }: { kind: number; open: boolean }) {
  const line = { fill: 'none', stroke: INK, strokeWidth: 4, strokeLinecap: 'round' as const };
  return (
    <>
      <g className="eyes">
      {kind === 0 && <><Eye x={37} y={50} r={9} /><Eye x={63} y={50} r={9} /></>}
      {kind === 1 && <Eye x={50} y={47} r={15} />}
      {kind === 2 && <path d="M28 50q8 7 16 0M56 50q8 7 16 0" {...line} />}
      {kind === 3 && <><Eye x={36} y={52} r={7} /><Eye x={62} y={47} r={12} /></>}
      {kind === 4 && <><Eye x={37} y={53} r={8} /><Eye x={63} y={53} r={8} /><path d="M26 39l18 7M74 39l-18 7" {...line} strokeWidth={5} /></>}
      {kind === 5 && <><Eye x={30} y={53} r={7} /><Eye x={50} y={44} r={8} /><Eye x={70} y={53} r={7} /></>}
      </g>
      {open
        ? <ellipse className="mouth" cx="50" cy="75" rx="12" ry="10" fill={INK} />
        : <path d={kind === 4 ? 'M40 76q10-8 20 0' : 'M39 70q11 12 22 0'} {...line} />}
    </>
  );
}

interface Props { calm?: boolean; look: Look; open?: boolean; className?: string; style?: CSSProperties }

export function Creature({ look, open = false, calm = false, className = '', style }: Props) {
  // Every creature runs on its own clock so a crowd never moves in step.
  const [beat] = useState(() => ({ '--late': `${-Math.random() * 6}s`, '--pace': `${2 + Math.random() * 1.4}s` }) as CSSProperties);
  return (
    <svg className={`creature ${calm ? '' : 'alive'} ${className}`} style={{ ...beat, ...style }} viewBox="0 0 100 100" aria-hidden="true">
      <g className="bod">
        <path d={BODIES[look.body].d} fill={COLORS[look.color]} stroke={INK} strokeWidth="5" strokeLinejoin="round" />
        <Face kind={look.face} open={open} />
      </g>
    </svg>
  );
}
