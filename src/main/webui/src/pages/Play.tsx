import { useEffect, useState, type CSSProperties, type FormEvent } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import type { Look, RoomState } from '../api';
import { sfx } from '../audio';
import { useRemaining, useRoom } from '../room';
import { BODIES, COLORS, Creature, FACES } from '../ui/Creature';
import { Noisemaker } from '../ui/Noisemaker';
import { Bump, Burst, Rolling, Splatter, Stage, Words } from '../ui/bits';
import { blurtSound, powerAt, STAKES, useHold } from '../ui/useHold';

const COLOR_NAMES = ['Bubblegum', 'Tangerine', 'Lemon', 'Lime', 'Lagoon', 'Blueberry', 'Grape', 'Milk'];
const pick = (n: number) => Math.floor(Math.random() * n);

export default function Play() {
  const code = useParams().code!.toUpperCase();
  // Tabs of one browser share a seat; ?seat=anything gives a tab its own player.
  const seat = useSearchParams()[0].get('seat');
  const key = `blurtzy.seat.${code}${seat ? `.${seat}` : ''}`;
  const { state, error, online, send } = useRoom(code, () => {
    const token = localStorage.getItem(key);
    return token ? { t: 'join', token } : null;
  });

  const token = state?.me?.token;
  useEffect(() => { if (token) localStorage.setItem(key, token); }, [key, token]);
  const kicked = error?.reason === 'kicked';
  useEffect(() => { if (kicked) localStorage.removeItem(key); }, [key, kicked]);

  const phase = state?.phase;
  const right = state?.me?.right;
  const streak = state?.me?.streak ?? 0;
  const played = state?.me?.choice != null;
  useEffect(() => {
    if (phase !== 'REVEAL') return;
    sfx(right ? 'right' : 'wrong');
    navigator.vibrate?.(right ? [40, 40, 90] : 220);
    if (streak < 2) return;
    const id = setTimeout(() => sfx('fizz'), 450);
    return () => clearTimeout(id);
  }, [phase, right, streak]);

  if (error && ['kicked', 'no-room', 'over'].includes(error.reason)) {
    return (
      <Stage mood="tangerine" className="center">
        <Creature look={{ body: 4, color: 5, face: 2 }} />
        <h1>{kicked ? 'Popped' : 'No room here'}</h1>
        <p>{error.text}</p>
        <Link className="btn" to="/join">Enter another code</Link>
      </Stage>
    );
  }
  if (!state?.me) {
    return <Dresser code={code} problem={error?.reason === 'need-name' ? '' : error?.text ?? ''} online={online}
      join={(name, look) => send({ t: 'join', name, look })} />;
  }

  const me = state.me;
  const strip = (
    <footer className="mebar">
      <Creature look={me.look} />
      <strong>{me.name}</strong>
      <span>{online ? <Bump value={me.score.toLocaleString('en')} /> : 'Reconnecting'}</span>
    </footer>
  );

  if (state.phase === 'LOBBY') {
    return (
      <Stage mood="lemon" className="phone center">
        <Fidget look={me.look} />
        <h1>You're in, {me.name}</h1>
        <p>The host starts the game on the big screen. Until then, poke your creature.</p>
      </Stage>
    );
  }
  if (state.phase === 'GET_READY') {
    return (
      <Stage mood="lagoon" className="phone center">
        <p className="progress">Question {state.index + 1} of {state.total}</p>
        <h1 className="question"><Words text={state.question!.text} /></h1>
        <p>{state.doublePoints ? 'Final question. Everything counts double.' : 'Tap to blurt. Hold to raise the stakes.'}</p>
        {strip}
      </Stage>
    );
  }
  if (state.phase === 'ANSWERING') {
    if (played) {
      return (
        <Stage mood="lagoon" className={`phone center shake${me.power}`}>
          <div className={`fidget size${me.power}`}>
            <Noisemaker index={me.choice!} loud className="recoil" />
            <Burst power={me.power} />
          </div>
          <h1>{STAKES[me.power].name}!</h1>
          <p>{state.question!.answers![me.choice!]}</p>
          {strip}
        </Stage>
      );
    }
    return <Pad key={state.index} state={state} footer={strip}
      answer={(choice, power) => send({ t: 'answer', question: state.index, choice, power })} />;
  }
  if (state.phase === 'REVEAL' || state.phase === 'SCOREBOARD') {
    return (
      <Stage mood={me.right ? 'lemon' : 'tangerine'} scene={`${state.index}`} className="phone center">
        {me.right && state.phase === 'REVEAL' && <Splatter amount={24} />}
        <Creature look={me.look} open={me.right} className={me.right ? 'recoil' : 'deflated'} />
        <h1 className={me.right ? 'tada' : 'droop'}>{me.right ? 'Right!' : played ? 'Nope' : 'Too slow'}</h1>
        {me.gain !== 0 && <p className="gain">{me.gain > 0 ? '+' : '−'}{Math.abs(me.gain).toLocaleString('en')}</p>}
        {!me.right && <p>It was {state.question!.correct!.map((i) => state.question!.answers![i]).join(' or ')}.</p>}
        {me.streak > 1 && <p className="stake">{me.streak} in a row. Your fizz bonus is growing.</p>}
        <p>Place {me.rank} of {state.playerCount} with <strong><Rolling from={me.score - me.gain} to={me.score} /></strong></p>
      </Stage>
    );
  }
  return (
    <Stage mood="berry" className="phone center">
      {me.rank <= 3 && <Splatter />}
      <Creature look={me.look} open={me.rank === 1} className="breathing" />
      <h1>{me.rank === 1 ? 'Champion of goo' : `Place ${me.rank}`}</h1>
      <p>{me.score.toLocaleString('en')} points among {state.playerCount} {state.playerCount === 1 ? 'player' : 'players'}</p>
      <Link className="btn" to="/join">Leave room</Link>
    </Stage>
  );
}

