import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { playMusic } from '../audio';
import { useLanguage } from '../i18n';
import { Desk, MainBar } from '../ui/Desk';

const ADDRESS = `${location.origin}/mcp`;
const LOCAL = ['localhost', '127.0.0.1'].includes(location.hostname);

/** Something to paste elsewhere, with a button that copies it. */
function Snippet({ text, label }: { text: string; label: string }) {
  const { t: { assistants: t } } = useLanguage();
  const [note, setNote] = useState('');
  const copy = () => navigator.clipboard.writeText(text).then(() => setNote(t.copied), () => setNote(t.copyFailed));
  useEffect(() => {
    if (!note) return;
    const timer = setTimeout(() => setNote(''), 2500);
    return () => clearTimeout(timer);
  }, [note]);
  return (
    <div className="snippet">
      <code>{text}</code>
      <button type="button" aria-label={label} onClick={copy}>{t.copy}</button>
      <span className="hint" role="status">{note}</span>
    </div>
  );
}

export default function Assistants() {
  const { t: { assistants: t } } = useLanguage();
  useEffect(() => playMusic(null), []);
  return (
    <Desk bar={<MainBar />}>
      <article className="page guide">
        <h1>{t.title}</h1>
        <p>{t.intro}</p>
        <Snippet text={ADDRESS} label={t.copyAddress} />

        <h2>{t.connect}</h2>
        <section>
          <h3>{t.claude}</h3>
          {LOCAL && <p className="notice">{t.claudeLocal}</p>}
          <ol>{t.claudeSteps.map((x) => <li key={x}>{x}</li>)}</ol>
        </section>
        <section>
          <h3>Claude Code</h3>
          <ol>
            <li>{t.codeRun}<Snippet text={`claude mcp add --transport http --scope user blurtzy ${ADDRESS}`} label={t.copyCommand} /></li>
            <li>{t.codeStart[0]}<kbd>/mcp</kbd>{t.codeStart[1]}</li>
            <li>{t.codeAllow}</li>
          </ol>
        </section>
        <section>
          <h3>VS Code</h3>
          <ol>{t.vscodeSteps.map((x) => <li key={x}>{x}</li>)}</ol>
        </section>
        <p className="hint">{t.others}</p>

        <h2>{t.tryIt}</h2>
        <p>{t.tryText}</p>
        <ul>{t.examples.map((x) => <li key={x}>{x}</li>)}</ul>
        <p>{t.result[0]}<Link to="/quizzes">{t.result[1]}</Link>{t.result[2]}</p>

        <h2>{t.goodToKnow}</h2>
        <ul>{t.facts.map((x) => <li key={x}>{x}</li>)}</ul>
      </article>
    </Desk>
  );
}
