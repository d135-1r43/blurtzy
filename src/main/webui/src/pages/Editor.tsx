import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, type Draft, type Question } from '../api';
import { sfx } from '../audio';
import { ANSWER_NAMES, Noisemaker } from '../ui/Noisemaker';
import { Stage } from '../ui/bits';

const EMOJI = ['🧠', '🎉', '🌍', '🎬', '🎸', '⚽', '🧪', '🍕', '🐸', '💼'];
const TIMES = [10, 20, 30, 45, 60, 90];
const blank = (): Question => ({ text: '', answers: ['', '', '', ''], correct: [], seconds: 20, fact: null });

/** Drops empty answers and moves the right-answer marks along with the ones that stay. */
function tidy(q: Question): Question {
  const kept = q.answers.map((text, i) => ({ text: text.trim(), right: q.correct.includes(i) })).filter((a) => a.text);
  return {
    ...q, text: q.text.trim(), fact: q.fact?.trim() || null,
    answers: kept.map((a) => a.text), correct: kept.flatMap((a, i) => (a.right ? [i] : [])),
  };
}

function flaw(d: Draft): string {
  if (!d.title) return 'Give the quiz a title.';
  for (const [i, q] of d.questions.entries()) {
    if (!q.text) return `Question ${i + 1} needs its question.`;
    if (q.answers.length < 2) return `Question ${i + 1} needs at least two answers.`;
    if (!q.correct.length) return `Mark a right answer in question ${i + 1}.`;
  }
  return '';
}

export default function Editor() {
  const { id } = useParams();
  const go = useNavigate();
  const [draft, setDraft] = useState<Draft | null>(id ? null : { title: '', emoji: EMOJI[0], questions: [blank()] });
  const [problem, setProblem] = useState('');
  const [sure, setSure] = useState(false);

  useEffect(() => {
    if (!id) return;
    api.quiz(id).then(
      (q) => setDraft({ ...q, questions: q.questions.map((x) => ({ ...x, answers: [...x.answers, '', '', '', ''].slice(0, 4) })) }),
      () => setProblem('This quiz can only be edited in the browser that made it.'),
    );
  }, [id]);

  if (!draft) {
    return <Stage mood="pink" className="center"><h1>{problem ? 'Not your quiz' : 'Fetching the quiz'}</h1><p>{problem}</p><Link className="btn" to="/">Back to the shelf</Link></Stage>;
  }

  const change = (i: number, patch: Partial<Question>) =>
    setDraft({ ...draft, questions: draft.questions.map((q, n) => (n === i ? { ...q, ...patch } : q)) });

  async function save(e: FormEvent) {
    e.preventDefault();
    const clean: Draft = { title: draft!.title.trim(), emoji: draft!.emoji, questions: draft!.questions.map(tidy) };
    const wrong = flaw(clean);
    if (wrong) return setProblem(wrong);
    try {
      await api.save(clean, id);
      sfx('right');
      go('/');
    } catch {
      setProblem('The quiz was not saved. Check your connection and try again.');
    }
  }

  async function remove() {
    if (!sure) return setSure(true);
    try {
      await api.remove(id!);
      go('/');
    } catch {
      setProblem('The quiz was not deleted. Try again in a moment.');
    }
  }

  return (
    <Stage mood="pink" className="editor">
      <form onSubmit={save}>
        <header>
          <h1>{id ? 'Edit quiz' : 'Make a quiz'}</h1>
          <label>Title<input value={draft.title} maxLength={80} onChange={(e) => setDraft({ ...draft, title: e.target.value })} /></label>
          <fieldset className="emojis">
            <legend>Cover</legend>
            {[...new Set([draft.emoji, ...EMOJI])].map((x) => (
              <label key={x}><input type="radio" name="emoji" checked={draft.emoji === x} onChange={() => setDraft({ ...draft, emoji: x })} /><span>{x}</span></label>
            ))}
          </fieldset>
        </header>
        {draft.questions.map((q, i) => (
          <fieldset className="qcard" key={i}>
            <legend>Question {i + 1}</legend>
            <label>Question<textarea rows={2} value={q.text} maxLength={160} onChange={(e) => change(i, { text: e.target.value })} /></label>
            <div className="qanswers">
              {q.answers.map((a, n) => (
                <div key={n} className={`qanswer a${n}`}>
                  <Noisemaker index={n} />
                  <input value={a} maxLength={80} aria-label={`Answer ${ANSWER_NAMES[n]}`} placeholder={n < 2 ? 'Answer' : 'Answer (optional)'}
                    onChange={(e) => change(i, { answers: q.answers.map((old, k) => (k === n ? e.target.value : old)) })} />
                  <label className="tick"><input type="checkbox" checked={q.correct.includes(n)}
                    onChange={(e) => change(i, { correct: e.target.checked ? [...q.correct, n].sort() : q.correct.filter((c) => c !== n) })} />Right</label>
                </div>
              ))}
            </div>
            <div className="qrow">
              <label>Time<select value={q.seconds} onChange={(e) => change(i, { seconds: Number(e.target.value) })}>
                {[...new Set([...TIMES, q.seconds])].sort((a, b) => a - b).map((s) => <option key={s} value={s}>{s} seconds</option>)}
              </select></label>
              <label className="grow">Fun fact for the reveal (optional)<input value={q.fact ?? ''} maxLength={200} onChange={(e) => change(i, { fact: e.target.value })} /></label>
              {draft.questions.length > 1 && <button type="button" className="btn small quiet" onClick={() => setDraft({ ...draft, questions: draft.questions.filter((_, n) => n !== i) })}>Remove question</button>}
            </div>
          </fieldset>
        ))}
        {problem && <p className="problem" role="alert">{problem}</p>}
        <footer className="actions">
          <button type="button" className="btn quiet" disabled={draft.questions.length >= 50} onClick={() => { sfx('pop'); setDraft({ ...draft, questions: [...draft.questions, blank()] }); }}>Add question</button>
          <button className="btn">Save quiz</button>
          <Link className="btn quiet" to="/">Cancel</Link>
          {id && <button type="button" className="btn quiet" onClick={remove}>{sure ? 'Really delete it?' : 'Delete quiz'}</button>}
        </footer>
      </form>
    </Stage>
  );
}
