import { Fragment, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { toggleMuted, useMuted } from '../audio';
import { useLanguage } from '../i18n';
import { COLORS } from './Creature';

export type Mood = 'pink' | 'lemon' | 'lagoon' | 'tangerine' | 'berry';

interface StageProps { mood: Mood; scene?: string; className?: string; bare?: boolean; children: ReactNode }

/** Moving pattern of the mood with rising bubbles, and goo dripping from the top unless `dry`. */
function Ambient({ dry = false }: { dry?: boolean }) {
  const bubbles = useMemo(() => Array.from({ length: 12 }, (_, i) => ({
    left: `${(i * 8.3 + Math.random() * 7).toFixed(1)}%`,
    width: `${14 + Math.random() * 46}px`,
    animationDuration: `${7 + Math.random() * 9}s`,
    animationDelay: `${-Math.random() * 16}s`,
    '--sway': `${Math.random() * 80 - 40}px`,
  } as CSSProperties)), []);
  return (
    <div className="ambient" aria-hidden="true">
      <i className="pattern" />
      {bubbles.map((style, i) => <i key={i} className="bubble" style={style} />)}
      {!dry && [12, 37, 63, 88].map((x, i) => <i key={x} className="drop" style={{ left: `${x}%`, animationDelay: `${i * 2.3 + 1}s` }} />)}
      {!dry && <div className="drips" />}
    </div>
  );
}

/** Full-screen stage. A new `scene` wipes a curtain of goo upwards; a `bare` one leaves the backdrop to its bands. */
export function Stage({ mood, scene = '', className = '', bare = false, children }: StageProps) {
  return (
    <main className={`stage mood-${mood} ${className}`}>
      {!bare && <Ambient />}
      {children}
      <div className="curtain" key={mood + scene} aria-hidden="true"><i /></div>
    </main>
  );
}

/** One stripe of the landing page. Its animations, entrances included, only run while it is on screen. */
export function Band({ mood, top = false, children }: { mood: Mood; top?: boolean; children: ReactNode }) {
  const band = useRef<HTMLElement>(null);
  const [on, setOn] = useState(top);
  useEffect(() => {
    const watcher = new IntersectionObserver(([entry]) => setOn(entry.isIntersecting), { rootMargin: '0px 0px -20%' });
    watcher.observe(band.current!);
    return () => watcher.disconnect();
  }, []);
  return <section ref={band} className={`band mood-${mood} ${on ? 'on' : ''}`}><Ambient dry={!top} />{children}</section>;
}

/** The name in its candy colours. */
export const Logo = () => (
  <span className="logo" role="img" aria-label="Blurtzy">
    {[...'Blurtzy'].map((c, i) => <span key={i} aria-hidden="true" style={{ '--i': i } as CSSProperties}>{c}</span>)}
  </span>
);

/** Text whose letters slam in and then keep waving. */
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
  const { t } = useLanguage();
  return (
    <button type="button" className="btn small quiet" onClick={toggleMuted} aria-pressed={muted}>
      {muted ? t.sound.off : t.sound.on}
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
  const { n } = useLanguage();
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
  return <>{n(shown)}</>;
}
