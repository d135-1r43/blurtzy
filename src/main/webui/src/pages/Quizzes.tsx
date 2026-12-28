import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, ApiError, loginUrl, openRoom, resultsOf, type QuizSummary } from '../api';
import { playMusic } from '../audio';
import { useLanguage } from '../i18n';
import { blankQuestion } from '../quiz';
import { Desk, MainBar } from '../ui/Desk';

export default function Quizzes() {
  const go = useNavigate();
  const { t: { quizzes: t, nav }, when } = useLanguage();
  const [quizzes, setQuizzes] = useState<QuizSummary[] | null>(null);
  const [problem, setProblem] = useState('');
  const [doomed, setDoomed] = useState<QuizSummary | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  /** Runs a request; a lost session goes back to the login, anything else is shown. */
  async function attempt(what: string, work: () => Promise<unknown>) {
    setProblem('');
    try {
      await work();
    } catch (e) {
      if (e instanceof ApiError && e.signedOut) location.assign(loginUrl());
      else setProblem(`${what} ${t.retry}`);
    }
  }
  const load = async () => setQuizzes(await api.quizzes());

  useEffect(() => {
    playMusic(null);
    attempt(t.failed.load, async () => {
      await load();
      localStorage.setItem('blurtzy.signedIn', 'yes');
    });
  }, []);
  useEffect(() => { if (doomed) dialog.current?.showModal(); }, [doomed]);

  const create = () => attempt(t.failed.create, async () => {
    const quiz = await api.create({ title: '', questions: [blankQuestion()] });
    go(`/quizzes/${quiz.id}`);
  });

  return (
    <Desk bar={<MainBar />}>
      <div className="page">
        <div className="pagehead">
          <h1>{nav.quizzes}</h1>
          <button type="button" className="primary" onClick={create}>{t.create}</button>
        </div>
        {problem && <p className="notice bad" role="alert">{problem}</p>}
        {quizzes?.length === 0 && (
          <div className="blankslate">
            <h2>{t.none}</h2>
            <p>{t.noneText[0]}<Link to="/assistants">{t.noneText[1]}</Link>{t.noneText[2]}</p>
            <button type="button" className="primary" onClick={create}>{t.createFirst}</button>
          </div>
        )}
        {!!quizzes?.length && (
          <table>
            <thead><tr><th>{t.title}</th><th>{t.questions}</th><th>{t.edited}</th><th><span className="unseen">{t.actions}</span></th></tr></thead>
            <tbody>
              {quizzes.map((q) => {
                const title = q.title || t.untitled;
                return (
                  <tr key={q.id}>
                    <td><Link to={`/quizzes/${q.id}`}>{title}</Link></td>
                    <td data-label={t.questions}>{q.questionCount}{!q.ready && <span className="tag">{t.incomplete}</span>}</td>
                    <td>{when(q.updatedAt)}</td>
                    <td className="rowactions">
                      <Link className="button" to={resultsOf(q.id)} aria-label={t.named.results(title)}>{nav.results}</Link>
                      <button type="button" aria-label={t.named.duplicate(title)} onClick={() => attempt(t.failed.duplicate, async () => { await api.copy(q.id); await load(); })}>{t.duplicate}</button>
                      <button type="button" aria-label={t.named.remove(title)} onClick={() => setDoomed(q)}>{t.remove}</button>
                      <button type="button" className="primary" disabled={!q.ready} title={q.ready ? undefined : t.finishFirst} aria-label={t.named.host(title)}
                        onClick={() => attempt(t.failed.open, async () => go(await openRoom(q.id)))}>{t.host}</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
      <dialog ref={dialog} onClose={() => setDoomed(null)} aria-labelledby="doomed">
        <h2 id="doomed">{t.sure(doomed?.title || t.untitled)}</h2>
        <p>{t.sureText(doomed?.questionCount ?? 0)}</p>
        <form method="dialog">
          <button>{t.keep}</button>
          <button className="danger" onClick={() => attempt(t.failed.remove, async () => { await api.remove(doomed!.id); await load(); })}>{t.confirm}</button>
        </form>
      </dialog>
    </Desk>
  );
}
