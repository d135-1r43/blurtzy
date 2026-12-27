import type { CSSProperties, ReactNode } from 'react';

/*
 * The four answers. Deliberately objects without faces: creatures are always players,
 * so nobody can mistake an answer for a person.
 */
export const ANSWER_NAMES = ['Horn', 'Bell', 'Drum', 'Whistle'];
const FILLS = ['#ff7dbd', '#ffa03d', '#ffe45c', '#8f9bff'];
const INK = '#2a1140';

const DRAWINGS: ReactNode[] = [
  <>
    <path d="M30 60l7 26h16l-7-22Z" fill="#fff9fd" />
    <path d="M12 38h20L74 14v68L32 60H12Z" />
    <ellipse cx="74" cy="48" rx="10" ry="34" fill="#fff9fd" />
  </>,
  <>
    <circle cx="50" cy="83" r="10" fill="#fff9fd" />
    <path d="M50 14c21 0 28 16 28 34 0 14 4 20 11 28H11c7-8 11-14 11-28 0-18 7-34 28-34Z" />
    <path d="M34 46c0-9 4-15 10-17" fill="none" stroke="#fff9fd" />
    <circle cx="50" cy="12" r="6" />
  </>,
  <>
    <path d="M11 36v34c0 11 17 20 39 20s39-9 39-20V36Z" />
    <path d="M13 50l14 32 14-28 9 34 9-34 14 28 14-32" fill="none" />
    <ellipse cx="50" cy="35" rx="39" ry="17" fill="#fff9fd" />
  </>,
  <>
    <path d="M38 30h52v21H66a29 29 0 1 1-28-21Z" />
    <circle cx="38" cy="59" r="12" fill="#fff9fd" />
    <path d="M56 30v13" fill="none" />
  </>,
];

interface Props { index: number; loud?: boolean; className?: string; style?: CSSProperties }

export function Noisemaker({ index, loud = false, className = '', style }: Props) {
  return (
    <div className={`noisemaker ${loud ? 'loud' : ''} ${className}`} style={style} aria-hidden="true">
      <svg viewBox="0 0 100 100" fill={FILLS[index]} stroke={INK} strokeLinejoin="round" strokeLinecap="round">
        <g className="pose"><g className="toy">{DRAWINGS[index]}</g></g>
      </svg>
    </div>
  );
}
