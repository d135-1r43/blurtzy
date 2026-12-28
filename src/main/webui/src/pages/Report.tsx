import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, ApiError, loginUrl, type Insight, type QuestionStats, type Report as Data } from '../api';
import { playMusic } from '../audio';
import { language, useLanguage } from '../i18n';
import { Desk, MainBar } from '../ui/Desk';
import { Snippet } from '../ui/Snippet';

/** More names than this would bury the sentence they are in. */
const MOST_NAMES = 12;

const anchor = (number: number) => `question-${number}`;

/** Opens a question's details before the browser scrolls there. */
const reveal = (number: number) => {
  const target = document.getElementById(anchor(number));
  if (target instanceof HTMLDetailsElement) target.open = true;
};

/** What a teacher can take away from one game. All figures come from Report.java. */
export default function Report() {
  const id = useParams().id!;
  const { t: { results: t }, when, n } = useLanguage();
  const [data, setData] = useState<Data | null>(null);
  const [problem, setProblem] = useState<'gone' | 'load' | ''>('');
  const [order, setOrder] = useState<'unsure' | 'played'>('unsure');

  useEffect(() => {
    playMusic(null);
    let left = false;
    let timer: ReturnType<typeof setTimeout>;
    // The link on the podium can be faster than the server writes, so a missing result gets a second chance
    const load = (tries: number) => api.result(id).then((r) => { if (!left) setData(r); }, (e) => {
      if (left) return;
      const status = e instanceof ApiError ? e : null;
      if (status?.signedOut) location.assign(loginUrl());
      else if (status?.status === 404 && tries > 0) timer = setTimeout(() => load(tries - 1), 700);
      else setProblem(status?.status === 404 ? 'gone' : 'load');
    });
    load(2);
    return () => { left = true; clearTimeout(timer); };
  }, [id]);

  if (!data) {
    return (
      <Desk bar={<MainBar />}>
        <div className="page">{problem && <><p className="notice bad" role="alert">{problem === 'gone' ? t.gone : `${t.failed.load} ${t.retry}`}</p><Link to="/results">{t.all}</Link></>}</div>
      </Desk>
    );
  }

  const questions = order === 'played' ? data.questions
    // Questions nobody answered go last: they were probably skipped
    : [...data.questions].sort((a, b) => (a.certainty ?? 101) - (b.certainty ?? 101) || a.rightPercent - b.rightPercent || a.number - b.number);
  const csv = (what: string) => `/api/results/${id}/${what}.csv?lang=${language()}`;

  return (
    <Desk bar={<MainBar />}>
      <div className="page report">
        <Link className="back" to="/results">{t.all}</Link>
        <div className="pagehead">
          <div>
            <h1>{data.title}</h1>
            <p className="hint">{when(data.startedAt)}</p>
          </div>
        </div>
        <dl className="tiles">
          <div><dt>{t.players}</dt><dd>{n(data.ranking.length)}</dd></div>
          <div><dt>{t.asked}</dt><dd>{data.asked < data.total ? t.of(data.asked, data.total) : data.asked}</dd></div>
          <div><dt>{t.right}</dt><dd>{t.percent(data.rightPercent)}</dd></div>
        </dl>

        <section aria-labelledby="insights">
          <h2 id="insights">{t.insights}</h2>
          {data.insights.length === 0 && <p className="hint">{t.noInsights}</p>}
          <ul className="insights">
            {data.insights.map((x, i) => <li key={i} className={x.kind === 'SOLID' ? 'good' : ''}><Finding insight={x} /></li>)}
          </ul>
        </section>

        <section aria-labelledby="questions">
          <div className="pagehead">
            <h2 id="questions">{t.questions}</h2>
            <label className="sort">{t.sort}
              <select value={order} onChange={(e) => setOrder(e.target.value as typeof order)}>
                <option value="unsure">{t.unsureFirst}</option>
                <option value="played">{t.asPlayed}</option>
              </select>
            </label>
          </div>
          <p className="hint">{t.certaintyHelp}</p>
          <ul className="legend">
            {(['sure', 'tapped', 'wrong', 'none'] as const).map((k) => <li key={k}><i className={k} />{t.parts[k]}</li>)}
          </ul>
          {questions.map((q) => <Question key={q.number} q={q} data={data} />)}
        </section>

        <section aria-labelledby="ranking">
          <h2 id="ranking">{t.ranking}</h2>
          <p className="hint">{t.rankingHelp}</p>
          <div className="scroller" tabIndex={0} role="region" aria-labelledby="ranking">
            <table className="matrix">
              <thead>
                <tr>
                  <th>{t.rank}</th><th className="who">{t.name}</th><th>{t.points}</th><th>{t.right}</th>
                  {data.questions.map((q) => <th key={q.number} className="cell"><a href={`#${anchor(q.number)}`} onClick={() => reveal(q.number)} title={q.text} aria-label={`${q.number}. ${q.text}`}>{q.number}</a></th>)}
                </tr>
              </thead>
              <tbody>
                {data.ranking.map((p) => (
                  <tr key={p.name}>
                    <td>{p.rank}</td><th scope="row" className="who">{p.name}</th><td>{n(p.score)}</td>
                    <td>{t.of(p.right, p.right + p.wrong + p.unanswered)}</td>
                    {p.answers.map((a, i) => {
                      const [mark, kind, words] = !a ? ['', 'absent', t.absent] : a.right ? ['✓', 'yes', t.isRight] : a.choice === null ? ['–', 'none', t.parts.none] : ['✗', 'no', t.isWrong];
                      const picked = a && a.choice !== null ? `${words}: ${data.questions[i].answers[a.choice]}` : words;
                      return <td key={i} className="cell" title={picked}><span className={`mark ${kind}`} role="img" aria-label={words}>{mark}</span></td>;
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section aria-labelledby="export">
          <h2 id="export">{t.export}</h2>
          <ul className="exports">
            <li><a className="button" href={csv('ranking')} download>{t.csvRanking}</a><span className="hint">{t.csvRankingText}</span></li>
            <li><a className="button" href={csv('answers')} download>{t.csvAnswers}</a><span className="hint">{t.csvAnswersText}</span></li>
          </ul>
        </section>

        <section aria-labelledby="ask">
          <h2 id="ask">{t.ask}</h2>
          <p>{t.askText[0]}<Link to="/assistants">{t.askText[1]}</Link>{t.askText[2]}</p>
          {t.prompts(data.title, when(data.startedAt)).map((x) => <Snippet key={x} prose text={x} label={t.copyPrompt(x)} />)}
        </section>
      </div>
    </Desk>
  );
}

function Finding({ insight: { kind, questions, people, answer, count } }: { insight: Insight }) {
  const { t: { results: t }, n } = useLanguage();
  const [title, text] = t.kinds[kind];
  return (
    <>
      <strong>{kind === 'MISCONCEPTION' ? t.misconception(n(count!), answer!) : title}</strong>
      <span>{text}</span>
      {questions.length > 0 && (
        <span className="refs">{questions.map((q) => <a key={q} href={`#${anchor(q)}`} onClick={() => reveal(q)}>{t.nth(q)}</a>)}</span>
      )}
      {people.length > 0 && (
        <span className="people">{people.slice(0, MOST_NAMES).join(', ')}{people.length > MOST_NAMES && ` ${t.more(people.length - MOST_NAMES)}`}</span>
      )}
    </>
  );
}

/** One bar per question; opened, it shows who picked which answer. */
function Question({ q, data }: { q: QuestionStats; data: Data }) {
  const { t: { results: t }, n } = useLanguage();
  const present = q.right + q.wrong + q.unanswered;
  const parts = [['sure', q.rightRaised], ['tapped', q.right - q.rightRaised], ['wrong', q.wrong], ['none', q.unanswered]] as const;
  const who = (choice: number | null) => data.ranking.filter((p) => p.answers[q.number - 1]?.choice === choice && p.answers[q.number - 1]).map((p) => p.name).join(', ');
  return (
    <details className="stat" id={anchor(q.number)}>
      <summary>
        <span className="number">{q.number}</span>
        <span className="asked">{q.text}</span>
        <span className="certainty">{q.certainty === null ? t.nobody : <><strong>{t.percent(q.certainty)}</strong> {t.certain}</>}</span>
        <span className="bar" role="img" aria-label={parts.map(([k, x]) => `${t.parts[k]}: ${x}`).join(', ')}>
          {parts.map(([k, x]) => x > 0 && <i key={k} className={k} style={{ flexGrow: x }} title={`${t.parts[k]}: ${x}`} />)}
        </span>
        <span className="figures">{t.figures(q.right, present, q.rightRaised)}{q.averageSeconds !== null && <> · {t.seconds(n(q.averageSeconds))}</>}</span>
      </summary>
      <table>
        <thead><tr><th>{t.answer}</th><th>{t.picked}</th><th>{t.by}</th></tr></thead>
        <tbody>
          {q.answers.map((a, i) => (
            <tr key={i}>
              <td>{a}{q.correct.includes(i) && <span className="tag good">✓ {t.isRight}</span>}</td>
              <td data-label={t.picked}>{q.counts[i]}</td><td className="names">{who(i)}</td>
            </tr>
          ))}
          {q.unanswered > 0 && <tr><td className="hint">{t.parts.none}</td><td data-label={t.picked}>{q.unanswered}</td><td className="names">{who(null)}</td></tr>}
        </tbody>
      </table>
    </details>
  );
}
