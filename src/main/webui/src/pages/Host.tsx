import { QRCodeSVG } from 'qrcode.react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { Player, RoomState } from '../api';
import { playMusic, preloadMusic, sfx, type Theme } from '../audio';
import { useLanguage, type Texts } from '../i18n';
import { useRemaining, useRoom } from '../room';
import { COLORS, Creature } from '../ui/Creature';
import { Noisemaker } from '../ui/Noisemaker';
import { Bump, Letters, MuteButton, Rolling, Splatter, Stage, Words } from '../ui/bits';

const MUSIC: Record<RoomState['phase'], Theme> = {
  LOBBY: 'lobby', GET_READY: 'question', ANSWERING: 'question', REVEAL: 'scores', SCOREBOARD: 'scores', PODIUM: 'podium',
};

/** Texts past `limit` characters drop one step in size so that the longest ones still fit. */
const long = (text: string, limit: number) => (text.length > limit ? 'long' : '');

export default function Host() {
  const code = useParams().code!.toUpperCase();
  const { t: all } = useLanguage();
  const t = all.host;
  const room = useMemo(() => {
    const saved = localStorage.getItem(`blurtzy.host.${code}`);
    return saved ? (JSON.parse(saved) as { hostKey: string; joinBase: string }) : null;
  }, [code]);
  const { state, error, online, send } = useRoom(code, () => ({ t: 'host', key: room?.hostKey ?? '' }));
  const remaining = useRemaining(state);
  const [phones, setPhones] = useState<string[]>([]);
  const phase = state?.phase;

  useEffect(() => {
    if (phase) playMusic(MUSIC[phase]);
    if (phase === 'GET_READY') sfx('ready');
    if (phase === 'REVEAL') sfx('times-up');
    if (phase === 'SCOREBOARD') sfx('scores');
    if (phase !== 'PODIUM') return;
    sfx('drumroll');
    const id = setTimeout(() => sfx('champion'), 3500);
    return () => clearTimeout(id);
  }, [phase]);
  useEffect(() => {
    preloadMusic();
    return () => playMusic(null);
  }, []);

  const count = state?.playerCount ?? 0;
  const before = useRef(0);
  useEffect(() => {
    if (phase === 'LOBBY' && count !== before.current) sfx(count > before.current ? 'join' : 'leave');
    before.current = count;
  }, [count, phase]);

  const second = Math.ceil(remaining / 1000);
  useEffect(() => {
    if (phase === 'ANSWERING' && second > 0 && second <= 5) sfx('tick');
  }, [phase, second]);

  // Space moves the game on wherever the last click went. Controls reached with Tab keep the key for themselves.
  const onward = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    // Keyboard presses arrive as clicks too, with a count of 0.
    const click = (e: MouseEvent) => {
      if (!e.detail) return;
      (document.activeElement as HTMLElement | null)?.blur();
      onward.current?.focus();
    };
    const press = (e: KeyboardEvent) => {
      if (e.key !== ' ' || !onward.current || document.activeElement !== document.body) return;
      e.preventDefault();
      if (!e.repeat) onward.current.click();
    };
    addEventListener('click', click);
    addEventListener('keydown', press);
    return () => {
      removeEventListener('click', click);
      removeEventListener('keydown', press);
    };
  }, []);

  if (error || !state) {
    return (
      <Stage mood="pink" className="center">
        <h1>{error ? t.closed : t.opening}</h1>
        {error && <><p>{all.roomErrors[error.reason] ?? error.text}</p><Link className="btn" to="/quizzes">{t.back}</Link></>}
      </Stage>
    );
  }

  const next = (label: string, disabled = false) => (
    <button ref={onward} type="button" className="btn big" key={state.phase} autoFocus disabled={disabled} aria-keyshortcuts="Space" onClick={() => { sfx('pop'); send({ t: 'next' }); }}>
      {label}
      {!disabled && <kbd aria-hidden="true">{t.space}</kbd>}
    </button>
  );
  const bar = (action?: React.ReactNode) => (
    <footer className="hostbar">
      <span className="roomcode">{code}</span>
      <span>{online ? state.title : t.offline}</span>
      <MuteButton />
      {action}
    </footer>
  );
  const last = state.index === state.total - 1;

  const screen = () => { switch (state.phase) {
    case 'LOBBY':
      return <Lobby state={state} joinBase={room?.joinBase ?? location.origin} kick={(id) => send({ t: 'kick', id })}
        footer={bar(next(count ? t.start(count) : t.waiting, !count))} />;
    case 'GET_READY':
      return (
        <Stage mood="lagoon" scene={state.phase + state.index} className="host ready">
          <p className="progress">{all.questionOf(state.index + 1, state.total)}</p>
          <h1 className={`question ${long(state.question!.text, 70)}`}><Words text={state.question!.text} /></h1>
          {state.doublePoints && <p className="stake double">{t.finalDouble}</p>}
          <Creature className="breathing" look={{ body: 4, color: 0, face: 1 }} />
          {bar(next(t.openAnswers))}
        </Stage>
      );
    case 'ANSWERING':
      return (
        <Stage mood="lagoon" className="host">
          <h1 className={`question ${long(state.question!.text, 60)}`}>{state.question!.text}</h1>
          <div className="pressure">
            <Gauge fraction={remaining / state.totalMs} second={second} />
            <p><strong><Bump value={state.answered ?? 0} /></strong> {t.blurted(count)}</p>
          </div>
          <Answers state={state} />
          {bar(next(t.closeAnswers))}
        </Stage>
      );
    case 'REVEAL':
      return (
        <Stage mood="lagoon" className="host">
          <h1 className={`question ${long(state.question!.text, 60)}`}>{state.question!.text}</h1>
          <p className="fact">{state.question!.fact}</p>
          <Answers state={state} />
          {bar(next(last ? t.crown : t.showScores))}
        </Stage>
      );
    case 'SCOREBOARD':
      return (
        <Stage mood="tangerine" scene={state.phase + state.index} className="host">
          <Race key={state.index} players={state.players!} first={state.index === 0} />
          {bar(next(state.index + 2 === state.total ? t.finalQuestion : t.nextQuestion))}
        </Stage>
      );
    case 'PODIUM':
      return (
        <Stage mood="berry" scene={state.phase + state.index} className="host">
          <Splatter amount={70} />
          <h1 className={long(state.title, 28)}>{state.title}</h1>
          <Podium players={state.players!} />
          {bar(
            <>
              <Link className="btn quiet" to="/quizzes">{t.again}</Link>
              <Link className="btn big" to={`/results/${state.resultId}`}>{t.results}</Link>
            </>,
          )}
        </Stage>
      );
  } };

  if (!state.debug) return screen();
  return (
    <div className="debugroom">
      <div className="debughost">
        {screen()}
        <details className="debug">
          <summary>Debug</summary>
          {[1, 5, 25].map((n) => (
            <button key={n} type="button" className="btn small" onClick={() => send({ t: 'bots', count: n })}>Add {n} {n === 1 ? 'bot' : 'bots'}</button>
          ))}
          <button type="button" className="btn small" onClick={() => send({ t: 'bots', count: 0 })}>Remove bots</button>
          <button type="button" className="btn small" onClick={() => setPhones([...phones, crypto.getRandomValues(new Uint32Array(1))[0].toString(36)])}>Add a phone</button>
          {phones.length > 0 && <button type="button" className="btn small" onClick={() => setPhones(phones.slice(0, -1))}>Hide a phone</button>}
        </details>
      </div>
      {phones.map((seat, i) => <iframe key={seat} title={`Phone ${i + 1}`} src={`/play/${code}?seat=${seat}`} />)}
    </div>
  );
}

