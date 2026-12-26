import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, ApiError, LOGIN, openRoom, type QuizSummary } from '../api';
import { playMusic } from '../audio';
import { blankQuestion } from '../quiz';
import { Desk, LogOut } from '../ui/Desk';

const when = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short' });

export default function Quizzes() {
  const go = useNavigate();
  const [quizzes, setQuizzes] = useState<QuizSummary[] | null>(null);
  const [username, setUsername] = useState('');
  const [problem, setProblem] = useState('');
  const [doomed, setDoomed] = useState<QuizSummary | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  /** Runs a request; a lost session goes back to the login, anything else is shown. */
  async function attempt(what: string, work: () => Promise<unknown>) {
    setProblem('');
    try {
      await work();
    } catch (e) {
      if (e instanceof ApiError && e.signedOut) location.assign(LOGIN);
      else setProblem(`${what} Check your connection and try again.`);
    }
  }
  const load = async () => setQuizzes(await api.quizzes());

  useEffect(() => {
    playMusic(null);
    attempt('Your quizzes did not load.', async () => {
      await Promise.all([load(), api.me().then((me) => setUsername(me.username))]);
      localStorage.setItem('blurtzy.signedIn', 'yes');
    });
  }, []);
  useEffect(() => { if (doomed) dialog.current?.showModal(); }, [doomed]);

  const create = () => attempt('The quiz was not created.', async () => {
    const quiz = await api.create({ title: '', questions: [blankQuestion()] });
    go(`/quizzes/${quiz.id}`);
  });

  return (
    <Desk bar={<><span className="spacer" /><span className="account">{username}</span><Link to="/assistants">AI assistants</Link><LogOut /></>}>
      <div className="page">
        <div className="pagehead">
          <h1>Quizzes</h1>
          <button type="button" className="primary" onClick={create}>New quiz</button>
        </div>
        {problem && <p className="notice bad" role="alert">{problem}</p>}
        {quizzes?.length === 0 && (
          <div className="blankslate">
            <h2>No quizzes yet</h2>
            <p>Create one, add your questions, and host it when you're ready. Or <Link to="/assistants">let an AI assistant write it</Link>.</p>
            <button type="button" className="primary" onClick={create}>Create your first quiz</button>
          </div>
        )}
        {!!quizzes?.length && (
          <table>
            <thead><tr><th>Title</th><th>Questions</th><th>Last edited</th><th><span className="unseen">Actions</span></th></tr></thead>
            <tbody>
              {quizzes.map((q) => {
                const title = q.title || 'Untitled quiz';
                return (
                  <tr key={q.id}>
                    <td><Link to={`/quizzes/${q.id}`}>{title}</Link></td>
                    <td>{q.questionCount}{!q.ready && <span className="tag">Incomplete</span>}</td>
                    <td>{when.format(new Date(q.updatedAt))}</td>
                    <td className="rowactions">
                      <button type="button" aria-label={`Duplicate ${title}`} onClick={() => attempt('The quiz was not duplicated.', async () => { await api.copy(q.id); await load(); })}>Duplicate</button>
                      <button type="button" aria-label={`Delete ${title}`} onClick={() => setDoomed(q)}>Delete</button>
                      <button type="button" className="primary" disabled={!q.ready} title={q.ready ? undefined : 'Finish its questions first'} aria-label={`Host ${title}`}
                        onClick={() => attempt('The room did not open.', async () => go(await openRoom(q.id)))}>Host</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
      <dialog ref={dialog} onClose={() => setDoomed(null)} aria-labelledby="doomed">
        <h2 id="doomed">Delete “{doomed?.title || 'Untitled quiz'}”?</h2>
        <p>Its {doomed?.questionCount === 1 ? 'question goes' : `${doomed?.questionCount} questions go`} with it. This can't be undone.</p>
        <form method="dialog">
          <button>Keep quiz</button>
          <button className="danger" onClick={() => attempt('The quiz was not deleted.', async () => { await api.remove(doomed!.id); await load(); })}>Delete quiz</button>
        </form>
      </dialog>
    </Desk>
  );
}
