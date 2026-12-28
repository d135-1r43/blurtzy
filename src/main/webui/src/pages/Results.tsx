import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, ApiError, loginUrl, type ResultSummary } from '../api';
import { playMusic } from '../audio';
import { useLanguage } from '../i18n';
import { Desk, MainBar } from '../ui/Desk';

/** Every game this account has hosted, or with `?quiz=` those of one quiz. */
export default function Results() {
  const { t: { results: t, nav }, when, n } = useLanguage();
  const quiz = useSearchParams()[0].get('quiz');
  const [all, setAll] = useState<ResultSummary[] | null>(null);
  const [problem, setProblem] = useState('');
  const [doomed, setDoomed] = useState<ResultSummary | null>(null);
  const results = quiz ? all?.filter((r) => String(r.quizId) === quiz) : all;
  const dialog = useRef<HTMLDialogElement>(null);

  async function attempt(what: string, work: () => Promise<unknown>) {
    setProblem('');
    try {
      await work();
    } catch (e) {
      if (e instanceof ApiError && e.signedOut) location.assign(loginUrl());
      else setProblem(`${what} ${t.retry}`);
    }
  }
  const load = async () => setAll(await api.results());

  useEffect(() => {
    playMusic(null);
    attempt(t.failed.list, load);
  }, []);
  useEffect(() => { if (doomed) dialog.current?.showModal(); }, [doomed]);

  return (
    <Desk bar={<MainBar />}>
      <div className="page">
        <div className="pagehead"><h1>{nav.results}</h1></div>
        <p className="hint keeping">{t.keeping}</p>
        {quiz && <p className="notice">{t.onlyOne}<Link to="/results">{t.all}</Link><Link to={`/quizzes/${quiz}`}>{t.openQuiz}</Link></p>}
        {problem && <p className="notice bad" role="alert">{problem}</p>}
        {results?.length === 0 && (
          <div className="blankslate">
            <h2>{quiz ? t.noneOfQuiz : t.none}</h2>
            <p>{t.noneText}</p>
            <Link to="/quizzes">{t.toQuizzes}</Link>
          </div>
        )}
        {!!results?.length && (
          <table>
            <thead><tr><th>{t.quiz}</th><th>{t.players}</th><th>{t.played}</th><th>{t.right}</th><th><span className="unseen">{t.actions}</span></th></tr></thead>
            <tbody>
              {results.map((r) => (
                <tr key={r.id}>
                  <td><Link to={`/results/${r.id}`}>{r.title}</Link>{r.asked < r.total && <span className="tag">{t.partly(r.asked, r.total)}</span>}</td>
                  <td data-label={t.players}>{n(r.playerCount)}</td>
                  <td>{when(r.startedAt)}</td>
                  <td data-label={t.right}>{t.percent(r.rightPercent)}</td>
                  <td className="rowactions"><button type="button" aria-label={t.removeNamed(r.title, when(r.startedAt))} onClick={() => setDoomed(r)}>{t.remove}</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <dialog ref={dialog} onClose={() => setDoomed(null)} aria-labelledby="doomed">
        <h2 id="doomed">{t.sure}</h2>
        <p>{doomed && t.sureText(doomed.title, when(doomed.startedAt))}</p>
        <form method="dialog">
          <button>{t.keep}</button>
          <button className="danger" onClick={() => attempt(t.failed.remove, async () => { await api.removeResult(doomed!.id); await load(); })}>{t.confirm}</button>
        </form>
      </dialog>
    </Desk>
  );
}