/** Something to poke while waiting. */
function Fidget({ look }: { look: Look }) {
  const [poke, setPoke] = useState({ n: 0, power: 0 });
  return (
    <button type="button" className="fidget" aria-label="Poke your creature" onClick={() => {
      const power = pick(3);
      blurtSound(power);
      setPoke({ n: poke.n + 1, power });
    }}>
      <Creature key={poke.n} className={poke.n ? 'recoil' : ''} look={look} open={poke.n % 2 === 1} />
      {poke.n > 0 && <Burst key={`b${poke.n}`} power={poke.power} />}
    </button>
  );
}

function Dresser({ code, problem, online, join }: { code: string; problem: string; online: boolean; join: (name: string, look: Look) => void }) {
  const [name, setName] = useState('');
  const [look, setLook] = useState<Look>(() => ({ body: pick(BODIES.length), color: pick(COLORS.length), face: pick(FACES.length) }));
  const cycle = (part: keyof Look, size: number) => {
    sfx('pop');
    setLook((l) => ({ ...l, [part]: (l[part] + 1) % size }));
  };
  function submit(e: FormEvent) {
    e.preventDefault();
    sfx('join');
    join(name.trim(), look);
  }
  return (
    <Stage mood="lemon" className="phone center">
      <h1>Room {code}</h1>
      <Creature key={`${look.body}${look.color}${look.face}`} look={look} className="recoil" />
      <div className="parts">
        <button type="button" className="btn small quiet" onClick={() => cycle('body', BODIES.length)}>Body: {BODIES[look.body].name}</button>
        <button type="button" className="btn small quiet" onClick={() => cycle('color', COLORS.length)}>Goo: {COLOR_NAMES[look.color]}</button>
        <button type="button" className="btn small quiet" onClick={() => cycle('face', FACES.length)}>Face: {FACES[look.face]}</button>
      </div>
      <form className="name" onSubmit={submit}>
        <label htmlFor="name">Your name</label>
        <input id="name" value={name} maxLength={14} autoComplete="off" onChange={(e) => setName(e.target.value)} />
        {problem && <p className="problem" role="alert">{problem}</p>}
        <button className="btn big" disabled={!name.trim() || !online}>{online ? 'Jump in' : 'Connecting'}</button>
      </form>
    </Stage>
  );
}

function Pad({ state, answer, footer }: { state: RoomState; answer: (choice: number, power: number) => void; footer: React.ReactNode }) {
  const remaining = useRemaining(state);
  const { held, bind } = useHold(answer, state.endsAt);
  const power = held ? powerAt(held.ms) : 0;
  const answers = state.question!.answers!;
  const wordy = answers.some((a) => a.length > 36);
  return (
    <Stage mood="lagoon" className="phone padstage">
      <div className="fuse" aria-hidden="true"><i style={{ transform: `scaleX(${remaining / state.totalMs})` }} /></div>
      <p className={`padquestion ${wordy ? 'long' : ''}`}>{state.question!.text}</p>
      <div className={`pad n${answers.length} ${wordy ? 'long' : ''}`}>
        {answers.map((text, i) => {
          const mine = held?.target === i;
          return (
            <button key={i} type="button" className={`answer a${i} ${mine ? `held power${power}` : held ? 'shy' : ''}`}
              style={{ '--i': i } as CSSProperties} {...bind(i)}>
              <Noisemaker index={i} style={{ '--puff': mine ? 1 + held.ms / 2600 : 1 } as CSSProperties} />
              <span className="text">{text}</span>
            </button>
          );
        })}
      </div>
      <p key={held ? power : 'idle'} className={`stake ${held ? 'bump' : ''} level${power}`} aria-live="polite">
        {held
          ? <><strong>{STAKES[power].name} {STAKES[power].times}</strong> {power && state.doublePoints ? `lose ${power * 500} if wrong` : STAKES[power].risk}</>
          : 'Tap to blurt. Hold to raise the stakes.'}
      </p>
      {footer}
    </Stage>
  );
}
