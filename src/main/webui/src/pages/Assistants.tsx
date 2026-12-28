import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { playMusic } from '../audio';
import { useLanguage } from '../i18n';
import { Desk, MainBar } from '../ui/Desk';
import { Snippet } from '../ui/Snippet';

const ADDRESS = `${location.origin}/mcp`;
const LOCAL = ['localhost', '127.0.0.1'].includes(location.hostname);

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
        <h3>{t.aboutQuizzes}</h3>
        <ul>{t.examples.map((x) => <li key={x}>{x}</li>)}</ul>
        <h3>{t.aboutResults}</h3>
        <ul>{t.resultExamples.map((x) => <li key={x}>{x}</li>)}</ul>
        <p>{t.result[0]}<Link to="/quizzes">{t.result[1]}</Link>{t.result[2]}</p>

        <h2>{t.goodToKnow}</h2>
        <ul>{t.facts.map((x) => <li key={x}>{x}</li>)}</ul>
      </article>
    </Desk>
  );
}
