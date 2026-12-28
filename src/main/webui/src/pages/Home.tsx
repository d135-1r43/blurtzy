import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { loginUrl, registerUrl } from '../api';
import { playMusic } from '../audio';
import { useLanguage } from '../i18n';
import { COLORS, Creature } from '../ui/Creature';
import { Noisemaker } from '../ui/Noisemaker';
import { Band, Burst, Letters, Splatter, Stage, Words } from '../ui/bits';
import { LanguageSelect } from '../ui/LanguageSelect';
import { LegalLinks } from '../ui/LegalLinks';
import { powerAt, useHold } from '../ui/useHold';

const SOURCE = 'https://github.com/d135-1r43/blurtzy';

const LANES = [
  { name: 'Mia', score: 3185, run: '66%', look: { body: 0, color: 3, face: 0 } },
  { name: 'Tom', score: 2903, run: '58%', look: { body: 5, color: 6, face: 4 } },
  { name: 'Oma', score: 2405, run: '46%', look: { body: 2, color: 0, face: 2 } },
];

const FANS = [[0, 0, 0], [5, 5, 4], [2, 3, 1], [1, 1, 5], [4, 4, 3], [3, 6, 2], [1, 4, 4], [2, 7, 0]].map(([body, color, face]) => ({ body, color, face }));

export default function Home() {
  const { t, n } = useLanguage();
  const signedIn = localStorage.getItem('blurtzy.signedIn') === 'yes';
  const [blurts, setBlurts] = useState<{ n: number; power: number }>({ n: 0, power: 0 });
  const { held, bind } = useHold((_, power) => setBlurts((b) => ({ n: b.n + 1, power })));
  useEffect(() => playMusic(null), []);

  // The mascot watches the pointer.
  const mascot = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const watch = (e: PointerEvent) => {
      const box = mascot.current?.getBoundingClientRect();
      if (!box) return;
      const x = e.clientX - box.left - box.width / 2;
      const y = e.clientY - box.top - box.height / 2;
      const far = Math.hypot(x, y) || 1;
      const reach = Math.min(1, far / 120) * 2.6;
      mascot.current!.style.setProperty('--lookx', `${(x / far) * reach}px`);
      mascot.current!.style.setProperty('--looky', `${(y / far) * reach}px`);
    };
    addEventListener('pointermove', watch);
    return () => removeEventListener('pointermove', watch);
  }, []);

  const start = signedIn
    ? <Link className="btn big" to="/quizzes">{t.home.openQuizzes}</Link>
    : <a className="btn big" href={registerUrl()}>{t.home.createAccount}</a>;
  const ms = held?.ms ?? 0;
  return (
    <Stage mood="pink" className="landing" bare>
      <nav className="sitenav">
        <LanguageSelect />
        <Link className="btn small" to="/join">{t.home.join}</Link>
        {!signedIn && <a className="btn small" href={loginUrl()}>{t.nav.logIn}</a>}
      </nav>
      {blurts.power === 2 && <Splatter key={blurts.n} amount={44} />}

      <Band mood="pink" top>
        <div className="hero">
          <div className="try">
            <button ref={mascot} type="button" className={`mascot ${held ? `power${powerAt(held.ms)}` : ''}`} aria-label={t.home.mascot} {...bind(0)}
              style={{ '--puffx': 1 + ms / 5500, '--puffy': 1 + ms / 7500 } as CSSProperties}>
              <Creature key={blurts.n} className={blurts.n ? 'recoil' : ''} look={{ body: 0, color: 2, face: 0 }} open={!held} />
              {blurts.n > 0 && <Burst key={`b${blurts.n}`} power={blurts.power} />}
            </button>
            <p className="stake" aria-live="polite">
              {held ? `${t.stakes[powerAt(ms)].name} ${t.stakes[powerAt(ms)].times}` : blurts.n ? `${t.stakes[blurts.power].name}!` : t.home.holdMe}
            </p>
          </div>
          <div>
            <Letters text="Blurtzy" />
            <p className="lede">{t.home.lede}</p>
            <div className="cta">{start}</div>
            <p className="aside">{t.home.aside}</p>
          </div>
        </div>
      </Band>

      <Band mood="lemon">
        <div className="step">
          <div>
            <h2><Words text={t.home.write} /></h2>
            <p>{t.home.writeText}</p>
          </div>
          <div className="sheet" aria-hidden="true">
            <b>{t.home.sample.question}</b>
            <span><Noisemaker index={0} />{t.home.sample.answers[0]}</span>
            <span className="is-right"><Noisemaker index={1} />{t.home.sample.answers[1]}<small>{t.home.sample.right}</small></span>
            <span><Noisemaker index={2} />{t.home.sample.answers[2]}</span>
          </div>
        </div>
      </Band>

      <Band mood="lagoon">
        <div className="step">
          <div>
            <h2><Words text={t.home.shout} /></h2>
            <p>{t.home.shoutText}</p>
          </div>
          <div className="room" aria-hidden="true">
            <p className="letters shout">{[...'ZOBAL'].map((c, i) => <span key={c} style={{ '--i': i } as CSSProperties}>{c}</span>)}</p>
            <ul>{[0, 1, 3, 5, 4].map((body, i) => <li key={body}><Creature look={{ body, color: (i * 3 + 1) % 8, face: i }} open={i % 2 === 0} /></li>)}</ul>
          </div>
        </div>
      </Band>

      <Band mood="tangerine">
        <div className="step">
          <div>
            <h2><Words text={t.home.hold} /></h2>
            <p>{t.home.holdText}</p>
          </div>
          <ol className="stakes">
            {t.home.risks.map((risk, i) => (
              <li key={risk} style={{ '--i': i } as CSSProperties}><Noisemaker index={2} /><strong>{t.stakes[i].times}</strong><span>{risk}</span></li>
            ))}
          </ol>
        </div>
      </Band>

      <Band mood="berry">
        <div className="step">
          <div>
            <h2><Words text={t.home.watch} /></h2>
            <p>{t.home.watchText}</p>
          </div>
          <ol className="lanes">
            {LANES.map((l) => (
              <li key={l.name} style={{ '--run': l.run, '--color': COLORS[l.look.color] } as CSSProperties}><div className="trail" /><Creature look={l.look} open /><b>{l.name} {n(l.score)}</b></li>
            ))}
          </ol>
        </div>
      </Band>

      <Band mood="pink">
        <div className="finale">
          <h2><Words text={t.home.yourTurn} /></h2>
          <div className="cta">{start}</div>
          <ul className="fans" aria-hidden="true">{FANS.map((look, i) => <li key={i} style={{ '--i': i } as CSSProperties}><Creature look={look} open={i % 2 === 0} /></li>)}</ul>
          <div className="source">
            <p>{t.home.openSource}</p>
            <a className="btn small" href={SOURCE}>
              <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z" /></svg>
              {t.home.github}
            </a>
          </div>
          <LegalLinks />
        </div>
      </Band>
    </Stage>
  );
}
