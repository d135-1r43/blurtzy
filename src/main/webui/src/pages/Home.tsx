import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, type QuizSummary } from '../api';
import { playMusic, sfx } from '../audio';
import { Creature } from '../ui/Creature';
import { Burst, Letters, Splatter, Stage } from '../ui/bits';
import { powerAt, STAKES, useHold } from '../ui/useHold';

export default function Home() {
  const go = useNavigate();
  const [quizzes, setQuizzes] = useState<QuizSummary[] | null>(null);
  const [code, setCode] = useState('');
  const [problem, setProblem] = useState('');
  const [blurts, setBlurts] = useState<{ n: number; power: number }>({ n: 0, power: 0 });
  const { held, bind } = useHold((_, power) => setBlurts((b) => ({ n: b.n + 1, power })));

  useEffect(() => {
    playMusic(null);
    api.quizzes().then(setQuizzes, () => setProblem('The quiz shelf did not load. Is the server running?'));
  }, []);

  // The mascot watches the pointer.
  const mascot = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const watch = (e: PointerEvent) => {
      const box = mascot.current?.getBoundingClientRect();
      if (!box) return;
      const x = e.clientX - box.left - box.width / 2;
      const y = e.clientY - box.top - box.height / 2;
      const far = Math.hypot(x, y) || 1;
      const reach = Math.min(1, far / 120) * 4;
      mascot.current!.style.setProperty('--lookx', `${(x / far) * reach}px`);
      mascot.current!.style.setProperty('--looky', `${(y / far) * reach}px`);
    };
    addEventListener('pointermove', watch);
    return () => removeEventListener('pointermove', watch);
  }, []);

  async function join(e: FormEvent) {
    e.preventDefault();
    const wanted = code.trim().toUpperCase();
    if (!wanted) return;
    try {
      if ((await api.exists(wanted)).exists) {
        sfx('join');
        go(`/play/${wanted}`);
      } else {
        setProblem(`No room called ${wanted}. Check the code on the big screen.`);
      }
    } catch {
      setProblem('The server did not answer. Try again in a moment.');
    }
  }

  async function host(quiz: QuizSummary) {
    sfx('pop');
    try {
      const room = await api.open(quiz.id);
      localStorage.setItem(`blurtzy.host.${room.code}`, JSON.stringify(room));
      go(`/host/${room.code}`);
    } catch {
      setProblem('That room did not open. Try again in a moment.');
    }
  }

  const ms = held?.ms ?? 0;
  return (
    <Stage mood="pink" className="home">
      {blurts.power === 2 && <Splatter key={blurts.n} amount={30} />}
      <section className="hero">
        <button ref={mascot} type="button" className={`mascot ${held ? `power${powerAt(held.ms)}` : ''}`} aria-label="Hold to inflate, let go to blurt" {...bind(0)}
          style={{ transform: `scale(${1 + ms / 5500}, ${1 + ms / 7500})` }}>
          <Creature key={blurts.n} className={blurts.n ? 'recoil' : ''} look={{ body: 0, color: 2, face: 0 }} open={!held} />
          {blurts.n > 0 && <Burst key={`b${blurts.n}`} power={blurts.power} />}
        </button>
        <div>
          <Letters text="Blurtzy" />
          <p className="lede">The quiz where you hold your answer in. The longer you hold, the bigger the blurt, and the more it costs when you're wrong.</p>
          <p className="stake" aria-live="polite">
            {held ? `${STAKES[powerAt(ms)].name} ${STAKES[powerAt(ms)].times}` : blurts.n ? `${STAKES[blurts.power].name}!` : 'Hold the blob to try it'}
          </p>
        </div>
      </section>

      <form className="join" onSubmit={join}>
        <label htmlFor="code">Got a room code?</label>
        <input id="code" value={code} maxLength={5} autoComplete="off" autoCapitalize="characters" spellCheck={false}
          placeholder="ZOBAL" onChange={(e) => { setCode(e.target.value.toUpperCase()); setProblem(''); }} />
        <button className="btn" disabled={!code.trim()}>Join room</button>
      </form>
      {problem && <p className="problem" role="alert">{problem}</p>}

      <section className="shelf">
        <div className="shelf-head">
          <h2>Host a game</h2>
          <Link className="btn small" to="/make">Make a quiz</Link>
        </div>
        <ul>
          {quizzes?.map((q, i) => (
            <li key={q.id} style={{ '--i': i } as CSSProperties}>
              <span className="emoji" aria-hidden="true">{q.emoji}</span>
              <div>
                <strong>{q.title}</strong>
                <span>{q.questionCount} {q.questionCount === 1 ? 'question' : 'questions'}</span>
              </div>
              {q.mine && <Link className="btn small quiet" to={`/make/${q.id}`} aria-label={`Edit ${q.title}`}>Edit</Link>}
              <button type="button" className="btn small" onClick={() => host(q)} aria-label={`Host ${q.title}`}>Host</button>
            </li>
          ))}
        </ul>
      </section>
    </Stage>
  );
}