function Lobby({ state, joinBase, kick, footer }: { state: RoomState; joinBase: string; kick: (id: string) => void; footer: React.ReactNode }) {
  const t = useLanguage().t.host;
  return (
    <Stage mood="lemon" className="host lobby">
      <section className="invite">
        <div className="qr"><QRCodeSVG value={`${joinBase}/play/${state.code}`} size={220} fgColor="#2a1140" bgColor="#fff9fd" title={t.scanTitle} /></div>
        <div>
          <p>{t.scan[0]}<strong>{joinBase.replace(/^https?:\/\//, '')}/join</strong>{t.scan[1]}</p>
          <Letters className="shout" text={state.code} />
        </div>
      </section>
      <ul className={`crowd ${state.players!.length > 24 ? 'packed' : ''}`} aria-label={t.players}>
        {state.players!.length === 0 && <li className="empty">{t.empty}</li>}
        {[...state.players!].sort((a, b) => a.name.localeCompare(b.name)).map((p) => (
          <li key={p.id} className={p.connected ? '' : 'away'}>
            <button type="button" onClick={() => kick(p.id)} title={t.remove(p.name)} aria-label={t.remove(p.name)}>
              <Creature look={p.look} calm={state.players!.length > 40} />
              <span>{p.name}</span>
            </button>
          </li>
        ))}
      </ul>
      {footer}
    </Stage>
  );
}

/** A creature under pressure: it swells as time runs out. */
function Gauge({ fraction, second }: { fraction: number; second: number }) {
  const t = useLanguage().t.host;
  return (
    <div className={`gauge ${second <= 5 ? 'panic' : ''}`} role="timer" aria-label={t.secondsLeft(second)}>
      <div className="swell" style={{ transform: `scale(${0.62 + (1 - fraction) * 0.38})` }}>
        <svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" /></svg>
      </div>
      <Bump value={second} />
    </div>
  );
}

/** More would only be a smear; the number next to them tells the whole story. */
const MOST_FANS = 12;

function Answers({ state }: { state: RoomState }) {
  const t = useLanguage().t.host;
  const { answers = [], correct } = state.question!;
  return (
    <ol className={`answers n${answers.length} ${long(answers.reduce((a, b) => (b.length > a.length ? b : a)), 36)}`}>
      {answers.map((text, i) => {
        const verdict = correct ? (correct.includes(i) ? 'yes' : 'no') : '';
        return (
          <li key={i} className={`answer a${i} ${verdict}`} style={{ '--i': i } as React.CSSProperties}>
            <Noisemaker index={i} loud={verdict === 'yes'} />
            <div className="pick">
              <span className="text">{text}</span>
              {state.counts && state.counts[i] > 0 && (
                <ul className="voters" aria-hidden="true">
                  {state.players!.filter((p) => p.choice === i).slice(0, MOST_FANS).map((p, n) => (
                    <li key={p.id} style={{ '--n': n } as React.CSSProperties}>
                      <Creature look={p.look} open={verdict === 'yes'} calm={state.playerCount > 40} className={verdict === 'no' ? 'deflated' : ''} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
            {state.counts && (
              <div className={`votes ${state.counts[i] ? '' : 'none'}`}>
                {verdict === 'yes' && <b>{t.right}</b>}
                <strong role="img" aria-label={t.pickedBy(state.counts[i])}>{state.counts[i]}</strong>
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/** One line of commentary about the top of the table. */
function headline([a, b]: Player[], first: boolean, t: Texts['host'], n: (x: number) => string) {
  if (!a.score) return t.noPoints;
  if (b?.score === a.score) return t.tied(a.name, b.name);
  if (first) return t.first(a.name);
  if (a.previousRank > 1) return t.lead(a.name);
  const gap = b ? a.score - b.score : Infinity;
  return gap <= 300 ? t.close(b.name, n(gap), a.name) : t.onTop(a.name);
}

/** Goo race: shows the old standings, then everyone dashes to their new score, dripping goo, and the lanes swap places. */
function Race({ players, first }: { players: Player[]; first: boolean }) {
  const { t: { host: t }, n } = useLanguage();
  const top = players.slice(0, 7);
  const [gushed, setGushed] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => {
      setGushed(true);
      sfx('fizz');
    }, 1300);
    return () => clearTimeout(id);
  }, []);
  const old = [...top].sort((a, b) => a.previousRank - b.previousRank);
  const best = Math.max(1, ...top.map((p) => Math.max(p.score, p.score - p.gain)));
  const title = gushed ? headline(players, first, t, n) : t.scores;
  return (
    <>
      <h1 className={`headline ${long(title, 28)}`} key={String(gushed)} aria-live="polite"><Words text={title} /></h1>
      <ol className={`race ${gushed ? 'gushed' : ''}`} style={{ '--rows': Math.max(4, top.length) } as React.CSSProperties}>
        {top.map((p, i) => {
          const before = p.score - p.gain;
          const shown = gushed ? p.score : before;
          const climbed = first ? 0 : p.previousRank - p.rank;
          return (
            <li key={p.id} style={{ '--row': gushed ? i : old.indexOf(p), '--i': i, '--run': shown / best, '--color': COLORS[p.look.color] } as React.CSSProperties}>
              <div className="plate">
                <span className="rank"><Bump value={gushed ? p.rank : p.previousRank} /></span>
                <strong>{p.name}</strong>
              </div>
              <div className="trail" />
              <div className={`rider ${gushed && climbed > 0 ? 'climbed' : ''} ${gushed && p.gain < 0 ? 'slipped' : ''}`}>
                <Creature look={p.look} open={gushed && p.gain > 0} />
                {gushed && p.rank === 1 && p.score > 0 && (
                  <svg className="crown" viewBox="0 0 60 40" aria-label={t.leader}><path d="M5 35 3 9l15 12L30 4l12 17L57 9l-2 26Z" /></svg>
                )}
              </div>
              <div className="tally">
                <span className="score"><Rolling from={before} to={shown} /></span>
                {gushed && p.gain !== 0 && <span className={`chip ${p.gain < 0 ? 'loss' : ''}`}>{p.gain > 0 ? '+' : '−'}{n(Math.abs(p.gain))}</span>}
                {gushed && climbed > 0 && <span className="chip up">{t.up(climbed)}</span>}
                {gushed && p.streak > 1 && <span className="chip hot">{t.inARow(p.streak)}</span>}
              </div>
            </li>
          );
        })}
      </ol>
    </>
  );
}

function Podium({ players }: { players: Player[] }) {
  const { n } = useLanguage();
  const order = [1, 0, 2].filter((i) => players[i]);
  return (
    <ol className="podium">
      {order.map((i) => (
        <li key={players[i].id} className={`place p${i}`}>
          <Creature look={players[i].look} open={i === 0} />
          <strong>{players[i].name}</strong>
          <div className="block"><b>{players[i].rank}</b><span>{n(players[i].score)}</span></div>
        </li>
      ))}
    </ol>
  );
}
