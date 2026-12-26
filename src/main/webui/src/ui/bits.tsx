import { Fragment, useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { toggleMuted, useMuted } from '../audio';
import { COLORS } from './Creature';

export type Mood = 'pink' | 'lemon' | 'lagoon' | 'tangerine' | 'berry';

interface StageProps { mood: Mood; scene?: string; className?: string; children: ReactNode }

/** Full-screen stage with dripping goo and rising bubbles. A new `scene` wipes a curtain of goo upwards. */
export function Stage({ mood, scene = '', className = '', children }: StageProps) {
  const bubbles = useMemo(() => Array.from({ length: 12 }, (_, i) => ({
    left: `${(i * 8.3 + Math.random() * 7).toFixed(1)}%`,
    width: `${14 + Math.random() * 46}px`,
    animationDuration: `${7 + Math.random() * 9}s`,
    animationDelay: `${-Math.random() * 16}s`,
    '--sway': `${Math.random() * 80 - 40}px`,
  } as CSSProperties)), []);
  return (
    <main className={`stage mood-${mood} ${className}`}>
      <div className="ambient" aria-hidden="true">
        {bubbles.map((style, i) => <i key={i} className="bubble" style={style} />)}
        {[12, 37, 63, 88].map((x, i) => <i key={x} className="drop" style={{ left: `${x}%`, animationDelay: `${i * 2.3 + 1}s` }} />)}
        <div className="drips" />
      </div>
      {children}
      <div className="curtain" key={mood + scene} aria-hidden="true"><i /></div>
    </main>
  );
}

/** Text whose letters bounce in and then keep rippling. */
export function Letters({ text, className = '' }: { text: string; className?: string }) {
  return (
    <h1 className={`letters ${className}`} aria-label={text}>
      {[...text].map((c, i) => <span key={i} aria-hidden="true" style={{ '--i': i } as CSSProperties}>{c}</span>)}
    </h1>
  );
}

/** Text that arrives word by word. */
export function Words({ text }: { text: string }) {
  return <>{text.split(' ').map((w, i) => <Fragment key={i}>{i > 0 && ' '}<span className="word" style={{ '--i': i } as CSSProperties}>{w}</span></Fragment>)}</>;
}

/** Hops whenever its value changes. */
export const Bump = ({ value }: { value: string | number }) => <span key={value} className="bump">{value}</span>;

/** Ring of droplets flying outwards, sized by how big the blurt was. */
export function Burst({ power = 0 }: { power?: number }) {
  const drops = 10 + power * 6;
  return (
    <span className={`burst force${power}`} aria-hidden="true">
      {Array.from({ length: drops }, (_, i) => (
        <i key={i} style={{ '--turn': `${(360 / drops) * i + (i % 3) * 7}deg`, '--far': 0.75 + (i % 4) * 0.17, background: COLORS[i % COLORS.length] } as CSSProperties} />
      ))}
    </span>
  );
}

export function MuteButton() {
  const muted = useMuted();
  return (
    <button type="button" className="btn small quiet" onClick={toggleMuted} aria-pressed={muted}>
      {muted ? 'Sound is off' : 'Sound is on'}
    </button>
  );
}

/** One-off shower of goo blobs. */
export function Splatter({ amount = 40 }: { amount?: number }) {
  const blobs = useMemo(() => Array.from({ length: amount }, (_, i) => ({
    left: `${Math.random() * 100}%`,
    background: COLORS[i % COLORS.length],
    width: `${10 + Math.random() * 26}px`,
    animationDelay: `${Math.random() * 1.6}s`,
    animationDuration: `${2.2 + Math.random() * 2}s`,
    '--drift': `${Math.random() * 30 - 15}vw`,
  } as CSSProperties)), [amount]);
  return <div className="splatter" aria-hidden="true">{blobs.map((style, i) => <i key={i} style={style} />)}</div>;
}

/** Counts from the old value to the new one. */
export function Rolling({ from, to }: { from: number; to: number }) {
  const [shown, setShown] = useState(from);
  useEffect(() => {
    const start = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const x = Math.min(1, Math.max(0, now - start) / 900);
      setShown(Math.round(from + (to - from) * (1 - (1 - x) ** 3)));
      if (x < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [from, to]);
  return <>{shown.toLocaleString('en')}</>;
}
